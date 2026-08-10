import pandas as pd
import json
import os

def export_json():
    print("Loading Parquet files...")
    df_meta = pd.read_parquet("data/hex_meta.parquet")
    df_hour = pd.read_parquet("data/hex_hour.parquet")
    
    # We want format: { "hex_id": { "lat": lat, "lng": lon, "data": [{"req": 10, "idle": 5}, ...] } }
    print("Processing data into JSON structure...")
    
    output = {}
    
    for _, row in df_meta.iterrows():
        hex_id = row['h3_index']
        output[hex_id] = {
            "lat": float(row['lat']),
            "lng": float(row['lon']),
            "data": [{"req": 0, "idle": 0} for _ in range(24)] # Initialize 24 hours
        }
        
    for _, row in df_hour.iterrows():
        hex_id = row['h3_index']
        hour = int(row['hour'])
        req = int(row['n_requests'])
        idle = int(row['n_idle_cars'])
        
        if hex_id in output:
            output[hex_id]["data"][hour] = {"req": req, "idle": idle}
            
    out_dir = "../public/data"
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "playback_data.json")
    
    print(f"Writing JSON to {out_path}...")
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(output, f)
        
    print("Done!")

if __name__ == "__main__":
    export_json()
