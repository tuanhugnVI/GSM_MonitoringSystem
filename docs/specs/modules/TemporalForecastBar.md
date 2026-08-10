# Đặc tả Module: Thanh Thời gian (`TemporalForecastBar.jsx`)

**Mục đích:** Bộ điều khiển thời gian mô phỏng (Time Travel Control) và thanh công cụ dự báo tương lai.

### 1. Logic Điều khiển Thời gian Thực (Live Control)
- **Đồng hồ ảo:** Hiển thị giờ ảo `simulatedTimeStr` được cập nhật liên tục từ Simulator (VD: "08:24").
- **Play/Pause:** Nút Pause/Play truyền tải trạng thái qua callback, gọi thẳng `dataSimulator.togglePause()`.
- **Gia tốc thời gian (Speed Multiplier):** Cung cấp các mức độ tua nhanh (1x, 10x, 60x, 300x). Gọi hàm `dataSimulator.setSpeedMultiplier(m)`. Khi chuyển lên các mức tốc độ cao (VD: 300x), UI bản đồ sẽ update liên tục (chớp nháy) do vòng lặp Tick diễn ra rất nhanh.

### 2. Logic Trình chiếu Dự báo (Forecast Control)
- Thanh công cụ chứa danh sách các mốc thời gian (+30p, +1h, +2h).
- Khi chọn 1 mốc thời gian, callback `onSelectForecast(time)` được gọi, báo hiệu cho hệ thống đổi Heatmap sang chế độ dự báo. (Đây là tính năng đón đầu, chưa kích hoạt logic AI render thực tế).
