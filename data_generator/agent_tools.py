import math
from ortools.graph.python import min_cost_flow

def haversine(lat1, lon1, lat2, lon2):
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c

def solve_routing_ortools(surplus_zones, deficit_zone, required_cars):
    """
    surplus_zones: list of dict [{"id": "...", "name": "...", "lat": x, "lng": y, "surplus": 10}]
    deficit_zone: dict {"id": "...", "name": "...", "lat": x, "lng": y, "deficit": 15}
    required_cars: int, total cars needed
    """
    smcf = min_cost_flow.SimpleMinCostFlow()
    
    # Node indices
    node_map = {}
    idx = 0
    
    # Add surplus nodes
    for z in surplus_zones:
        node_map[z["id"]] = idx
        smcf.set_node_supply(idx, z["surplus"])
        idx += 1
        
    # Add deficit node
    target_idx = idx
    node_map[deficit_zone["id"]] = target_idx
    # We only demand what we need, up to the total surplus available
    total_surplus = sum(z["surplus"] for z in surplus_zones)
    actual_demand = min(required_cars, total_surplus)
    smcf.set_node_supply(target_idx, -actual_demand)
    idx += 1
    
    # Add dummy node to absorb unused surplus (negative supply = demand, so all
    # node supplies sum to zero and the flow problem stays feasible)
    dummy_idx = idx
    smcf.set_node_supply(dummy_idx, -(total_surplus - actual_demand))
    
    # Add arcs (edges)
    for z in surplus_zones:
        s_idx = node_map[z["id"]]
        
        # Arc to deficit zone (cost = distance in meters to prioritize close zones)
        dist_km = haversine(z["lat"], z["lng"], deficit_zone["lat"], deficit_zone["lng"])
        cost = int(dist_km * 1000) # cost is meters
        
        smcf.add_arc_with_capacity_and_unit_cost(s_idx, target_idx, z["surplus"], cost)
        
        # Arc to dummy node (cost = 0, represents cars not moved)
        smcf.add_arc_with_capacity_and_unit_cost(s_idx, dummy_idx, z["surplus"], 0)
        
    status = smcf.solve()
    
    if status == smcf.OPTIMAL:
        results = []
        for i in range(smcf.num_arcs()):
            if smcf.flow(i) > 0 and smcf.head(i) == target_idx:
                source_idx = smcf.tail(i)
                # find source zone by idx
                source_zone = next(z for z in surplus_zones if node_map[z["id"]] == source_idx)
                results.append({
                    "source_id": source_zone["id"],
                    "source_name": source_zone["name"],
                    "target_id": deficit_zone["id"],
                    "target_name": deficit_zone["name"],
                    "quantity": smcf.flow(i),
                    "distance_km": round(smcf.unit_cost(i) / 1000.0, 2),
                    "eta_mins": round((smcf.unit_cost(i) / 1000.0) / 30 * 60, 1) # assume 30km/h
                })
        return {"status": "success", "routes": results, "total_cars_moved": actual_demand}
    else:
        return {"status": "failed", "reason": "No optimal routing found"}
