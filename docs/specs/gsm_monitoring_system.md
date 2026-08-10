# Đặc tả Kỹ thuật: GSM Monitoring System & Backend Simulator

## 1. Tóm tắt
**GSM Monitoring System** là trung tâm điều hành giả lập bản đồ mật độ xe điện Xanh SM (GSM) tại Hà Nội, trực quan hóa sự dịch chuyển cung - cầu (qua lưới H3) theo thời gian thực.
Tài liệu này đặc tả việc **tái cấu trúc hệ thống**: tách rời phần lõi giả lập (`dataSimulator.js`) từ Frontend (Client-side) sang một **Backend Service độc lập** chạy ngầm 24/7. Đồng thời, hệ thống giữ nguyên thiết kế phục vụ duy nhất 1 Admin và chuẩn bị sẵn cổng kết nối (API) để tích hợp với thuật toán AI Điều phối xe trong tương lai.

## 2. Mục tiêu & Không thuộc phạm vi
**Mục tiêu (Goals):**
- Tách Module Simulator thành một Backend Service (Node.js) riêng biệt.
- Xây dựng luồng đồng bộ trạng thái một chiều: Server -> Supabase DB -> Client (Dashboard) qua cơ chế Realtime.
- Định nghĩa Hợp đồng API (API Contract) chuẩn để sẵn sàng tiếp nhận lệnh điều xe từ Engine AI/ML.
- Tối ưu hóa Database Sync bằng Batch Insert.

**Không thuộc phạm vi (Non-goals):**
- **Không** mở rộng vùng phủ sóng ngoài nội thành Hà Nội (127 Zones hiện tại là cố định).
- **Không** phát triển hệ thống Phân quyền (RBAC) phức tạp do chỉ có 1 người dùng toàn quyền (Admin).
- **Không** implement thuật toán Machine Learning thực tế trong pha này (chỉ thiết kế kiến trúc đón đầu).

## 3. Yêu cầu chức năng
- **US1 (Background Simulation):** Là hệ thống, tôi phải liên tục tính toán động lực học Cung-Cầu, cập nhật xe nhàn rỗi (Random walk) 24/7 trên Server mà không phụ thuộc vào việc Admin có mở trình duyệt hay không.
- **US2 (Realtime Dashboard):** Là Admin, tôi muốn xem bản đồ nhiệt H3 phản hồi theo thời gian thực ngay khi Server tính toán xong một chu kỳ (Tick) mới.
- **US3 (Zone Toggling):** Là Admin, tôi có thể Tắt/Bật một Zone trên bản đồ. Cấu hình này phải được lưu vào DB và ép Simulator trên Server dừng tính toán cho Zone đó ở chu kỳ tiếp theo.
- **US4 (AI Integration):** Là một Engine AI bên thứ ba, tôi có thể gọi API vào Backend Service để cấp phát lệnh điều xe (Dispatch Command) giữa các Zone.

## 4. Yêu cầu phi chức năng
- **Hiệu năng:** Vòng lặp tính toán (Tick) của Simulator < 50ms. Frontend render mượt bản đồ với 127 lục giác (Res 7) và hàng ngàn lục giác con (Res 9).
- **Sẵn sàng:** SLA 99% cho 1 Admin duy nhất. Backend tự động khởi động lại khi crash (ví dụ dùng PM2/Docker).
- **Bảo mật:** Backend dùng `SERVICE_ROLE_KEY` bypass RLS để ghi dữ liệu tốc độ cao.
- **Chi phí (Supabase limits):** Tối ưu hóa số lượng API Calls bằng cách gộp lô (Batch Insert/Update) mỗi chu kỳ.

