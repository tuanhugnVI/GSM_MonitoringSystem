-- =============================================================================
-- Chính sách vận hành + trường Human-in-the-loop cho lịch sử điều động
-- =============================================================================
-- Chạy trong Supabase SQL Editor, SAU rls_policies.sql.
--
-- THIẾT KẾ: một bản chính sách duy nhất áp cho toàn thành phố (ràng buộc
-- id = 1), thay cho cách cũ mỗi khu vực một cấu hình riêng. Mọi tham số ở đây
-- đều CÓ TÁC DỤNG THẬT: hai tham số đầu đi thẳng vào phép tính ROI của Agent,
-- ba tham số sau chặn giới hạn khi điều phối viên duyệt lệnh.
-- =============================================================================

CREATE TABLE IF NOT EXISTS operation_policy (
  id                        int PRIMARY KEY DEFAULT 1,

  -- Đi vào công thức ROI của OR-Tools (agent_engine.py).
  cost_per_km_vnd           int     NOT NULL DEFAULT 15000,  -- chi phí xe chạy rỗng mỗi km
  revenue_per_ride_vnd      int     NOT NULL DEFAULT 80000,  -- doanh thu bình quân mỗi cuốc

  -- Chặn giới hạn lúc điều phối viên duyệt.
  max_surge_multiplier      numeric NOT NULL DEFAULT 2.0,    -- trần giá động, giữ uy tín thương hiệu
  min_roi_percent           numeric NOT NULL DEFAULT 0,      -- ROI dưới ngưỡng này thì cảnh báo
  max_vehicles_per_dispatch int     NOT NULL DEFAULT 40,     -- trần số xe mỗi lệnh

  -- Gói huy động cho điều phối viên chọn khi duyệt.
  mobilization_packages     jsonb   NOT NULL DEFAULT '[
    {"name": "Tiêu chuẩn",  "vehicles": 10, "subsidy_percent": 0},
    {"name": "Tăng cường",  "vehicles": 25, "subsidy_percent": 20},
    {"name": "Khẩn cấp",    "vehicles": 40, "subsidy_percent": 40}
  ]'::jsonb,

  updated_at                timestamptz DEFAULT now(),
  CONSTRAINT chi_mot_ban_chinh_sach CHECK (id = 1)
);

-- Tạo sẵn bản mặc định để giao diện luôn có thứ để đọc.
INSERT INTO operation_policy (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Ghi lại quyết định của con người kèm mỗi lệnh điều động.
ALTER TABLE dispatch_history ADD COLUMN IF NOT EXISTS surge_applied  numeric;
ALTER TABLE dispatch_history ADD COLUMN IF NOT EXISTS package_name   text;
ALTER TABLE dispatch_history ADD COLUMN IF NOT EXISTS subsidy_percent numeric;

-- RLS: cùng quy tắc như các bảng khác - đã đăng nhập thì toàn quyền.
ALTER TABLE operation_policy ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "dieu_phoi_vien_toan_quyen" ON operation_policy;
CREATE POLICY "dieu_phoi_vien_toan_quyen" ON operation_policy
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
