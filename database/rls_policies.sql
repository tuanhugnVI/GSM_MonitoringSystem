-- =============================================================================
-- Row Level Security cho GSM Command Center
-- =============================================================================
-- Chạy file này trong Supabase SQL Editor.
--
-- BỐI CẢNH: anon key bắt buộc nằm trong bundle JavaScript, ai mở DevTools cũng
-- đọc được. Trước đây RLS mở toàn bộ nên bất kỳ ai cũng XOÁ sạch được
-- agent_proposals. Sau khi chạy file này, anon key một mình KHÔNG làm được gì;
-- mọi truy vấn đều đòi phiên đăng nhập hợp lệ của điều phối viên.
--
-- Hệ thống dành cho admin nội bộ nên quy tắc rất đơn giản: đã đăng nhập thì
-- toàn quyền, chưa đăng nhập thì không thấy gì.
-- =============================================================================

-- Bước 1: Xem các policy đang tồn tại. Chạy riêng câu này TRƯỚC, và xoá thủ
-- công những policy cũ kiểu "allow all" nếu có - policy trong Postgres cộng
-- dồn theo OR, nên chỉ cần sót một policy mở là mọi thứ dưới đây vô nghĩa.
--
--   SELECT schemaname, tablename, policyname, roles, cmd
--   FROM pg_policies WHERE schemaname = 'public';

-- Bước 2: Bật RLS. Khi đã bật mà không có policy nào khớp thì mặc định là TỪ CHỐI.
ALTER TABLE zones                ENABLE ROW LEVEL SECURITY;
ALTER TABLE zone_metrics_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_proposals      ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatch_history     ENABLE ROW LEVEL SECURITY;

-- Bước 3: Cấp toàn quyền cho điều phối viên đã đăng nhập.
-- TO authenticated là phần cốt lõi: role anon không nằm trong đó, nên phiên
-- chưa đăng nhập bị chặn kể cả khi có anon key.

DROP POLICY IF EXISTS "dieu_phoi_vien_toan_quyen" ON zones;
CREATE POLICY "dieu_phoi_vien_toan_quyen" ON zones
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "dieu_phoi_vien_toan_quyen" ON zone_metrics_history;
CREATE POLICY "dieu_phoi_vien_toan_quyen" ON zone_metrics_history
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "dieu_phoi_vien_toan_quyen" ON agent_proposals;
CREATE POLICY "dieu_phoi_vien_toan_quyen" ON agent_proposals
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "dieu_phoi_vien_toan_quyen" ON dispatch_history;
CREATE POLICY "dieu_phoi_vien_toan_quyen" ON dispatch_history
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Bước 4: Kiểm chứng. Chạy lại truy vấn ở Bước 1, mỗi bảng phải có đúng một
-- policy và cột roles phải là {authenticated}.
--
-- Kiểm tra thực tế: đăng xuất khỏi ứng dụng rồi mở Console trình duyệt chạy
--   await supabase.from('agent_proposals').select('*')
-- Kết quả phải là mảng rỗng, không phải danh sách đề xuất.

-- =============================================================================
-- Tạo tài khoản điều phối viên
-- =============================================================================
-- Không tạo bằng SQL. Vào Supabase Dashboard > Authentication > Users >
-- "Add user", nhập email và mật khẩu, BẬT "Auto Confirm User" (nếu không
-- Supabase sẽ gửi email xác nhận và tài khoản chưa dùng được ngay).
--
-- Nên tắt luôn tính năng tự đăng ký ở Authentication > Providers > Email >
-- "Enable sign-ups", vì hệ thống này chỉ dành cho tài khoản do quản trị cấp.
-- =============================================================================