## 5. Kiến trúc tổng thể
```mermaid
graph TD
    A[Admin Dashboard - React/Vite] <-->|1. Supabase Realtime| B[(Supabase PostgreSQL)]
    C[Simulator Service - Node.js] -->|2. Batch Insert/Update| B
    B -->|3. Fetch Active Zones| C
    D[AI ML Dispatch Engine] -.->|4. Webhook / REST API| C
```
- **Admin Dashboard:** Dumb Client. Chỉ có nhiệm vụ vẽ bản đồ, nghe event từ DB và cung cấp nút bấm tương tác.
- **Simulator Service:** Bộ não trung tâm (Node.js). Khởi tạo lưới H3, chạy vòng lặp thời gian, tính toán cung cầu và ghi log.
- **Supabase DB:** Đóng vai trò làm Message Broker & Single Source of Truth.
- **AI Dispatch Engine:** Hệ thống thuật toán độc lập sẽ tương tác với Simulator qua REST API.

## 6. Mô hình dữ liệu
- **Table `zones`**:
  - `id` (text, PK): Mã H3 Index (Res 7).
  - `name`, `name_en` (text): Tên khu vực.
  - `lat`, `lng` (numeric): Tọa độ tâm lục giác.
  - `is_active` (boolean): Trạng thái hiển thị (Mặc định: true).
  - `demand_index`, `active_fleet` (integer): Dữ liệu Realtime hiện tại.
  - `status` (text): deficit, balanced, surplus, watch.
- **Table `zone_metrics_history`**:
  - `id` (uuid, PK)
  - `zone_id` (text, FK references `zones(id)`)
  - `demand_index`, `active_fleet` (integer)
  - `virtual_time_str` (text), `virtual_minutes` (integer)
- **[GIẢ ĐỊNH MỚI] Table `dispatch_commands`**:
  - `id` (uuid, PK)
  - `source_zone_id`, `target_zone_id` (text, FK)
  - `assigned_fleet` (int)
  - `status` (text): pending, moving, completed.

## 7. Hợp đồng API (Tích hợp AI)
Backend Simulator sẽ expose một HTTP API nội bộ.
**`POST /api/v1/dispatch`**
- **Mục đích:** AI Server gọi vào để ra lệnh điều xe.
- **Header:** `Authorization: Bearer <ADMIN_SECRET>`
- **Request Body:**
  ```json
  {
    "source_zone_id": "876526ac8ffffff",
    "target_zone_id": "876526ad0ffffff",
    "fleet_count": 15,
    "eta_minutes": 8,
    "confidence": 0.95
  }
  ```
- **Response:** `201 Created` - Lệnh điều phối được ghi nhận và Simulator sẽ trừ số xe ở Zone gốc.

## 8. Luồng xử lý chính
### Luồng cập nhật bản đồ thời gian thực
```mermaid
sequenceDiagram
    participant Frontend
    participant Supabase
    participant Simulator(Node)
    
    Simulator(Node)->>Supabase: 1. SELECT active zones
    loop Mỗi 2 giây (1 Tick)
        Simulator(Node)->>Simulator(Node): Tính toán Random Walk & Cung-Cầu
        Simulator(Node)->>Supabase: 2. UPSERT trạng thái mới vào bảng `zones`
        Simulator(Node)->>Supabase: 3. BATCH INSERT vào `zone_metrics_history` (Mỗi 10 tick)
    end
    Supabase-->>Frontend: 4. Realtime Broadcast (Postgres Changes)
    Frontend-->>Frontend: 5. Re-render UI & H3 Grid
```

## 9. Xử lý lỗi & Trường hợp biên
- **Race Condition (Xung đột ghi):** Admin bấm Ẩn Zone (`is_active = false`) trên Frontend, gửi UPDATE xuống Supabase cùng một mili-giây với lúc Simulator gửi UPSERT cập nhật xe. 
  - *Giải pháp:* Simulator khi gọi lệnh update lên bảng `zones` sẽ **KHÔNG** đính kèm trường `is_active` nếu không có sự thay đổi từ Core, tránh ghi đè thiết lập của Admin. Simulator sẽ đăng ký nghe Realtime (hoặc Polling mỗi 5s) từ Supabase để biết Admin vừa tắt Zone nào.
