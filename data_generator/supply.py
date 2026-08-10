# supply.py
import numpy as np
import pandas as pd
from config import SOFTMAX_POW, SOFTMAX_TEMP, OCCUPANCY_K, AIRPORT_IDLE_MULT, SEED

N_CITY_CURVE = [0.42, 0.30, 0.24, 0.22, 0.30, 0.55, 0.85, 1.25, 1.45, 1.35, 1.20, 1.00, 
                0.82, 0.95, 1.15, 1.25, 1.35, 1.55, 1.60, 1.40, 1.15, 0.90, 0.70, 0.55]

def generate_supply(df_hour, df_meta):
    np.random.seed(SEED)
    
    # Merge meta to get is_airport
    df = pd.merge(df_hour, df_meta[['h3_index', 'is_airport']], on='h3_index')
    
    # Calculate perceived demand (average +/- 2h)
    # We pivot to have hours as columns for easy rolling
    pivot = df.pivot(index='h3_index', columns='hour', values='lambda')
    
    # Pad to wrap around 24h
    padded = pd.concat([pivot.iloc[:, -2:], pivot, pivot.iloc[:, :2]], axis=1)
    rolling = padded.T.rolling(window=5, center=True).mean().T
    perceived = rolling.iloc[:, 2:-2]
    
    # Melt back
    perceived_melt = perceived.reset_index().melt(id_vars='h3_index', var_name='hour', value_name='perceived')
    df = pd.merge(df, perceived_melt, on=['h3_index', 'hour'])
    
    # Alloc softmax
    df['alloc_weight'] = np.exp(np.log(np.maximum(df['perceived'], 0.1)**SOFTMAX_POW) / SOFTMAX_TEMP)
    
    # Normalize per hour
    sum_weights = df.groupby('hour')['alloc_weight'].transform('sum')
    df['alloc'] = df['alloc_weight'] / sum_weights
    
    # Base total online fleet. Approx 150_000 cars to serve 220_000 trips nicely 
    # (Assuming drivers take ~15 trips/day = 14k active drivers per hour roughly. Let's calibrate N_total)
    # The prompt says occupancy = 1 - exp(-0.9*lambda/n_online). 
    # We want reasonable occupancy, say 0.7 on average.
    # We will pick a base fleet such that mean online cars ~ total daily demand / 15
    TOTAL_BASE_FLEET = df['lambda'].sum() / 15
    
    # Map N_city(h)
    df['n_city_h'] = df['hour'].map(lambda h: N_CITY_CURVE[h])
    df['n_online'] = TOTAL_BASE_FLEET * df['n_city_h'] * df['alloc']
    
    # Occupancy
    df['occupancy'] = 1 - np.exp(-OCCUPANCY_K * df['lambda'] / (df['n_online'] + 1e-5))
    
    # Idle cars
    df['n_idle_cars'] = np.round(df['n_online'] * (1 - df['occupancy']))
    
    # Add light Poisson noise to idle cars
    df['n_idle_cars'] = np.random.poisson(df['n_idle_cars'])
    
    # Airport override
    df.loc[df['is_airport'], 'n_idle_cars'] = np.round(df.loc[df['is_airport'], 'n_idle_cars'] * AIRPORT_IDLE_MULT)
    
    return df
