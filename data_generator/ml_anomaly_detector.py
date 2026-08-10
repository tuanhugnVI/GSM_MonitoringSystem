import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import json
import os

np.random.seed(42)

def engineer_features(df):
    """
    Simulate real-world streaming features (L0-L5) based on the core supply/demand signals.
    In a real system, these would come directly from Kafka/DB.
    """
    df = df.copy()
    
    # Sort for time-series features
    df = df.sort_values(by=["h3_index", "hour"])
    
    # 1. Base Core Features
    df['requests'] = df['n_requests']
    df['idle'] = df['n_idle_cars']
    df['supply_ratio'] = df['idle'] / (df['requests'] / 2 + 1)
    
    # 2. L1: Idle Burn (Derivative of supply)
    df['idle_burn'] = df.groupby('h3_index')['idle'].diff().fillna(0)
    
    # 3. Add realistic noise/synthetic metrics for other layers
    n = len(df)
    
    # L0: Ping loss (mostly 0, rare spikes)
    ping_noise = np.random.choice([0, 1], size=n, p=[0.995, 0.005])
    df['ping_loss'] = ping_noise * np.random.uniform(0.5, 1.0, size=n)
    
    # L3: Time to match (dependent on supply_ratio + noise)
    # If supply is low (ratio < 0.5), TTM is high (5-15 mins). Else normal (1-3 mins)
    base_ttm = np.where(df['supply_ratio'] < 0.5, np.random.uniform(5, 15, size=n), np.random.uniform(1, 3, size=n))
    df['time_to_match'] = base_ttm + np.random.normal(0, 1, size=n)
    
    # L3: Cancellation rate
    df['cancel_rate'] = np.clip(df['time_to_match'] / 20.0 + np.random.normal(0, 0.05, size=n), 0, 1)
    
    # L4: Fraud / Search-to-book drop (rare spikes)
    fraud_noise = np.random.choice([0, 1], size=n, p=[0.998, 0.002])
    df['fraud_score'] = fraud_noise * np.random.uniform(0.6, 1.0, size=n)
    
    # L5: Surge Multiplier (Driven by high demand/low supply + economics)
    base_surge = np.where((df['requests'] > 30) & (df['supply_ratio'] < 0.5), np.random.uniform(1.8, 3.0, size=n), 1.0)
    df['surge_multiplier'] = base_surge + np.random.normal(0, 0.1, size=n)
    df['surge_multiplier'] = np.clip(df['surge_multiplier'], 1.0, 3.5)

    return df

def detect_anomalies():
    print("1. Loading raw data...")
    df_hour = pd.read_parquet("data/hex_hour.parquet")
    
    print("2. Engineering Features (Simulating L0-L5 Data Stream)...")
    df = engineer_features(df_hour)
    
    # Features to feed into Isolation Forest
    feature_cols = [
        'supply_ratio', 'idle_burn', 'ping_loss', 
        'time_to_match', 'cancel_rate', 'fraud_score', 'surge_multiplier'
    ]
    
    X = df[feature_cols].values
    
    # Scale data for meaningful attribution later
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    print("3. Training ML Model (Isolation Forest)...")
    # contamination is the expected proportion of outliers. Let's say 3% of hex-hours are anomalous.
    model = IsolationForest(n_estimators=100, contamination=0.03, random_state=42)
    model.fit(X_scaled)
    
    print("4. Predicting Anomalies...")
    predictions = model.predict(X_scaled) # 1 for normal, -1 for anomaly
    anomaly_scores = model.decision_function(X_scaled) # lower means more anomalous
    
    df['is_anomaly'] = predictions == -1
    df['anomaly_score'] = anomaly_scores
    
    anomalies_df = df[df['is_anomaly']].copy()
    print(f"Detected {len(anomalies_df)} anomalies across {len(df)} records.")
    
    # 5. Attribution: Map the anomalous features to the 6-Layer model
    # We find which feature deviates the most from the mean (has highest absolute Z-score)
    anomalies_list = []
    
    # Map features to Layers
    layer_map = {
        'ping_loss': ('L0', 'ping_loss', 'Mất tín hiệu hệ thống'),
        'idle_burn': ('L1', 'high_burn_rate', 'Tốc độ tiêu hao xe rảnh cao'),
        'supply_ratio': ('L2', 'imbalance', 'Mất cân bằng cung cầu nghiêm trọng'),
        'time_to_match': ('L3', 'high_ttm', 'Thời gian chờ xe (TTM) quá cao'),
        'cancel_rate': ('L3', 'high_cancel', 'Tỷ lệ huỷ chuyến tăng vọt'),
        'fraud_score': ('L4', 'fraud_detected', 'Phát hiện cụm hành vi ảo'),
        'surge_multiplier': ('L5', 'high_surge', 'Hệ số giá Surge quá cao')
    }

    for idx, row in anomalies_df.iterrows():
        # Get standardized row to find the biggest culprit
        row_scaled = scaler.transform(row[feature_cols].values.reshape(1, -1))[0]
        
        # Absolute z-score to find deviation
        abs_z = np.abs(row_scaled)
        top_feature_idx = np.argmax(abs_z)
        top_feature = feature_cols[top_feature_idx]
        
        layer, a_type, msg = layer_map[top_feature]
        
        # Determine severity based on anomaly score
        score = row['anomaly_score']
        severity = 'critical' if score < -0.1 else ('high' if score < -0.05 else 'medium')
        
        anomalies_list.append({
            "hour": int(row['hour']),
            "hex_id": row['h3_index'],
            "layer": layer,
            "type": a_type,
            "severity": severity,
            "message": f"[ML Detected] {msg} (Score: {score:.3f})",
            "metrics": {
                "requests": int(row['requests']),
                "idle": int(row['idle']),
                "supply_ratio": round(row['supply_ratio'], 2),
                "time_to_match_mins": round(row['time_to_match'], 1),
                "cancel_rate": round(row['cancel_rate'], 2),
                "surge": round(row['surge_multiplier'], 2)
            }
        })

    # Sort by hour
    anomalies_list = sorted(anomalies_list, key=lambda x: x['hour'])

    out_dir = "../public/data"
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "anomalies_data.json")
    
    print(f"5. Writing JSON to {out_path}...")
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(anomalies_list, f, ensure_ascii=False)
        
    print("Done! Real ML Pipeline executed successfully.")

if __name__ == "__main__":
    detect_anomalies()
