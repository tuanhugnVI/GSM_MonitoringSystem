# cli.py
import argparse
import os
import time
from geo import generate_grid, filter_active_hexes
from attractiveness import calculate_hex_weights
from demand import generate_demand
from supply import generate_supply
from validate import validate_and_plot

def main():
    parser = argparse.ArgumentParser(description="Synthetic Ride-hailing Data Generator")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out", type=str, default="data/")
    args = parser.parse_args()
    
    start_time = time.time()
    os.makedirs(args.out, exist_ok=True)
    
    print("1. Generating H3 Grid...")
    hexes = generate_grid()
    active_hexes = filter_active_hexes(hexes)
    print(f"   Generated {len(active_hexes)} active hexes.")
    
    print("2. Calculating Static Attractiveness (L1)...")
    df_meta = calculate_hex_weights(active_hexes)
    
    print("3. Generating Demand (L2 & L3)...")
    df_demand = generate_demand(df_meta)
    
    print("4. Generating Supply (L4)...")
    df_hour = generate_supply(df_demand, df_meta)
    
    print("5. Validating & Exporting (L5)...")
    validate_and_plot(df_meta, df_hour, args.out)
    
    df_meta.to_parquet(os.path.join(args.out, "hex_meta.parquet"), index=False)
    # Output panel as requested
    cols = ['h3_index', 'hour', 'n_requests', 'n_idle_cars']
    df_hour[cols].to_parquet(os.path.join(args.out, "hex_hour.parquet"), index=False)
    
    print(f"DONE in {time.time() - start_time:.2f}s!")
    print(f"Outputs saved to {args.out}")

if __name__ == "__main__":
    main()
