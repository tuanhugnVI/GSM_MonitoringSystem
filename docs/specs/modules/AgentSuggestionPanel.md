# Đặc tả Module: Đề xuất Điều xe (`AgentSuggestionPanel.jsx`)

**Mục đích:** Hiển thị khối giao diện đóng vai trò "Agent Trí tuệ nhân tạo". Nơi phân tích bề mặt và đưa ra lời khuyên điều phối.

### 1. Khai thác Dữ liệu
- **Input Props:** Tổng số Zone bị `deficit` và `surplus`.
- **Logic:** Nếu hệ thống ghi nhận có ít nhất 1 vùng Thừa và 1 vùng Thiếu, kích hoạt giao diện hiển thị các Card (Thẻ) khuyên Admin điều chuyển số xe dư thừa sang vùng thiếu hụt để tối ưu hóa. (Hiện tại Card đang dùng Mock Data).

### 2. Giao diện (UI) & Tương tác
- Trình bày thẻ (Card) có icon đặc trưng, ghi rõ nội dung: "Đề xuất rút N xe từ vùng A sang vùng B".
- Cung cấp nút **Phê duyệt** và nút **Từ chối**.
- Khi bấm **Phê duyệt**: Kích hoạt hàm `onApproveProposal()`. Trạng thái của thẻ chuyển sang duyệt (disabled) và hiện checkmark màu xanh lá cây, không cho phép click 2 lần.
