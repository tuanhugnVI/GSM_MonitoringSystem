# 🚀 DOCUMENT ĐẶC TẢ TÍNH NĂNG HỆ THỐNG GSM CONTROL CENTER (XANH SM)
> **Dành cho thiết kế UX/UI Stitch / Product Team**  
> *Hệ thống Điều phối Cung–Cầu Xe Công Nghệ Realtime dựa trên Bản đồ Lục giác (H3 Grid) & AI Agent (HITL - Human-In-The-Loop)*

---

## 📌 1. Bối cảnh & Mục tiêu Hệ thống (Product Overview)
Hệ thống **GSM Control Center (XANH SM)** là trung tâm điều hành vận hành trực tiếp của Điều hành viên (Admin/Dispatcher).  
Mục tiêu là phát hiện sớm các **Điểm nóng thiếu hụt xe (Hotspots)** tại từng khu vực trong thành phố, sử dụng **AI Agent** gợi ý kế hoạch **Điều chuyển xe (Rebalance Dispatch)** từ các vùng dư xe đến vùng thiếu xe nhằm tối ưu tỷ lệ đáp ứng chuyến, giảm thời gian chờ của khách và tối thiểu chi phí chạy rỗng (deadhead cost).

---

## 📐 2. Triết lý Thiết kế (Design Principles)
1. **Map-First Focus**: Bản đồ lục giác H3 là trọng tâm của toàn màn hình. Bản đồ **không bao giờ biến mất hay thu nhỏ** khi tương tác.
2. **Flexible Draggable Floating Panels**: Tất cả các bảng điều khiển (Panels) nổi trên nền bản đồ và **có thể kéo–thả (Drag & Drop)** di chuyển tự do khắp màn hình theo vị trí mong muốn của Admin.
3. **Mở đồng thời nhiều Panel**: Cho phép mở xếp chồng nhiều panel cùng lúc hoặc thu gọn theo nhu cầu.
4. **Human-In-The-Loop (HITL)**: AI Agent đưa ra gợi ý phân tích ➔ Admin xem xét, chỉnh sửa số lượng ➔ Ấn Duyệt chính thức phát lệnh.

---

## 🧩 3. Danh sách Tính năng & Component Hệ thống (Feature Breakdown)

### 3.1. Navigation Sidebar (Thanh Điều hướng Trái)
- **Tính năng Mở & Thu gọn (Collapsible Sidebar)**:
  - Trạng thái mở rộng (256px) ➔ Trạng thái thu gọn (64px icon-only).
  - Nút bấm Toggle `<` / `>` ở góc trên.
- **Danh mục Menu chính**:
  - `Bản đồ điều phối` (Màn hình Console chính).
  - `Proposal AI` (Trình duyệt đề xuất chi tiết).
  - `Báo cáo vận hành` (Analytics & Thống kê).
  - `Lịch sử & Audit` (Log hành động & Quyết định).
  - `Cài đặt Zone` (Quản lý danh sách 91 ô lục giác H3, đổi tên Zone custom, bật/tắt hiển thị, sync Supabase DB).

---

### 3.2. Top Bar & Command Bar (Thanh Trạng thái & Thanh Lệnh)
1. **Status Bar (Thanh trạng thái trên cùng)**:
   - Tên trung tâm điều phối (e.g. *Hà Nội*), trạng thái Trực tuyến.
   - Thống kê thời gian dự báo (+15p, +30p).
   - Tình trạng thời tiết (e.g. *Mưa lớn giờ cao điểm*).
   - Nút bật nhanh **Chính sách (Policy Check)** `5/5 đạt`.
2. **Forecast Time Slider (Thanh thời gian dự báo)**:
   - Chuyển mốc thời gian từ `Hiện tại (Live)` ➔ `+15 phút` ➔ `+30 phút` để xem dự báo nhu cầu tương lai.
3. **Command Bar (Thanh lệnh 5 Chip Bật/Tắt Panel)**:
   - `Cung–cầu` (Badge hiển thị số vùng đỏ).
   - `Gợi ý agent` (Badge hiển thị số vùng khẩn cấp).
   - `Bảng điều chuyển` (Badge hiển thị số lệnh active & cảnh báo vượt quỹ xe).
   - `Chính sách` (Bảng ngưỡng chính sách điều hành).
   - `Nhật ký` (Log thao tác).

---

### 3.3. Interactive Hexagon Map (Bản đồ Lục giác H3 & Visual Flow)
- **Lưới ô H3 Hexagon (Spatial Resolution 7)**:
  - Tô màu 5 cấp độ theo mức cân bằng Cung–Cầu:
    - 🟢 **Vùng dư (Surplus)**: `#10B981` (Có nhãn `Tây Hồ +15 xe`).
    - ⚪ **Bình thường (OK)**: `#64748B`.
    - 🟡 **Theo dõi (Watch)**: `#F59E0B`.
    - 🔴 **Thiếu xe (Deficit)**: `#EF4444`.
    - 🔴 **Khẩn cấp (Critical)**: `#DC2626`.
- **Zoom & Highlight khi click Zone**:
  - Bấm vào bất kỳ dòng Zone nào ở Panel ➔ Bản đồ tự động thực hiện hiệu ứng mượt `flyTo` phóng to mức `zoom: 14.5` vào tâm ô H3.
  - Ô H3 được chọn phát viền Xanh Cyan sáng phát quang 5px (`#00F5D4`).