- **Phình to dữ liệu (Data Bloat):** `zone_metrics_history` sẽ sinh ra hàng ngàn row mỗi ngày. 
  - *Giải pháp:* Kích hoạt tính năng `pg_cron` của Supabase (hoặc chạy Cronjob trên Server Node.js) tự động xoá dữ liệu cũ hơn 7 ngày: `DELETE FROM zone_metrics_history WHERE created_at < NOW() - INTERVAL '7 days'`.

## 10. Bảo mật
- Do chỉ có 1 Admin sử dụng, Frontend sẽ được bảo vệ bằng luồng xác thực đơn giản (Ví dụ: Hardcode một màn hình nhập Password, hoặc dùng HTTP Basic Authentication bảo vệ thư mục host tĩnh).
- Backend Simulator kết nối Supabase hoàn toàn bảo mật bằng biến môi trường `SUPABASE_SERVICE_ROLE_KEY`. Tuyệt đối không expose key này ra Frontend.

## 11. Observability
- **Logging:** Dùng `winston` hoặc `pino` trên Node.js ghi log xuống stdout, tập trung log các cảnh báo lỗi ghi Supabase.
- **Metric:** Log ra console tốc độ trung bình hoàn thành 1 Tick (Ex: `[Sim] Tick #1024 completed in 12ms`).
- **Alert:** (Tương lai) Gắn webhook bắn tin nhắn sang Telegram nếu Server Node.js bị sập hoặc mất kết nối DB quá 30 giây.

## 12. Chiến lược Test
- **Unit Test:** Dùng Jest để test thuật toán chuyển đổi H3 -> Tọa độ, thuật toán Random Walk có sinh ra số âm (số xe bị âm) không.
- **Integration Test:** Đảm bảo API `/api/v1/dispatch` ghi nhận đúng và trừ đi chính xác lượng xe của `source_zone_id`.
- **Định nghĩa "Xong" (DoD):** Backend Simulator chạy độc lập ít nhất 2 tiếng không memory leak, Frontend hiển thị màu sắc bản đồ thay đổi mượt mà không bị lỗi khựng (stuttering).

## 13. Kế hoạch triển khai
- **Pha 1: Tách nền.** Tạo folder `simulator-service`, di dời `dataSimulator.js` sang chạy Node.js thuần.
- **Pha 2: Làm sạch Frontend.** Xoá toàn bộ logic Simulator ở Frontend. Cấu hình Frontend chỉ kết nối `supabase.channel('zones').on('postgres_changes', ...)` để vẽ.
- **Pha 3: Dọn rác DB.** Setup Cronjob xoá history 7 ngày.
- **Pha 4: Mở API.** Code Express.js/Fastify bọc ngoài Simulator để chuẩn bị cho AI tích hợp.

## 14. Đánh đổi (Trade-offs)
- **Tùy chọn A (Đã chọn): Dùng Supabase PostgreSQL làm Message Broker (Realtime).**
  - *Lý do:* Tận dụng sức mạnh có sẵn, không phải dựng thêm server Websocket.
- **Tùy chọn B (Loại bỏ): Dùng Redis Pub/Sub kết hợp Socket.io.**
  - *Lý do loại bỏ:* Cấu trúc quá phức tạp và dư thừa so với quy mô 1 Admin. Tốn thêm chi phí duy trì cụm Redis mà tốc độ cải thiện không đáng kể.

## 15. Rủi ro
- **Giới hạn Rate Limit của Supabase:** Khi Simulator chạy 24/7 và Update liên tục (mỗi 2s 1 lần cho 127 bản ghi), phiên bản Free Tier của Supabase có thể bị nghẽn (Throttle). 
  - *Mitigation:* Thay đổi chu kỳ Update (Tick) xuống 5-10 giây thay vì 2 giây, hoặc chỉ cập nhật những Zone thực sự có thay đổi thay vì Upsert toàn bộ.
