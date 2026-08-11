# GSM Monitoring System - Technical Specifications & Architecture

*Document Version: 1.0 (Post-Supabase Integration)*
*Purpose: Provide complete context for any AI Agent or Developer continuing development on this system.*

## 1. System Overview
GSM Monitoring System là một hệ thống Dashboard phân tích, giả lập và điều phối đội xe điện (EV Fleet) bằng Trí tuệ nhân tạo (AI Agent). 
Hệ thống kết hợp giữa mô phỏng dữ liệu thời gian thực (React), phát hiện bất thường bằng Machine Learning (Python/Scikit-learn), tối ưu hóa vận trù học (OR-Tools) và suy luận chuỗi (ReAct) bằng LLM (Groq).

**Kiến trúc tổng thể gồm 3 thành phần chính:**
1. **Frontend (Vite + React + TailwindCSS):** Hiển thị bản đồ nhiệt (Heatmap), bảng điều khiển, giả lập thời gian (Data Simulator).
2. **Backend (FastAPI + Python):** Xử lý API AI Agent, tính toán OR-Tools, sinh dữ liệu giả lập.
3. **Database (Supabase):** Lưu trữ Persistent Data cho các đề xuất (Proposals) và Lịch sử điều chuyển (Dispatch History).

---

## 2. Frontend Architecture (React)

### 2.1 Core State & Services
- **`App.jsx`**: Trái tim của ứng dụng. Quản lý trạng thái Views, Fetch data từ Supabase, hiển thị UI.
- **`dataSimulator.js`**: Service giả lập dữ liệu. Nó sử dụng `setInterval` (2 giây/lần) để mô phỏng dòng chảy thời gian, tự động thay đổi trạng thái của các `zones` (Thặng dư/Thiếu hụt) và đẩy `activeAnomalies` lên UI.

### 2.2 Components chính
- **`MapArea.jsx`**: Hiển thị bản đồ (SVG/HTML) trực quan. Có Heatmap (Nhu cầu/Tỉ lệ nhận chuyến) và Lớp Hex Grid (H3).
- **`ProposalsView.jsx`**: Giao diện tab "Động cơ AI Agent". Hiển thị danh sách các đề xuất chưa duyệt và đã duyệt.
- **`HistoryView.jsx`**: Nhật ký vận hành (Lịch sử điều chuyển), load dữ liệu từ Supabase.

### 2.3 Luồng tích hợp (React <-> Supabase)
1. Khởi động: `App.jsx` gọi `supabase.from('agent_proposals')` và `supabase.from('dispatch_history')` để load state.
2. Sinh Đề xuất mới: Khi `dataSimulator` ném ra `activeAnomalies`, `App.jsx` bắn API POST sang FastAPI (`http://localhost:8000/agent/propose`).
3. Lưu Đề xuất: Nhận JSON từ FastAPI, frontend trực tiếp `INSERT` vào bảng `agent_proposals` của Supabase.
4. Phê duyệt (Approve): Khi user click "Phê duyệt" trên UI, frontend `UPDATE` trạng thái thành 'approved' trong `agent_proposals`, đồng thời `INSERT` 1 bản ghi mới vào `dispatch_history`.

---

## 3. Backend Architecture (FastAPI & Agent Engine)

### 3.1 Cấu trúc file
- `server.py`: Chạy server Uvicorn, định nghĩa route `/agent/propose`.
- `agent_engine.py`: Chứa Logic ReAct (Reasoning - Action) của LLM. Tương tác với Groq API (chuẩn OpenAI tool-calling). Model đặt qua biến `GROQ_MODEL`.
- `agent_tools.py`: Chứa các công cụ (Tools) tính toán cho Agent. Cụ thể là hàm `solve_routing_ortools` giải bài toán Min-Cost Flow để điều xe.
- `ml_anomaly_detector.py`: Pipeline chuẩn bị dữ liệu và chạy mô hình Isolation Forest để detect Anomaly tĩnh.

