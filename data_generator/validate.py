# validate.py
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import os
import h3

def gini(array):
    array = np.sort(np.asarray(array))
    n = array.shape[0]
    index = np.arange(1, n + 1)
    return (np.sum((2 * index - n  - 1) * array)) / (n * np.sum(array))

def manual_morans_i(df_meta, vals):
    """Simplified Moran's I using k-ring 1 adjacency"""
    mean_val = np.mean(vals)
    var_val = np.sum((vals - mean_val)**2)
    
    hex_list = df_meta['h3_index'].values
    val_dict = dict(zip(hex_list, vals))
    
    W = 0
    I_num = 0
    for h in hex_list:
        neighbors = h3.grid_disk(h, 1)
        for n in neighbors:
            if n in val_dict and n != h:
                W += 1
                I_num += (val_dict[h] - mean_val) * (val_dict[n] - mean_val)
                
    if W == 0 or var_val == 0: return 0
    N = len(hex_list)
    return (N / W) * (I_num / var_val)

def validate_and_plot(df_meta, df_hour, out_dir):
    print("=== VALIDATION METRICS ===")
    
    # 1. Gini cầu ngày/hex
    daily_demand = df_hour.groupby('h3_index')['n_requests'].sum().values
    g_demand = gini(daily_demand)
    print(f"1. Gini cầu ngày/hex: {g_demand:.3f} (Mục tiêu: 0.55-0.75) -> {'PASS' if 0.55 <= g_demand <= 0.75 else 'FAIL'}")
    
    # 2. Top 10% hex
    sorted_d = np.sort(daily_demand)[::-1]
    top_10_idx = int(len(sorted_d) * 0.1)
    top_10_pct = np.sum(sorted_d[:top_10_idx]) / np.sum(sorted_d)
    print(f"2. Top 10% hex chiếm: {top_10_pct:.1%} (Mục tiêu: 45%-65%) -> {'PASS' if 0.45 <= top_10_pct <= 0.65 else 'FAIL'}")
    
    # 3. Var/Mean
    var_mean = np.var(df_hour['n_requests']) / np.mean(df_hour['n_requests'])
    print(f"3. Var/Mean n_requests: {var_mean:.2f} (Mục tiêu: 1.4-3.2) -> {'PASS' if 1.4 <= var_mean <= 3.2 else 'FAIL'}")
    
    # 4. Moran's I
    moran = manual_morans_i(df_meta, daily_demand)
    print(f"4. Moran's I cầu ngày: {moran:.3f} (Mục tiêu: 0.40-0.70) -> {'PASS' if 0.40 <= moran <= 0.70 else 'FAIL'}")
    
    # 5. Correlation
    corr = np.corrcoef(df_hour['n_idle_cars'], df_hour['n_requests'])[0, 1]
    print(f"5. Corr(idle, req): {corr:.3f} (Mục tiêu: 0.50-0.80) -> {'PASS' if 0.50 <= corr <= 0.80 else 'FAIL'}")
    
    # 6. CBD Check
    # Find CBD hex (highest work/leisure combined)
    df_meta['cbd_score'] = df_meta['w_work'] + df_meta['w_leisure']
    cbd_hex = df_meta.loc[df_meta['cbd_score'].idxmax(), 'h3_index']
    cbd_df = df_hour[df_hour['h3_index'] == cbd_hex].set_index('hour')
    idle_14 = cbd_df.loc[14, 'n_idle_cars']
    idle_18 = cbd_df.loc[18, 'n_idle_cars']
    print(f"6. CBD Idle (18h < 14h): {idle_18} < {idle_14} -> {'PASS' if idle_18 < idle_14 else 'FAIL'}")
    
    # 7. Gini Idle vs Demand
    daily_idle = df_hour.groupby('h3_index')['n_idle_cars'].sum().values
    g_idle = gini(daily_idle)
    diff = g_demand - g_idle
    print(f"7. Gini(idle) < Gini(demand), diff: {diff:.3f} (Mục tiêu: 0.08-0.20) -> {'PASS' if 0.08 <= diff <= 0.20 else 'FAIL'}")
    
    # 8. Utilization Airport vs City
    df_hour['utilization'] = df_hour['occupancy']
    airport_hexes = df_meta[df_meta['is_airport']]['h3_index'].values
    air_util = df_hour[df_hour['h3_index'].isin(airport_hexes)]['utilization'].mean()
    city_util = df_hour[~df_hour['h3_index'].isin(airport_hexes)]['utilization'].mean()
    print(f"8. Utilization Airport < City: {air_util:.3f} < {city_util:.3f} -> {'PASS' if air_util < city_util else 'FAIL'}")
    
    # PLOTS
    print("Generating plots...")
    os.makedirs(out_dir, exist_ok=True)
    
    fig, axes = plt.subplots(2, 2, figsize=(10, 8))
    fig.suptitle("Demand Profiles for Key Hexes")
    sample_hexes = df_meta.nlargest(4, 'total_w')['h3_index'].values
    for ax, h in zip(axes.flatten(), sample_hexes):
        d = df_hour[df_hour['h3_index'] == h]
        ax.plot(d['hour'], d['n_requests'], label='Demand', color='r')
        ax.plot(d['hour'], d['n_idle_cars'], label='Idle', color='b')
        ax.legend()
        ax.set_title(f"Hex {h}")
    plt.tight_layout()
    plt.savefig(os.path.join(out_dir, "profiles.png"))
    plt.close()