- **Animated Flowing Chevrons (`❯❯❯`) & Mũi tên cong**:
  - Đường cong Bezier mềm mại kết nối từ vùng dư xe ➔ vùng thiếu xe.
  - Hạt mũi tên `❯❯❯` trôi liên tục theo chiều di chuyển từ điểm đầu đến điểm cuối.
  - Mũi tên đầu nhọn (`➔`) chỉ thẳng vào ô đích.
  - **Floating Badge**: Hiển thị thẻ số lượng xe & thời gian di chuyển `🚚 X xe (YYp)` giữa đường cong.
  - **Tương tác Rê chuột (Hover)**: Rê chuột vào bất kỳ lệnh điều chuyển nào ➔ Đường mũi tên tương ứng trên bản đồ phát sáng rực rỡ màu Cyan `#00F5D4`.

---

### 3.4. Gợi ý từ Agent Panel (`AgentSuggestionPanel`)
1. **Thẻ Tổng quan Điều phối Toàn thành phố (`CityOverviewCard`)**:
   - Thống kê tổng thể: `Số vùng nóng`, `Tổng số xe điều chuyển`, `Tỷ lệ đáp ứng dự kiến`.
   - Bảng phân rã luồng điều chuyển từng vùng nóng (Nguồn ➔ Đích, Trợ giá công ty %, Số xe).
2. **Thẻ So sánh Chỉ số Vận hành Before & After (`ImpactComparisonCard`)**:
   - So sánh đối đầu giữa **Không làm gì (No Action)** vs **Theo đề xuất Agent (Proposed)**:
     - Tỷ lệ đáp ứng chuyến (Fulfilment Rate): `88.4% ➔ 92.0%` (`+3.6%`).
     - Thiếu hụt xe (Deficit): `66 xe ➔ 58 xe` (`-8 xe`).
     - Thời gian đón trung bình (Avg ETA): `7.8p ➔ 6.4p` (`-1.4p`).
     - Chuyến hoàn thành: `42 ➔ 52 chuyến` (`+10 chuyến`).
     - Thống kê Ngân sách thưởng & Chi phí rỗng (Deadhead cost).
3. **Phân tích Nguyên nhân & Bằng chứng (Explanation & Evidence)**:
   - Nhu cầu 5 phút qua, xe rảnh trong vùng, tỷ lệ hủy chuyến.
   - Lịch sử đổi chiến thuật & Các phương án bị loại bỏ.
4. **Hỏi lại Agent (Ask Agent)**:
   - Ô thoại cho phép Admin chat/hỏi trực tiếp AI Agent về căn cứ đưa ra đề xuất.

---

### 3.5. Bảng Điều chuyển Panel (`DispatchBoardPanel`)
- **Quỹ xe Vùng Nguồn (Inventory Chips)**:
  - Hiển thị lượng xe rảnh khả dụng còn lại của từng vùng nguồn (e.g. *Tây Hồ: còn 7/15 xe*).
  - Cảnh báo màu đỏ nổi bật nhấp nháy khi bị rút quá quỹ xe khả dụng.
- **Danh sách Lệnh Điều chuyển (Dispatch Commands)**:
  - Xem và chỉnh sửa trực tiếp số lượng xe từng lệnh.
  - **Thông tin Trợ giá từ Công ty (`Company Subsidy %`)**: Hiển thị tỷ lệ công ty trợ giá (e.g. *Trợ giá công ty: 40% ~ 6.000đ/chuyến*).
  - Thêm lệnh điều chuyển thủ công mới hoặc Xóa lệnh.
  - Nút **Mô phỏng lại (Resimulate)** & **Duyệt tất cả (Approve All)**.

---

### 3.6. Bảng Chính sách Panel (`ZonePolicyPanel`)
- Quản lý 5 ngưỡng chính sách điều hành an toàn:
  1. *An toàn cung vùng nguồn* (Mỗi vùng nguồn còn tối thiểu X xe).
  2. *Khoảng cách & ETA tối đa* (Giới hạn km & phút).
  3. *Ngân sách thưởng tối đa* (Cap ngân sách).
  4. *Hệ số giá khách hàng (Surge Multiplier)*.
  5. *Độ mới Snapshot dữ liệu*.

---

### 3.7. Nhật ký Vận hành Panel (`SessionLogPanel`)
- Lưu vết toàn bộ chuỗi hành động của Admin và Hệ thống trong phiên làm việc.

---

## 🗄️ 4. Tích hợp Dữ liệu & Backend (Database Integration)
- **Supabase PostgreSQL Sync**:
  - Bảng `h3_zones`: Đồng bộ tên zone custom, vị trí lat/lng, supply, demand, status, is_visible.
  - Bảng `metrics_summary`: Thống kê tổng xe thiếu hụt, số vùng đỏ, độ tin cậy.
  - Bảng `proposals` & `rebalance_commands`: Lưu đề xuất và lệnh điều chuyển.
- **LocalStorage Sync**: Lưu cấu hình tên zone tùy chỉnh (`xanhsm_zone_names`).

---

## 🎨 5. Gợi ý Hướng phát triển UX/UI cho Stitch
1. **Dark Mode Cyberpunk Control Center Aesthetic**: Đảm bảo tone màu tối sang trọng (`#0F0F12`), kết hợp màu accent Cyan `#00F5D4` và Emerald `#00A389`.
2. **Dynamic Flow Visualizations**: Tối ưu chuyển động mượt cho hạt mũi tên `❯❯❯` và hiệu ứng lướt hover giữa list item và bản đồ.
3. **Clean Micro-Interactions**: Làm nổi bật các chỉ số thay đổi (Delta badges `+3.6%`, `-1.4p`) bằng typography sắc nét (Google Font Inter hoặc Outfit).
