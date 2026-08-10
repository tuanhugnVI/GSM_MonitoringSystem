# demand.py
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from scipy.stats import nbinom
from config import K_MEANS_CLUSTERS, AR1_RHO, AR1_SIGMA, DEMAND_BASE, SEED, K_DISP_A, K_DISP_B

PROFILES = {
    "home": [0.30, 0.18, 0.12, 0.12, 0.22, 0.55, 1.20, 2.10, 1.80, 0.85, 0.70, 0.70, 0.75, 0.70, 0.70, 0.80, 1.00, 1.15, 1.05, 0.95, 0.85, 0.70, 0.55, 0.40],
    "work": [0.15, 0.10, 0.08, 0.08, 0.10, 0.20, 0.55, 1.10, 1.40, 1.00, 0.85, 0.85, 1.00, 0.95, 0.85, 0.95, 1.45, 2.30, 2.00, 1.10, 0.70, 0.45, 0.30, 0.20],
    "edu": [0.10, 0.05, 0.05, 0.05, 0.10, 0.30, 1.00, 1.90, 1.30, 0.70, 0.65, 1.10, 1.20, 0.85, 0.70, 0.90, 1.60, 1.70, 1.10, 0.75, 0.55, 0.35, 0.20, 0.12],
    "leisure": [0.70, 0.45, 0.30, 0.20, 0.15, 0.20, 0.30, 0.45, 0.60, 0.75, 0.90, 1.10, 1.15, 1.00, 0.95, 1.05, 1.25, 1.50, 1.80, 2.00, 1.90, 1.60, 1.30, 1.00],
    "hub": [0.55, 0.45, 0.45, 0.55, 0.85, 1.15, 1.25, 1.20, 1.05, 1.00, 1.00, 1.05, 1.05, 1.00, 1.00, 1.10, 1.20, 1.30, 1.35, 1.30, 1.15, 0.95, 0.80, 0.65]
}

def generate_demand(df_meta):
    np.random.seed(SEED)
    
    # K-means clustering for latent spatial correlation
    coords = df_meta[['lat', 'lon']].values
    kmeans = KMeans(n_clusters=min(K_MEANS_CLUSTERS, len(df_meta)), random_state=SEED).fit(coords)
    df_meta['cluster'] = kmeans.labels_
    
    # Generate AR(1) latent factor per cluster per hour
    latent_f = np.zeros((K_MEANS_CLUSTERS, 24))
    for c in range(K_MEANS_CLUSTERS):
        f = 0
        for h in range(24):
            eps = np.random.normal(0, AR1_SIGMA)
            f = AR1_RHO * f + eps
            latent_f[c, h] = f
            
    # Calculate raw lambda
    hours = np.arange(24)
    hex_indices = df_meta['h3_index'].values
    
    records = []
    
    total_raw_lambda = 0
    for idx, row in df_meta.iterrows():
        c = row['cluster']
        for h in range(24):
            lam_raw = (row['w_home'] * PROFILES['home'][h] + 
                       row['w_work'] * PROFILES['work'][h] + 
                       row['w_edu'] * PROFILES['edu'][h] + 
                       row['w_leisure'] * PROFILES['leisure'][h] + 
                       row['w_hub'] * PROFILES['hub'][h])
            lam_raw *= np.exp(latent_f[c, h])
            total_raw_lambda += lam_raw
            
            records.append({
                'h3_index': row['h3_index'],
                'hour': h,
                'raw_lambda': lam_raw,
                'cluster': c
            })
            
    df_hour = pd.DataFrame(records)
    
    # Calibrate to target total demand
    calib_factor = DEMAND_BASE / total_raw_lambda
    df_hour['lambda'] = df_hour['raw_lambda'] * calib_factor
    
    # Generate counts using Negative Binomial
    # k = max(K_DISP_A, K_DISP_B * lambda)
    df_hour['k_disp'] = np.maximum(K_DISP_A, K_DISP_B * df_hour['lambda'])
    
    # For nbinom in scipy: variance = mean + mean^2 / k => p = k / (k + mean), n = k
    p = df_hour['k_disp'] / (df_hour['k_disp'] + df_hour['lambda'])
    n = df_hour['k_disp']
    
    # Avoid nan when lambda is 0
    p = np.where(df_hour['lambda'] > 0, p, 1.0)
    
    df_hour['n_requests'] = nbinom.rvs(n, p, random_state=SEED)
    
    return df_hour
