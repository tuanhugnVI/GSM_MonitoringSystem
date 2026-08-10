# Đặc tả Module: Bản đồ Địa lý (`MapArea.jsx`)

**Mục đích:** Trực quan hóa dữ liệu lên nền bản đồ địa lý bằng `react-leaflet`.

### 1. Hiển thị Lưới Lục giác (Polygon Rendering)
- Nhận mảng `zones` từ App truyền xuống.
- Mapping qua từng Zone: Trích xuất `lat`, `lng`. Dùng hàm `cellToBoundary(hex)` của `h3-js` để chuyển mã H3 thành tập hợp 6 điểm tọa độ tọa thành hình Polygon.
- **Rules Tô màu (Styling):**
  - Vùng ẩn (`!is_active`): `fillColor = transparent`, nét đứt màu xám.
  - Vùng thiếu hụt: `fillColor = #FF3B30` (Đỏ).
  - Vùng cân bằng: `fillColor = #34C759` (Xanh lá).
  - Vùng theo dõi: `fillColor = #FFCC00` (Vàng).

### 2. Chế độ Tương tác (Zone Management Mode)
- Khi Admin bật mode này, bản đồ cho phép Click thẳng vào Lục giác.
- Mở `Popup` của Leaflet:
  - Text Input: Cho phép Admin gọi hàm `onRenameZone` để đổi tên (Trigger hàm đổi tên của Simulator).
  - Button "Con mắt": Bắt sự kiện Click, gọi `stopPropagation()` để chống bong bóng sự kiện của Leaflet, sau đó Trigger hàm `onToggleZoneVisibility` lên App để ẩn/hiện lưới.

### 3. Layer Management
- Nghe theo biến `layerToggles` truyền từ `App.jsx`. Các class Tailwind hoặc logic React sẽ loại bỏ việc render các đối tượng Polygon / Tooltip nếu người dùng chủ động tắt hiển thị (Lưới Res 7, Res 9).
