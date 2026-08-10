# Đặc tả Module: Trạng thái Ứng dụng (`App.jsx`)

**Mục đích:** Là Controller trung tâm, nhận dữ liệu (Subscribe) từ Simulator và ném Data xuống các Component con (Unidirectional Data Flow).

### 1. Cấu trúc State (React Hooks)
- `zones`: Array chứa thông tin Realtime của 127 lục giác.
- `commands`: Lịch sử các lệnh điều phối xe.
- `layerToggles`: Object lưu trạng thái bật/tắt hiển thị lớp bản đồ (H3 Res 7, H3 Res 9, Flow Arcs).
- `isSimPaused`: Boolean nhận tín hiệu từ Simulator để đổi UI nút Play/Pause.

### 2. Logic Giao dịch (Transactions)
- **Duyệt phương án (`handleApproveProposal`):**
  - Input: Bấm nút "Phê duyệt" ở UI.
  - Logic: Cập nhật cứng (Immutable State) mảng `zones`: Trừ thẳng 8 xe ở vùng Thừa (VD: Tây Hồ), cộng 8 xe ở vùng Thiếu (VD: Ba Đình). Thay đổi trạng thái về `balanced`.
  - Sinh một Object command mới đẩy vào mảng `commands`.
  - Hiển thị Toast Notification báo thành công.

### 3. Điều hướng (Routing)
- Thay vì dùng `react-router`, hệ thống quản lý view bằng State `currentView` ('dashboard', 'proposals', 'analytics', 'history', 'zones').
- Tùy vào giá trị của `currentView` mà sẽ Mount/Unmount các component tương ứng nhưng MapArea luôn giữ nguyên trạng thái nếu nằm trong dashboard.
