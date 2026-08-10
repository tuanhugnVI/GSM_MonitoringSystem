# attractiveness.py
import numpy as np
import h3
import pandas as pd
from geo import haversine, distance_to_segment
from anchors import ANCHORS, CORRIDORS
from config import ATTRACT_THRESHOLD, HEAVY_TAIL_MULT

def calculate_hex_weights(active_hexes):
    hex_meta = []
    
    np.random.seed(42)
    # Generate spatial noise for smoothing (Gaussian field)
    # We will simulate this by assigning random noise to each hex, then smooth over k-ring
    raw_noise = {h: np.random.normal(0, 1) for h in active_hexes}
    smooth_noise = {}
    for h in active_hexes:
        k_ring = h3.grid_disk(h, 2)
        k_ring_active = [k for k in k_ring if k in raw_noise]
        if k_ring_active:
            smooth_noise[h] = np.mean([raw_noise[k] for k in k_ring_active])
        else:
            smooth_noise[h] = raw_noise[h]
            
    for h in active_hexes:
        lat, lon = h3.cell_to_latlng(h)
        
        w_home = 0.0
        w_work = 0.0
        w_edu = 0.0
        w_leisure = 0.0
        w_hub = 0.0
        is_airport = False
        
        # Anchors
        for anchor in ANCHORS:
            d = haversine(lat, lon, anchor["lat"], anchor["lon"])
            sigma = anchor["sigma"]
            decay = np.exp(-(d**2)/(sigma**2))
            
            for key, val in anchor["weights"].items():
                if key == 'home': w_home += val * decay
                elif key == 'work': w_work += val * decay
                elif key == 'edu': w_edu += val * decay
                elif key == 'leisure': w_leisure += val * decay
                elif key == 'hub': w_hub += val * decay
                
            if anchor.get("is_airport") and d <= 1.5: # approx k-ring 1
                is_airport = True
                
        # Corridors
        for corr in CORRIDORS:
            min_d = float('inf')
            pts = corr["points"]
            for i in range(len(pts)-1):
                d = distance_to_segment(lat, lon, pts[i][0], pts[i][1], pts[i+1][0], pts[i+1][1])
                min_d = min(min_d, d)
                
            sigma = corr["sigma"]
            decay = np.exp(-(min_d**2)/(sigma**2))
            for key, val in corr["weights"].items():
                if key == 'home': w_home += val * decay
                elif key == 'work': w_work += val * decay
                elif key == 'edu': w_edu += val * decay
                elif key == 'leisure': w_leisure += val * decay
                elif key == 'hub': w_hub += val * decay
                
        # Heavy tail
        noise_factor = np.exp(HEAVY_TAIL_MULT * smooth_noise[h])
        w_home *= noise_factor
        w_work *= noise_factor
        w_edu *= noise_factor
        w_leisure *= noise_factor
        w_hub *= noise_factor
        
        total_w = w_home + w_work + w_edu + w_leisure + w_hub
        
        hex_meta.append({
            "h3_index": h,
            "lat": lat,
            "lon": lon,
            "w_home": w_home,
            "w_work": w_work,
            "w_edu": w_edu,
            "w_leisure": w_leisure,
            "w_hub": w_hub,
            "total_w": total_w,
            "is_airport": is_airport
        })
        
    df = pd.DataFrame(hex_meta)
    
    max_w = df["total_w"].max()
    df["is_active"] = df["total_w"] >= ATTRACT_THRESHOLD * max_w
    df["urban_score"] = df["total_w"].rank(pct=True)
    
    # Filter out inactive
    df = df[df["is_active"] == True].copy()
    
    return df
