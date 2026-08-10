import pandas as pd
import json
import random
import os

random.seed(42)

def generate_anomalies():
    print("Loading Parquet files...")
    df_hour = pd.read_parquet("data/hex_hour.parquet")
    df_meta = pd.read_parquet("data/hex_meta.parquet")
    
    # Create a quick lookup for names if we want, or UI can handle it. UI handles it via zoneNames.js
    
    # Sort data by hex and hour for diff calculation
    df_hour = df_hour.sort_values(by=["h3_index", "hour"])
    
    anomalies = []
    
    # Store prev idle for L1
    prev_idle_map = {}

    for _, row in df_hour.iterrows():
        hex_id = row["h3_index"]
        h = int(row["hour"])
        req = int(row["n_requests"])
        idle = int(row["n_idle_cars"])
        
        # --- L0: Sức khỏe dữ liệu ---
        # 0.1% chance of ping loss, but only between 6h and 22h
        if 6 <= h <= 22 and random.random() < 0.001:
            anomalies.append({
                "hour": h,
                "hex_id": hex_id,
                "layer": "L0",
                "type": "ping_loss",
                "severity": "high",
                "message": f"Mất tín hiệu GPS bất thường",
                "metrics": {"ping_drop_rate": 0.85}
            })
            
        # --- L1: Áp lực thị trường ---
        prev_idle = prev_idle_map.get(hex_id, idle)
        if prev_idle > 20 and idle < prev_idle * 0.5: # Drop > 50% in 1 hour
            anomalies.append({
                "hour": h,
                "hex_id": hex_id,
                "layer": "L1",
                "type": "idle_burn_rate",
                "severity": "medium",
                "message": f"Tốc độ tiêu hao xe rảnh tăng đột biến",
                "metrics": {"burn_rate": round(1 - idle/prev_idle, 2), "idle_drop": prev_idle - idle}
            })
            
        # --- L2: Mất cân bằng trạng thái ---
        ratio = idle / (req + 1)
        is_starvation = False
        if ratio < 0.2 and req > 15:
            is_starvation = True
            anomalies.append({
                "hour": h,
                "hex_id": hex_id,
                "layer": "L2",
                "type": "supply_starvation",
                "severity": "critical",
                "message": f"Thiếu hụt cung nghiêm trọng (Cầu {req}, Cung {idle})",
                "metrics": {"supply_demand_ratio": round(ratio, 2), "idle": idle, "requests": req}
            })
        elif ratio > 4.0 and idle > 50:
            anomalies.append({
                "hour": h,
                "hex_id": hex_id,
                "layer": "L2",
                "type": "oversupply",
                "severity": "low",
                "message": f"Dư thừa cung cục bộ (Cầu {req}, Cung {idle})",
                "metrics": {"supply_demand_ratio": round(ratio, 2), "idle": idle, "requests": req}
            })
            
        # --- L3: Chất lượng dịch vụ ---
        if is_starvation and random.random() < 0.6: # 60% chance starvation leads to bad L3
            anomalies.append({
                "hour": h,
                "hex_id": hex_id,
                "layer": "L3",
                "type": "high_cancellation",
                "severity": "high",
                "message": f"Tỷ lệ huỷ tăng vọt, ETA trung bình > 12 phút",
                "metrics": {"cancellation_rate": round(random.uniform(0.25, 0.45), 2), "eta_mins": random.randint(12, 20)}
            })
            
        # --- L4: Hành vi & Liêm chính ---
        if req > 50 and random.random() < 0.005: # Very rare
            anomalies.append({
                "hour": h,
                "hex_id": hex_id,
                "layer": "L4",
                "type": "fraud_cluster",
                "severity": "critical",
                "message": f"Phát hiện cụm nhu cầu ảo (Book & Cancel lập tức)",
                "metrics": {"fake_requests": int(req * random.uniform(0.3, 0.5))}
            })
            
        # --- L5: Kinh tế ---
        if is_starvation and random.random() < 0.4:
            anomalies.append({
                "hour": h,
                "hex_id": hex_id,
                "layer": "L5",
                "type": "inefficient_surge",
                "severity": "medium",
                "message": f"Surge kẹt ở mức cao (x2.5) nhưng tỷ lệ hoàn thành cuốc < 40%",
                "metrics": {"surge_multiplier": round(random.uniform(2.1, 2.8), 1), "completion_rate": round(random.uniform(0.2, 0.35), 2)}
            })

        prev_idle_map[hex_id] = idle

    out_dir = "../public/data"
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "anomalies_data.json")
    
    print(f"Generated {len(anomalies)} anomalies across 24h.")
    print(f"Writing JSON to {out_path}...")
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(anomalies, f, ensure_ascii=False)
        
    print("Done!")

if __name__ == "__main__":
    generate_anomalies()
