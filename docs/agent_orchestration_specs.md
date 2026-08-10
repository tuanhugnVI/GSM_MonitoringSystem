# Tài liệu Đặc tả Kỹ thuật: Động cơ AI Agent (Agentic Orchestration)

Tài liệu này mô tả chi tiết kiến trúc, logic và các quyết định kỹ thuật đằng sau hệ thống **AI Agent Điều hành (Dispatcher Agent)**. Hệ thống giải quyết bài toán kinh điển trong vận tải: Làm sao để tự động hoá việc ra quyết định điều xe/trợ giá một cách tối ưu, có số liệu chứng minh, nhưng vẫn giữ được ngôn ngữ tự nhiên để con người (Admin) dễ dàng phê duyệt.

---

## 1. Kiến trúc Hệ thống (ReAct + Tool Use)
Generative AI (LLM) vượt trội trong việc phân tích ngữ cảnh và tổng hợp ngôn ngữ, nhưng lại bộc lộ điểm yếu "chí mạng" (Hallucination) khi phải giải quyết các bài toán Toán học không gian (Routing) và Tối ưu hoá tổ hợp.
Do đó, chúng ta sử dụng kiến trúc **ReAct (Reasoning and Acting)** kết hợp với mô hình **Tool Use**.

- **Não trái (Logic Toán học):** Google OR-Tools. Đảm nhiệm việc tính toán định lượng chính xác 100%.
- **Não phải (Suy luận Ngôn ngữ):** Gemini 2.5 Flash. Đảm nhiệm việc đọc hiểu ngữ cảnh (Anomaly), tổng hợp số liệu từ Não trái, và soạn thảo "Biên bản Đề xuất" (Proposal) thuyết phục Admin.

---

## 2. Luồng xử lý End-to-End (Event-Driven)
1. **Trigger:** `dataSimulator.js` ở Frontend phát hiện Anomaly (dựa trên mốc thời gian) $\rightarrow$ Kích hoạt trạng thái Auto-Pause.
2. **Context Packaging:** React thu thập thông tin của *Vùng lỗi (Epicenter)* và danh sách các *Vùng lân cận*, đóng gói thành payload JSON và bắn API POST tới Server Agent.
3. **Tool Execution:** `server.py` tiếp nhận request. Thay vì gọi thẳng LLM, nó chạy hàm `solve_routing_ortools()` trước để tìm phương án điều xe tối ưu.
4. **LLM Synthesis:** Kết quả của OR-Tools và Bối cảnh Anomaly được nhồi vào Prompt. `google-genai` SDK gọi lên API của Gemini.
5. **Structured Output:** Gemini trả về một Object tuân thủ chặt chẽ Pydantic Schema.
6. **UI Rendering:** Frontend nhận response, tự động chuyển luồng sang `ProposalsView.jsx` và hiển thị thẻ (Card) chờ duyệt.

---

## 3. Đặc tả Toán học: Tool OR-Tools (Min-Cost Flow)
Bài toán "Lấy xe rảnh từ các vùng xung quanh đắp vào vùng thiếu" được mô hình hoá thành bài toán Dòng chảy chi phí cực tiểu (**Min-Cost Flow**).

- **Nodes (Đỉnh):**
  - Tập $S$: Các vùng đang dư xe (Surplus Zones). Nguồn cung = $Idle - (Requests/2)$.
  - Đỉnh $D$: Vùng đang thiếu xe (Deficit Zone / Epicenter). Nhu cầu = $Required\_Cars$.
  - Đỉnh $Dummy$: Để hấp thụ số xe dư thừa không dùng đến (để cân bằng phương trình cung cầu của thuật toán).
- **Edges (Cạnh):**
  - Từ $S \rightarrow D$: Chi phí (Cost) bằng khoảng cách vật lý (Mét) tính bằng công thức **Haversine**. Sức chứa (Capacity) bằng số lượng xe rảnh của vùng $S$ đó.
  - Từ $S \rightarrow Dummy$: Chi phí = $0$.

**Thuật toán giải quyết:** Sử dụng `ortools.graph.python.min_cost_flow`.
**Kết quả:** Trả về chính xác "Bắt bao nhiêu xe, đi từ Node S nào sang Node D, mất bao nhiêu km". Đảm bảo tổng quãng đường di chuyển của tất cả các xe là nhỏ nhất (Tối ưu chi phí xăng/pin và ETA).

---

## 4. Kỹ thuật LLM (Structured Outputs)
Để đảm bảo UI render không bị lỗi (JSON Parsing Error), hệ thống áp dụng kỹ thuật **Structured Outputs** thông qua tham số `response_schema` của Gemini SDK và thư viện `pydantic`.

### Pydantic Schema
```python
class ProposalMetrics(BaseModel):
    irr_improvement: str # Tỷ suất hoàn vốn kỳ vọng
    eta_before: str      # ETA trước khi điều phối
    eta_after: str       # ETA sau khi điều phối
    cost_vnd: int        # Ước tính chi phí trợ giá/điều chuyển

class Proposal(BaseModel):
    id: str
    type: str            # 'rebalance' | 'surge_pricing'
    title: str
    source_zone: str
    target_zone: str
    quantity: float      # Số xe điều chuyển / Hệ số nhân giá
    metrics: ProposalMetrics
    reasoning: List[str] # 3 bullet points thuyết phục
    confidence_score: float
```

### Prompting Strategy (System Instruction)
Prompt được thiết kế để ép LLM đóng vai một Dispatcher chuyên nghiệp:
> "Nhiệm vụ của bạn là nhận Báo cáo Bất thường (Anomaly) và Kết quả tính toán từ OR-Tools, sau đó tổng hợp thành một Đề xuất (Proposal) chính thức. Viết 'reasoning' (lý do) thật chuyên nghiệp, dùng số liệu từ OR-Tools (như ETA, khoảng cách, số xe) để thuyết phục Admin..."

Bằng cách này, LLM đóng vai trò như một **"Lớp phiên dịch bọc ngoài thuật toán Toán học"**, biến những con số khô khan của OR-Tools thành một Đề xuất kinh doanh (Business Proposal) dễ đọc, dễ duyệt cho con người.
