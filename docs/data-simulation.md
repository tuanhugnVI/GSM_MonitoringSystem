# Tài liệu Kiến trúc Data Simulator
*Mô phỏng dữ liệu phân bổ phương tiện và H3 Res 7/9*

## 1. Tổng quan (Overview)
`DataSimulator` (`src/services/dataSimulator.js`) là bộ não chịu trách nhiệm sinh dữ liệu giả lập thời gian thực cho Bảng điều khiển Xanh SM. Mục tiêu là tạo ra sự thay đổi linh động, hữu cơ và chân thực nhất cho **13,000 phương tiện** phân bổ khắp nội thành Hà Nội.

## 2. Khởi tạo Lưới H3 Toàn Nội Thành (H3 Grid Generation)
Thay vì hard-code các điểm tĩnh, hệ thống sử dụng `h3-js` để phủ kín vùng lõi Hà Nội bằng **~127 ô lục giác (H3 Res 7)**.

```javascript
// Sử dụng hàm gridDisk với bán kính k=6 quanh trung tâm Hoàn Kiếm (21.0285, 105.8542)
const centerHex = latLngToCell(21.0285, 105.8542, 7);
const hexes = gridDisk(centerHex, 6);
```

Tổng số xe vận hành trực tuyến (~7800 xe `activeFleet`) được rải đều ngẫu nhiên vào các vùng này ở thời điểm khởi tạo, trung bình khoảng 40-80 xe mỗi Zone.

## 3. Mô hình Cung - Cầu & Diurnal Curve
Nhu cầu gọi xe không tĩnh mà tuân theo phân phối **Bimodal Gaussian** (hai đỉnh) đặc trưng của giao thông đô thị:
- **Đỉnh sáng:** 8:00 AM (đi làm).
- **Đỉnh chiều:** 17:30 PM (tan tầm).

```javascript
getTimeOfDayFactor(minutes) {
  const hours = (minutes / 60) % 24;
  const morningPeak = Math.exp(-Math.pow(hours - 8, 2) / (2 * Math.pow(1.5, 2))) * 1.6;
  const eveningPeak = Math.exp(-Math.pow(hours - 17.5, 2) / (2 * Math.pow(2.0, 2))) * 1.8;
  return 0.3 + morningPeak + eveningPeak; // Base = 0.3
}
```

## 4. Thuật toán Random Walk & Biến động Nguồn cung
Điểm cốt lõi của MVP là không cần theo dõi chi tiết tọa độ GPS của 13,000 xe. Thay vào đó, ta theo dõi **Mật độ (Density / activeFleet)** tại mỗi Zone.

Khi đồng hồ trôi (tick), lượng xe rảnh tại một khu vực sẽ biến động dựa trên 3 yếu tố:
1. **Random Drift (Trôi ngẫu nhiên):** Xe di chuyển vô định qua lại giữa các Zone, mô phỏng nhiễu.
2. **Driver Repositioning (Chuyển dịch theo Trợ giá):** Xe tự động có xu hướng chảy về vùng có trợ giá (`subsidyCoefficient`) cao.
3. **Trips Taken (Tiêu thụ do Nhu cầu):** Vùng có nhu cầu gọi xe cao sẽ lập tức "khóa" xe rảnh thành cuốc xe, làm sụt giảm nhanh `activeFleet`.

```javascript
// Tính toán ở mỗi chu kỳ tick()
const driftNoise = this.getRandomNoise(-4, 4); 
const driverFlowIn = Math.max(0, Math.floor((zone.subsidyCoefficient || 1.0) * 2) - 2);
const tripsTaken = Math.min(activeFleet * 0.2, (newDemand / 100) * 8);

// Lượng xe rảnh mới:
activeFleet = Math.max(5, Math.round(activeFleet + driftNoise + driverFlowIn - tripsTaken));
```

## 5. Bản đồ Nhiệt Cung - Cầu (Supply-Demand Gap Heatmap)
Để mang lại trải nghiệm thị giác tốt nhất, hệ thống tính toán Tỷ lệ Cung/Cầu (Supply Ratio) và dùng **HSL Gradient** mịn (Xanh lá $\rightarrow$ Vàng $\rightarrow$ Đỏ) thay vì màu tĩnh.

```javascript
// Nhu cầu dự kiến cần bao nhiêu xe (Hệ số quy đổi 2.0)
const expectedDemandFleet = demand / 2.0; 
const ratio = expectedDemandFleet > 0 ? fleet / expectedDemandFleet : 1;

// Ánh xạ dải ratio (0.4 thiếu nghiêm trọng -> 1.2 dư thừa) vào dải màu HSL (0 Đỏ -> 120 Xanh)
const mappedRatio = Math.max(0, Math.min(1, (ratio - 0.4) / 0.8));
const hue = mappedRatio * 120;
return `hsl(${hue}, 85%, 45%)`;
```
Hệ thống này giúp nhân viên điều hành ngay lập tức nhìn ra các vùng "đỏ rực" đang thiếu hụt xe nghiêm trọng và điều xe bù đắp.
