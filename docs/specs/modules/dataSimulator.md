# Đặc tả Module: Lõi Giả lập (`dataSimulator.js`)

**Mục đích:** Trái tim của hệ thống, chịu trách nhiệm sinh lưới H3, duy trì đồng hồ thời gian ảo, chạy vòng lặp mô phỏng (Tick) và xử lý đồng bộ DB.

### 1. Khởi tạo Không gian & Thời gian (`constructor`)
- **H3 Grid Generation:** Lấy điểm tâm là Hồ Hoàn Kiếm `(21.0285, 105.8542)`. Dùng hàm `gridDisk(centerHex, 6)` của thư viện `h3-js` để sinh ra 127 lục giác (Res 7).
- **Phân loại Zone (Whitelist/Blacklist):** Dùng Regex lọc tên Phường (lấy từ Nominatim API). Các vùng ven sông (Ngọc Thụy, Bồ Đề...) hoặc xa trung tâm sẽ được mặc định `is_active: false`. Các khu đô thị lớn (Ocean Park, Splendora) được giữ `true`.
- **Đồng hồ ảo:** `simulatedMinutes` (khởi tạo bằng 420 tương đương 07:00 AM), tốc độ mặc định `speedMultiplier = 10` (1 giây ngoài đời = 10 giây ảo).

### 2. Thuật toán Động lực học Cung - Cầu (`tick()`)
Hàm này chạy liên tục mỗi 2 giây, lặp qua tất cả 127 Zone (nhưng bỏ qua các Zone `is_active: false`).
- **Bước 1: Tính Nhu cầu (Demand Index)**
  - Hàm `getTimeOfDayFactor()` trả về hệ số thời gian (Ví dụ giờ cao điểm 8h sáng hệ số là 1.5, giờ trưa là 0.8).
  - `Base Demand = 42 * timeFactor`
  - Sinh một biến nhiễu Poisson-like: `demandNoise = getRandomNoise(-7, 7)`
  - `Final Demand = Math.max(10, Math.min(100, Base Demand + demandNoise))`
- **Bước 2: Cập nhật Số xe nhàn rỗi (Active Fleet Random Walk)**
  - `driftNoise = getRandomNoise(-4, 4)`: Mô phỏng xe trôi dạt vô định giữa các Zone.
  - `driverFlowIn`: Lượng tài xế chủ động chạy vào vùng có trợ giá (`subsidyCoefficient`).
  - `tripsTaken`: Lượng xe mất đi do có khách book (tỷ lệ thuận với `Final Demand`).
  - `Active Fleet = Active Fleet + driftNoise + driverFlowIn - tripsTaken`.
- **Bước 3: Gán Trạng thái (Status)**
  - Tính tỷ lệ đáp ứng: `supplyRatio = activeFleet / (Demand / 2.0)`.
  - `< 0.65` ➔ Thiếu hụt trầm trọng (`deficit`).
  - `< 0.95` ➔ Cần theo dõi (`watch`).
  - `> 1.35` ➔ Đang dư thừa (`surplus`).
  - Còn lại ➔ Cân bằng (`balanced`).

### 3. Đồng bộ Dữ liệu (Database Sync)
- **`syncZonesToDatabase()`:** Chạy lúc khởi tạo. `SELECT` toàn bộ DB hiện tại. Merge trạng thái `is_active` từ DB vào Memory để tôn trọng thao tác chỉnh sửa tay của Admin, sau đó mới `UPSERT` đè lên DB.
- **Batching Metrics:** Trong hàm `tick()`, các chỉ số (demand, fleet) được gom vào `metricsBuffer`. Đủ 10 phút thời gian ảo thì kích hoạt `supabase.insert()` một lần để tránh vỡ Rate Limit.
