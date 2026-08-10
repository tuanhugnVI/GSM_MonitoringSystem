# Tài liệu Đặc tả Kỹ thuật: ML Anomaly Detection (Mô hình 6 Tầng)

Tài liệu này mô tả chi tiết logic, thuật toán và quy trình xử lý của module `ml_anomaly_detector.py`. Khác với các hệ thống dựa trên luật (Rule-based), module này sử dụng Học không giám sát (Unsupervised Machine Learning) để tự động nhận diện các điểm dữ liệu dị biệt trong không gian đa chiều.

---

## 1. Tổng quan Kiến trúc (Architecture Overview)
Module nhận đầu vào là luồng dữ liệu lịch sử thô (Raw Data) và trải qua 3 giai đoạn chính:
1. **Feature Engineering:** Tổng hợp và tái tạo các Feature (Đặc trưng) đại diện cho 6 tầng (L0-L5).
2. **Anomaly Detection (Isolation Forest):** Chạy thuật toán Học máy để cô lập các điểm dữ liệu bất thường.
3. **Attribution (Z-Score Labeling):** Truy vết nguyên nhân ngược lại để gán nhãn Tầng cho sự kiện bất thường.

---

## 2. Giai đoạn 1: Feature Engineering (Mô phỏng Dòng Dữ Liệu)
Do giới hạn của hệ thống giả lập chỉ có 2 biến lõi là Cầu (`n_requests`) và Cung (`n_idle_cars`), module thực hiện giả lập tương quan bằng toán học để tạo ra **Không gian 7 chiều (7-dimensional Feature Space)**:

| Tầng | Cột dữ liệu (Feature) | Công thức / Logic mô phỏng | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| **L0** | `ping_loss` | Nhiễu Bernoulli (xác suất 0.5% xảy ra) $\times$ Uniform(0.5, 1.0) | Mô phỏng lỗi rớt mạng/mất GPS đột ngột. |
| **L1** | `idle_burn` | $Idle_{t} - Idle_{t-1}$ | Tốc độ "đốt" xe rảnh (Đạo hàm bậc 1 của Cung). Dấu hiệu dẫn báo (Leading indicator). |
| **L2** | `supply_ratio` | $\frac{Idle}{(Requests / 2) + 1}$ | Trạng thái lõi. Cân bằng lý tưởng là 1.0 (Giả định 1 xe gánh 2 cuốc/giờ). |
| **L3** | `time_to_match` | Base TTM (tuỳ thuộc `supply_ratio`) + Nhiễu chuẩn Gaussian. | Chỉ số trễ (Lagging indicator). Đo lường chất lượng dịch vụ. |
| **L3** | `cancel_rate` | Hàm tuyến tính của `time_to_match` + Nhiễu. | Tỷ lệ huỷ chuyến do khách chờ lâu. |
| **L4** | `fraud_score` | Nhiễu Bernoulli (xác suất 0.2% xảy ra) $\times$ Trọng số. | Cụm hành vi ảo (Search nhưng không book, book rồi huỷ). |
| **L5** | `surge_multiplier` | Hàm step kích hoạt khi Demand > 30 và Supply Ratio < 0.5. | Hệ số nhân giá động (Kinh tế học). |

---

## 3. Giai đoạn 2: Thuật toán Phát hiện (Isolation Forest)
> [!NOTE]
> Khác với các thuật toán clustering (như K-Means) đo khoảng cách, **Isolation Forest** phát hiện bất thường bằng cách "cô lập" các điểm. Các điểm bất thường (dị biệt) nằm xa quần thể thường dễ bị cô lập chỉ sau vài lần cắt (chia nhánh cây).

### Cấu hình Thuật toán:
- **Thư viện:** `scikit-learn` (`sklearn.ensemble.IsolationForest`)
- **Chuẩn hoá (Standardization):** Dữ liệu được đưa về phân phối chuẩn $Z = \frac{x - \mu}{\sigma}$ bằng `StandardScaler` trước khi đưa vào mô hình để tránh việc các tính năng có thang đo lớn (như `idle_burn`) áp đảo các tính năng nhỏ (như `cancel_rate`).
- **Hyperparameters:**
  - `n_estimators = 100`: Số lượng cây quyết định ngẫu nhiên trong rừng.
  - `contamination = 0.03`: Giả định rằng 3% dữ liệu trong thực tế là có tính dị biệt. Hệ thống sẽ chọn ra top 3% các điểm dễ bị cô lập nhất.
  - `random_state = 42`: Cố định seed để đảm bảo tính tái lập (Reproducibility).

### Output của Model:
- `predictions`: Nhãn `1` (Bình thường) hoặc `-1` (Bất thường).
- `anomaly_score`: Điểm số bất thường âm (càng âm sâu càng dị biệt).

---

## 4. Giai đoạn 3: Attribution & Labeling (Gán nhãn L0-L5)
Khi thuật toán trả về một điểm bị đánh nhãn `-1` (Anomaly), hệ thống cần biết **"Tại sao điểm này bị cô lập?"** để báo cáo cho AI Agent.

**Giải thuật Attribution (Truy vết Z-Score):**
1. Lấy ra Vector dữ liệu của điểm dị biệt đó (ví dụ: `v = [0.1, -15, 0, 18.5, 0.4, 0, 3.2]`).
2. Chuyển Vector `v` sang dạng chuẩn hoá (Standardized Vector) so với trung bình quần thể: $Z_{v} = [z_0, z_1, z_2, z_3, z_4, z_5, z_6]$.
3. Lấy giá trị tuyệt đối: $|Z_{v}|$.
4. Tìm chiều (Feature) có độ lệch chuẩn (Z-Score) lớn nhất: $Feature_{culprit} = \argmax(|Z_{v}|)$.
5. Mapping chiều gây lỗi lớn nhất về các Tầng L0-L5.

*Ví dụ:* Nếu $Z_{time\_to\_match}$ (L3) là 5.0 (lệch 5 độ lệch chuẩn so với bình thường), hệ thống sẽ gán nhãn sự kiện này là **L3: Thời gian chờ xe (TTM) quá cao**.

---

## 5. Cấu trúc Output (JSON Schema)
Dữ liệu cuối cùng được xuất ra file `anomalies_data.json` và bắn qua Event Bus cho AI Agent:

```json
{
  "hour": 18,
  "hex_id": "87415cb4effffff",
  "layer": "L2",
  "type": "imbalance",
  "severity": "critical", // Phân cấp dựa trên Anomaly Score của Isolation Forest
  "message": "[ML Detected] Mất cân bằng cung cầu nghiêm trọng (Score: -0.125)",
  "metrics": {
    "requests": 145,
    "idle": 5,
    "supply_ratio": 0.07,
    "time_to_match_mins": 13.5,
    "cancel_rate": 0.35,
    "surge": 2.8
  }
}
```

> [!TIP]
> Bằng cách sử dụng Machine Learning, nếu sau này chúng ta cắm luồng dữ liệu thật của Xanh SM vào, hệ thống không cần chỉnh sửa bất kỳ logic if-else nào, model sẽ tự học lại phân phối (Distribution) mới và tự tìm ra các Anomaly thực tế.
