-- ====================================================================
-- XANH SM - GSM CONTROL CENTER: SUPABASE DATABASE SCHEMA & SEED DATA
-- Chứa cấu trúc bảng H3 Zones, Đồ thị kề (Graph Edges), Proposals & Policy Checks
-- ====================================================================

-- 1. Bảng lưu trữ Vùng H3 (Hexagon Zones với Tên tự đặt như Hoàn Kiếm 1, Cầu Giấy 1...)
CREATE TABLE IF NOT EXISTS public.h3_zones (
    id VARCHAR(50) PRIMARY KEY, -- vd: 'HK-1', 'HK-2', 'CG-1', 'HBT-2'
    h3_index VARCHAR(20) UNIQUE NOT NULL, -- H3 Index code (vd: 88309b28b1ffff)
    name VARCHAR(100) NOT NULL, -- Tên hiển thị: 'Hoàn Kiếm 1', 'Cầu Giấy 1'...
    district VARCHAR(50) NOT NULL, -- Quận: 'Hoàn Kiếm', 'Cầu Giấy'...
    lat NUMERIC(9,6) NOT NULL, -- Tọa độ tâm latitude
    lng NUMERIC(9,6) NOT NULL, -- Tọa độ tâm longitude
    supply INT DEFAULT 0, -- Số xe khả dụng (Cung)
    demand INT DEFAULT 0, -- Số chuyến cần xe (Cầu)
    deficit INT GENERATED ALWAYS AS (demand - supply) STORED, -- Thiếu hụt (Cầu - Cung)
    status VARCHAR(20) DEFAULT 'normal', -- 'adequate' (Đủ xe), 'watch' (Theo dõi), 'deficit' (Thiếu), 'critical' (Nghiêm trọng)
    is_visible BOOLEAN DEFAULT TRUE, -- Ẩn/Hiện zone trên bản đồ điều phối
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tắt RLS để ứng dụng web có thể ghi dữ liệu công khai vào Supabase
ALTER TABLE public.h3_zones DISABLE ROW LEVEL SECURITY;

-- 2. Bảng Quan hệ Đồ thị giữa các Vùng H3 (Graph Adjacency Matrix & Edge Weights)
-- Giúp hệ thống AI tính toán khoảng cách kề (H3 Ring-1 / Ring-2 neighbors) và thời gian di chuyển (ETA)
CREATE TABLE IF NOT EXISTS public.h3_graph_edges (
    id BIGSERIAL PRIMARY KEY,
    source_zone_id VARCHAR(50) REFERENCES public.h3_zones(id) ON DELETE CASCADE,
    target_zone_id VARCHAR(50) REFERENCES public.h3_zones(id) ON DELETE CASCADE,
    distance_km NUMERIC(5,2) NOT NULL, -- Khoảng cách thực tế giữa 2 vùng (km)
    base_eta_minutes INT NOT NULL, -- Thời gian di chuyển cơ bản (phút)
    is_adjacent BOOLEAN DEFAULT TRUE, -- Có kề sát trực tiếp trong lưới lục giác H3 hay không
    CONSTRAINT unique_edge UNIQUE (source_zone_id, target_zone_id)
);

-- 3. Bảng Tổng quan Chỉ số Vận hành (Metrics Summary)
CREATE TABLE IF NOT EXISTS public.metrics_summary (
    id INT PRIMARY KEY DEFAULT 1,
    center_name VARCHAR(100) DEFAULT 'Trung tâm điều phối Hà Nội',
    is_online BOOLEAN DEFAULT TRUE,
    total_h3_zones INT DEFAULT 30,
    sync_interval_seconds INT DEFAULT 120,
    total_deficit_cars INT DEFAULT 66,
    red_zones_count INT DEFAULT 1,
    confidence_score NUMERIC(5,2) DEFAULT 90.0,
    forecast_mode VARCHAR(20) DEFAULT 'live', -- 'live', 'plus15', 'plus30'
    weather_condition VARCHAR(100) DEFAULT 'Mưa - Giờ cao điểm',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Bảng Đề xuất AI (Proposal AI & Simulation Comparison)
CREATE TABLE IF NOT EXISTS public.proposals (
    id VARCHAR(50) PRIMARY KEY, -- vd: 'PROP-20260805-01'
    agent_version VARCHAR(50) DEFAULT 'gsm14-agent/1.4.0',
    target_zone_id VARCHAR(50) REFERENCES public.h3_zones(id),
    confidence_rate NUMERIC(5,2) DEFAULT 92.0,
    valid_until TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '8 minutes'),
    
    -- Chỉ số So sánh: Không hành động vs Theo proposal
    fulfilment_rate_no_action NUMERIC(5,2) DEFAULT 88.4,
    fulfilment_rate_proposed NUMERIC(5,2) DEFAULT 92.0,
    
    remaining_deficit_no_action INT DEFAULT 66,
    remaining_deficit_proposed INT DEFAULT 58,
    
    avg_eta_no_action NUMERIC(4,1) DEFAULT 7.8,
    avg_eta_proposed NUMERIC(4,1) DEFAULT 6.4,
    
    completed_trips_no_action INT DEFAULT 42,
    completed_trips_proposed INT DEFAULT 52,
    
    deadhead_cost NUMERIC(12,2) DEFAULT 198400, -- Chi phí rỗng xe (VNĐ)
    bonus_cost NUMERIC(12,2) DEFAULT 600000, -- Chi phí thưởng (VNĐ)
    bonus_budget_cap NUMERIC(12,2) DEFAULT 900000,
    net_bonus_revenue NUMERIC(12,2) DEFAULT 600000,
    
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Bảng Lệnh Điều chuyển Xe (Rebalance Commands)
CREATE TABLE IF NOT EXISTS public.rebalance_commands (
    id BIGSERIAL PRIMARY KEY,
    proposal_id VARCHAR(50) REFERENCES public.proposals(id) ON DELETE CASCADE,
    source_zone_id VARCHAR(50) REFERENCES public.h3_zones(id),
    target_zone_id VARCHAR(50) REFERENCES public.h3_zones(id),
    cars_count INT NOT NULL DEFAULT 4,
    eta_minutes INT NOT NULL,
    status VARCHAR(20) DEFAULT 'simulated' -- 'simulated', 'dispatched'
);

-- 6. Bảng Kiểm tra Chính sách Độc lập (Independent Policy Checks)
CREATE TABLE IF NOT EXISTS public.policy_checks (
    id BIGSERIAL PRIMARY KEY,
    proposal_id VARCHAR(50) REFERENCES public.proposals(id) ON DELETE CASCADE,
    policy_name VARCHAR(100) NOT NULL,
    policy_description TEXT,
    action_type VARCHAR(20) NOT NULL DEFAULT 'block', -- 'block' (Chặn duyệt), 'pass' (Cho phép)
    is_passed BOOLEAN DEFAULT TRUE,
    details TEXT
);

-- ====================================================================
-- SEED DATA MẪU (DỮ LIỆU HÀ NỘI XANH SM)
-- ====================================================================

-- Chèn Vùng H3
INSERT INTO public.h3_zones (id, h3_index, name, district, lat, lng, supply, demand, status) VALUES
('HK-1', '88309b28b1ffff', 'Hoàn Kiếm 1', 'Hoàn Kiếm', 21.0285, 105.8542, 14, 24, 'critical'),
('HK-2', '88309b28b3ffff', 'Hoàn Kiếm 2', 'Hoàn Kiếm', 21.0335, 105.8500, 12, 26, 'critical'),
('HBT-1', '88309b28b5ffff', 'Hai Bà Trưng 1', 'Hai Bà Trưng', 21.0125, 105.8550, 18, 22, 'watch'),
('HBT-2', '88309b28b7ffff', 'Hai Bà Trưng 2', 'Hai Bà Trưng', 21.0080, 105.8480, 15, 24, 'deficit'),
('CG-1', '88309b28d1ffff', 'Cầu Giấy 1', 'Cầu Giấy', 21.0360, 105.7830, 20, 4, 'adequate'),
('CG-2', '88309b28d3ffff', 'Cầu Giấy 2', 'Cầu Giấy', 21.0300, 105.7920, 18, 8, 'adequate'),
('BD-1', '88309b28e1ffff', 'Ba Đình 1', 'Ba Đình', 21.0380, 105.8250, 16, 12, 'adequate'),
('BD-2', '88309b28e3ffff', 'Ba Đình 2', 'Ba Đình', 21.0310, 105.8320, 14, 15, 'watch'),
('DD-1', '88309b28f1ffff', 'Đống Đa 1', 'Đống Đa', 21.0180, 105.8280, 15, 18, 'watch'),
('DD-2', '88309b28f3ffff', 'Đống Đa 2', 'Đống Đa', 21.0120, 105.8200, 12, 14, 'adequate'),
('TH-1', '88309b28a1ffff', 'Tây Hồ 1', 'Tây Hồ', 21.0650, 105.8150, 19, 4, 'adequate'),
('TH-2', '88309b28a3ffff', 'Tây Hồ 2', 'Tây Hồ', 21.0580, 105.8280, 15, 6, 'adequate')
ON CONFLICT (id) DO UPDATE SET 
    supply = EXCLUDED.supply,
    demand = EXCLUDED.demand,
    status = EXCLUDED.status;

-- Chèn Quan hệ Đồ thị Kề (Edges & Latency)
INSERT INTO public.h3_graph_edges (source_zone_id, target_zone_id, distance_km, base_eta_minutes, is_adjacent) VALUES
('CG-1', 'HK-1', 7.2, 22, FALSE),
('TH-1', 'HK-1', 5.8, 18, FALSE),
('BD-1', 'HK-1', 3.5, 12, TRUE),
('HK-2', 'HK-1', 1.2, 5, TRUE),
('HBT-1', 'HBT-2', 1.5, 6, TRUE),
('CG-1', 'CG-2', 1.8, 7, TRUE),
('DD-1', 'HBT-2', 2.8, 10, TRUE)
ON CONFLICT (source_zone_id, target_zone_id) DO NOTHING;

-- Chèn Tổng quan
INSERT INTO public.metrics_summary (id, center_name, is_online, total_h3_zones, total_deficit_cars, red_zones_count, confidence_score)
VALUES (1, 'Trung tâm điều phối Hà Nội', TRUE, 30, 66, 1, 90.0)
ON CONFLICT (id) DO NOTHING;

-- Chèn Proposal AI
INSERT INTO public.proposals (
    id, agent_version, target_zone_id, confidence_rate,
    fulfilment_rate_no_action, fulfilment_rate_proposed,
    remaining_deficit_no_action, remaining_deficit_proposed,
    avg_eta_no_action, avg_eta_proposed,
    completed_trips_no_action, completed_trips_proposed,
    deadhead_cost, bonus_cost, bonus_budget_cap
) VALUES (
    'PROP-20260805-01', 'gsm14-agent/1.4.0', 'HK-1', 92.0,
    88.4, 92.0,
    66, 58,
    7.8, 6.4,
    42, 52,
    198400, 600000, 900000
) ON CONFLICT (id) DO NOTHING;

-- Chèn Lệnh điều chuyển xe mô phỏng
INSERT INTO public.rebalance_commands (proposal_id, source_zone_id, target_zone_id, cars_count, eta_minutes) VALUES
('PROP-20260805-01', 'CG-1', 'HK-1', 4, 22),
('PROP-20260805-01', 'TH-1', 'HK-1', 4, 18);

-- Chèn Policy checks
INSERT INTO public.policy_checks (proposal_id, policy_name, policy_description, action_type, is_passed, details) VALUES
('PROP-20260805-01', 'An toàn cung vùng nguồn', 'Mọi vùng nguồn còn tối thiểu 8 xe sẵn sàng sau điều chuyển.', 'block', TRUE, 'Cầu Giấy 1 & Tây Hồ 1 đều còn > 10 xe'),
('PROP-20260805-01', 'Khoảng cách và ETA', 'Giới hạn 8 km và 25 phút cho mỗi lệnh.', 'block', TRUE, 'Tối đa 7.2km / 22 phút'),
('PROP-20260805-01', 'Ngân sách thưởng', 'Chi phí thưởng trong hạn mức cho phép.', 'block', TRUE, '600.000đ / 900.000đ'),
('PROP-20260805-01', 'Hệ số giá khách hàng', 'Mức 1.0x, trần chính sách 1.2x.', 'block', TRUE, 'Mức 1.0x'),
('PROP-20260805-01', 'Độ mới snapshot', 'Snapshot có hiệu lực trong 8 phút kể từ lúc sinh đề xuất.', 'block', TRUE, 'Sinh lúc 20:19 (Hợp lệ tới 20:27)');