### 3.2 Luồng xử lý của AI Agent (`agent_engine.py`)
1. **Input:** Nhận `anomaly_context` (Sự cố) và `surrounding_zones` (Dữ liệu 12 quận H3 xung quanh) từ Frontend.
2. **Analysis:** LLM (Groq) đóng vai trò Chuyên gia Điều phối. Đánh giá mức độ nghiêm trọng.
3. **Tool Call / Math:**
   - Hệ thống không bắt LLM tự ảo giác (hallucinate) đường đi. Thay vào đó, Backend tự động lấy danh sách `surplus_zones` (Vùng dư) và `deficit_zone` (Vùng thiếu), đẩy vào `solve_routing_ortools`.
   - Tool `solve_routing_ortools` dùng thuật toán **Mạng luồng cực tiểu chi phí (Min-Cost Flow)** để tìm đường điều phối tối ưu nhất (Gần nhất, đủ xe nhất). Trả về JSON cụ thể.
4. **Synthesis:** Đẩy kết quả OR-Tools vào Prompt cho LLM, yêu cầu trả JSON (`response_format: json_object`). LLM dùng kết quả này để viết ra Lý do (Reasoning) thuyết phục bằng Tiếng Việt. JSON trả về được validate qua Pydantic trước khi gửi sang Frontend.
5. **Fallback Mechanism (Cơ chế an toàn):**
   - Nếu Groq API lỗi (hết quota, sai key, timeout) hoặc JSON trả về sai schema. Backend sẽ nhảy vào block `except`.
   - Dùng chính kết quả của `solve_routing_ortools` để build ra một JSON Response thay thế (hàm `_build_fallback_proposal`).
   - Response có chứa tag `[Fallback Mode]` trong phần Reasoning để báo hiệu cho Frontend. Nhờ đó hệ thống KHÔNG BAO GIỜ SẬP.
   - **Lưu ý:** cơ chế này chỉ bọc phần gọi LLM. Lỗi xảy ra khi chuẩn bị dữ liệu (trước khối `try`) vẫn làm endpoint trả HTTP 500.

---

## 4. Database Schema (Supabase)

Supabase được cấu hình Row Level Security (RLS) mở toàn bộ để thuận tiện cho Demo.

### Table: `agent_proposals`
Lưu trữ các kịch bản AI đã suy luận.
- `id` (UUID)
- `proposal_id` (VARCHAR)
- `title`, `title_en` (TEXT)
- `source_zone`, `target_zone` (VARCHAR)
- `quantity` (INT)
- `status` (VARCHAR): 'pending', 'approved', 'rejected'
- `metrics` (JSONB)
- `reasoning`, `reasoning_en` (JSONB)
- `created_at` (TIMESTAMP)

### Table: `operation_policy`
Chính sách vận hành, **một bản duy nhất** (ràng buộc `id = 1`) áp cho toàn thành phố.
Thay cho cách cũ mỗi khu vực một cấu hình riêng. Tạo bằng `database/policy_schema.sql`.
- `cost_per_km_vnd`, `revenue_per_ride_vnd` (INT) — gửi kèm mỗi request `/agent/propose`, đi thẳng vào công thức ROI của OR-Tools. Đổi hai số này có thể khiến Agent chuyển từ phương án điều chuyển sang giá động.
- `max_surge_multiplier`, `min_roi_percent`, `max_vehicles_per_dispatch` — chặn trần cho thao tác duyệt thủ công.
- `mobilization_packages` (JSONB) — danh sách gói huy động `{name, vehicles, subsidy_percent}` để điều phối viên chọn khi duyệt.

### Table: `dispatch_history`
Lưu trữ các lệnh đã được Admin bấm nút "Phê duyệt".
- `id` (UUID)
- `proposal_id` (VARCHAR) - References `agent_proposals`
- `title`, `source_zone`, `target_zone` (TEXT)
- `quantity` (INT)
- `status` (VARCHAR) - Mặc định 'executed'
- `executed_at` (TIMESTAMP)
- `approved_by` (VARCHAR)

---

## 5. Môi trường (Environment Setup)

