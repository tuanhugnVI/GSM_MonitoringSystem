# geo.py
import h3
import numpy as np
from config import BBOX, H3_RES, LAKE_TAY, RED_RIVER, RIVER_WIDTH

def generate_grid():
    """Generate H3 hexes within the bounding box."""
    lat_steps = np.arange(BBOX['lat'][0], BBOX['lat'][1], 0.01)
    lon_steps = np.arange(BBOX['lon'][0], BBOX['lon'][1], 0.01)
    
    hexes = set()
    for lat in lat_steps:
        for lon in lon_steps:
            hexes.add(h3.latlng_to_cell(lat, lon, H3_RES))
            
    return list(hexes)

def haversine(lat1, lon1, lat2, lon2):
    """Calculate distance in km between two points."""
    R = 6371.0
    lat1, lon1, lat2, lon2 = map(np.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = np.sin(dlat/2)**2 + np.cos(lat1) * np.cos(lat2) * np.sin(dlon/2)**2
    c = 2 * np.arcsin(np.sqrt(a))
    return R * c

def distance_to_segment(p_lat, p_lon, a_lat, a_lon, b_lat, b_lon):
    """Distance from point p to line segment a-b in km (approximate flat earth for small areas)."""
    # Convert to roughly flat coordinates (1 deg lat ~= 111km, 1 deg lon ~= 111 * cos(lat) km)
    cos_lat = np.cos(np.radians((a_lat + b_lat)/2))
    
    px = p_lon * 111.0 * cos_lat
    py = p_lat * 111.0
    ax = a_lon * 111.0 * cos_lat
    ay = a_lat * 111.0
    bx = b_lon * 111.0 * cos_lat
    by = b_lat * 111.0
    
    dx = bx - ax
    dy = by - ay
    
    if dx == 0 and dy == 0:
        return np.sqrt((px - ax)**2 + (py - ay)**2)
        
    t = ((px - ax) * dx + (py - ay) * dy) / (dx**2 + dy**2)
    t = max(0, min(1, t))
    
    closest_x = ax + t * dx
    closest_y = ay + t * dy
    
    return np.sqrt((px - closest_x)**2 + (py - closest_y)**2)

def is_in_lake(lat, lon):
    return haversine(lat, lon, LAKE_TAY['lat'], LAKE_TAY['lon']) <= LAKE_TAY['r']

def is_in_river(lat, lon):
    for i in range(len(RED_RIVER)-1):
        a = RED_RIVER[i]
        b = RED_RIVER[i+1]
        dist = distance_to_segment(lat, lon, a[0], a[1], b[0], b[1])
        if dist <= RIVER_WIDTH:
            return True
    return False

def filter_active_hexes(hexes):
    active_hexes = []
    meta = []
    for h in hexes:
        lat, lon = h3.cell_to_latlng(h)
        if not is_in_lake(lat, lon) and not is_in_river(lat, lon):
            active_hexes.append(h)
            
    return active_hexes
