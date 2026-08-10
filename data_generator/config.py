# config.py
import numpy as np

# Random seed
SEED = 42

# Geobox and H3
BBOX = {"lat": [20.85, 21.25], "lon": [105.55, 106.05]}
H3_RES = 7

# Masking params
LAKE_TAY = {"lat": 21.0580, "lon": 105.8200, "r": 1.35} # km
RED_RIVER = [
    (21.145, 105.828), (21.085, 105.848), (21.040, 105.866), 
    (20.995, 105.888), (20.945, 105.928), (20.895, 105.960)
]
RIVER_WIDTH = 0.55 # km

# Attractiveness
ATTRACT_THRESHOLD = 0.002
SMOOTH_K = 2
HEAVY_TAIL_MULT = 0.45

# Demand (L3)
DEMAND_BASE = 40000
K_MEANS_CLUSTERS = 12
AR1_RHO = 0.88
AR1_SIGMA = 0.12
K_DISP_A = 1.5
K_DISP_B = 0.08

# Supply (L4)
SOFTMAX_POW = 0.75
SOFTMAX_TEMP = 1.25
OCCUPANCY_K = 0.9
AIRPORT_IDLE_MULT = 2.5
