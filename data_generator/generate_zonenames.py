import pandas as pd
import math
from anchors import ANCHORS

def haversine(lat1, lon1, lat2, lon2):
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c

df = pd.read_parquet('data/hex_meta.parquet')
zone_names = {}
anchor_counts = { a['name']: 0 for a in ANCHORS }

# Sort df by distance to its nearest anchor so the closest hex gets the '1' suffix (or no suffix)
hex_distances = []
for _, row in df.iterrows():
    h = row['h3_index']
    lat = row['lat']
    lon = row['lon']
    min_dist = float('inf')
    best_anchor = None
    for a in ANCHORS:
        d = haversine(lat, lon, a['lat'], a['lon'])
        if d < min_dist:
            min_dist = d
            best_anchor = a['name']
    hex_distances.append((h, best_anchor, min_dist))

hex_distances.sort(key=lambda x: x[2]) # sort by distance

for h, best_anchor, d in hex_distances:
    anchor_counts[best_anchor] += 1
    count = anchor_counts[best_anchor]
    
    if count == 1:
        zone_names[h] = f'Khu vực {best_anchor}'
    else:
        zone_names[h] = f'Khu vực {best_anchor} {count}'

with open('../src/data/zoneNames.js', 'w', encoding='utf-8') as f:
    f.write('export const zoneNames = {\n')
    lines = []
    for h, name in zone_names.items():
        lines.append(f'  \"{h}\": \"{name}\"')
    f.write(',\n'.join(lines))
    f.write('\n};\n')
print('Done writing zoneNames.js')