### Cài đặt Frontend
- `cd src`
- `npm install`
- Chạy: `npm run dev`
- Yêu cầu cấu hình file `.env` ở root:
  - `VITE_SUPABASE_URL=...`
  - `VITE_SUPABASE_ANON_KEY=...`

### Cài đặt Backend
- `cd data_generator`
- Kích hoạt môi trường ảo (venv): `.\.venv\Scripts\Activate.ps1`
- Cài đặt: `pip install -r requirements.txt`
- Chạy Server: `python server.py`
- Yêu cầu cấu hình file `.env` ở root:
  - `GROQ_API_KEY=...` (lấy tại https://console.groq.com/keys)
  - `GROQ_MODEL=...` (tuỳ chọn, mặc định `openai/gpt-oss-120b`)

**Lưu ý hạn mức khi Demo:** Groq free tier giới hạn theo **token/ngày** và tính **riêng cho từng model**
(ví dụ `llama-3.3-70b-versatile` là 100.000 token/ngày). Mỗi lần Agent chạy tốn khoảng 5-8 nghìn token,
tức chỉ được ~15 đề xuất/ngày trên một model. Khi cạn quota, đổi `GROQ_MODEL` sang model khác để có
hạn mức mới. Hết quota không làm sập hệ thống — Agent tự rơi vào Fallback Mode (xem §3.5).

---

## 5.1 Chuẩn bị Triển khai Public (Deployment Readiness)

Hệ thống đã tách hết cấu hình phụ thuộc môi trường ra biến, nên **không còn phải sửa code** khi deploy.

| Biến | Nơi dùng | Mặc định (local) | Khi public |
|---|---|---|---|
| `VITE_AGENT_API_URL` | Frontend (`src/config.js`) | `http://localhost:8000` | URL **https** của backend |
| `ALLOWED_ORIGINS` | Backend (`server.py`) | `*` | Đúng domain frontend |
| `PORT` | Backend (`server.py`) | `8000` | Do nền tảng hosting tiêm vào |
| `GROQ_API_KEY` / `GROQ_MODEL` | Backend | đọc từ `.env` | Đặt ở biến môi trường của host |

- Backend có sẵn `Dockerfile` và route `GET /health` để nền tảng hosting thăm dò.
- **Lưu ý về Vite:** biến `VITE_*` được nhúng vào bundle lúc **build**, không đọc lúc chạy. Đổi biến thì phải build lại.
- **Bắt buộc HTTPS:** trang frontend chạy https sẽ bị trình duyệt chặn nếu gọi backend qua http (mixed content).

### Việc CHƯA làm, cần xong trước khi thực sự public
1. **Siết RLS Supabase.** Hiện anon key nằm trong bundle và RLS mở toàn bộ (xem §4), nên bất kỳ ai cũng xoá/sửa được `agent_proposals`. Cần chuyển thao tác ghi qua backend bằng service key, chỉ để anon `SELECT`.
2. **Cô lập phiên người dùng.** Mọi khách đang ghi chung vào một bảng, nhiều người truy cập sẽ làm danh sách đề xuất lẫn lộn.
3. **Giới hạn quota.** Free tier Groq tính theo token/ngày cho cả project (~15 lượt agent/ngày), dùng chung cho toàn bộ khách truy cập. Cần rate limit hoặc chế độ phát lại đề xuất dựng sẵn.

---

## 6. Định hướng nâng cấp tiếp theo (For Future Agents)
- **Deployment (Docker):** Đóng gói Frontend vào Nginx và Backend vào Gunicorn để chạy trên một con VPS, phục vụ trình diễn (Demo) mà không cần bật Laptop 24/7.
- **Real ML Integration:** Hiện tại Backend đang có script `ml_anomaly_detector.py` chạy độc lập, xuất JSON. Có thể tích hợp việc train và predict Real-time vào một Background Task của FastAPI.
- **Giao diện đa thiết bị (Responsive):** Mặc dù Tailwind đã có Responsive, cần Test cẩn thận trên kích thước màn hình máy chiếu (Projector 1080p) thường dùng cho buổi Pitching.
