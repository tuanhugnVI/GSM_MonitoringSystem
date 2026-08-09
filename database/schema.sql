-- Script khởi tạo Database cho hệ thống GSM Command Center

-- 1. Bảng lưu thông tin tĩnh của các Khu vực (Zone)
CREATE TABLE zones (
  id text primary key, -- Sử dụng mã H3 làm ID (VD: 876526ac8ffffff)
  name text not null,
  lat numeric not null,
  lng numeric not null,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 2. Bảng lưu trữ lịch sử trạng thái các khu vực theo thời gian ảo (Dùng cho Anomaly Detection)
CREATE TABLE zone_metrics_history (
  id uuid default gen_random_uuid() primary key,
  zone_id text not null references zones(id) on delete cascade,
  virtual_time_str text not null,
  virtual_minutes integer not null,
  demand_index integer,
  active_fleet integer,
  supply_ratio numeric,
  created_at timestamp with time zone default timezone('utc'::text, now())
);
