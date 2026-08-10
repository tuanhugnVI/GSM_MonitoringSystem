import pandas as pd

df = pd.read_parquet('data/hex_hour.parquet')

print('=== TONG LUONG XE RANH (n_idle_cars) THEO GIO ===')
hourly = df.groupby('hour')['n_idle_cars'].sum()
for h, v in hourly.items():
    print(f'  {int(h):02d}:00  ->  {int(v):,} xe ranh')

print()
print(f'Tong xe ranh trung binh/gio: {int(hourly.mean()):,}')
print(f'Gio cao nhat: {int(hourly.idxmax()):02d}:00 = {int(hourly.max()):,} xe')
print(f'Gio thap nhat: {int(hourly.idxmin()):02d}:00 = {int(hourly.min()):,} xe')

print()
print('=== TONG LUONG CUOC (n_requests) THEO GIO ===')
hourly_req = df.groupby('hour')['n_requests'].sum()
for h, v in hourly_req.items():
    print(f'  {int(h):02d}:00  ->  {int(v):,} cuoc')

total_req = int(df["n_requests"].sum())
n_hex = df["h3_index"].nunique()
print()
print(f'Tong cuoc ca ngay: {total_req:,}')
print(f'So hex active: {n_hex}')
