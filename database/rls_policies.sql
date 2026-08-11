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

-- Bước 1: Xoá SẠCH policy cũ trên 4 bảng này.
--
-- Bắt buộc phải làm, và phải làm tự động. Policy trong Postgres cộng dồn theo
-- OR: chỉ cần sót một policy "allow all" cũ là toàn bộ phần dưới vô nghĩa.
-- Thực tế đã xảy ra đúng lỗi này - bảng zones khoá được nhưng agent_proposals
-- vẫn để anon đọc, vì còn một policy mở sót lại.
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('zones','zone_metrics_history','agent_proposals','dispatch_history')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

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

-- Bước 4: Kiểm chứng. Chạy câu dưới, mỗi bảng phải có ĐÚNG MỘT policy và cột
-- roles phải là {authenticated}. Nếu thấy bảng nào có 2 policy trở lên, hoặc
-- roles là {public}/{anon}, thì Bước 1 chưa dọn sạch.
--
--   SELECT tablename, policyname, roles, cmd
--   FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename;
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
