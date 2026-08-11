import os
import json
from groq import Groq
from pydantic import BaseModel, Field
from typing import List
from agent_tools import solve_routing_ortools

# Model chạy cả pha Reasoning (ReAct) lẫn pha Synthesis.
# Đổi bằng biến GROQ_MODEL trong .env, không cần sửa code.
GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")

# Đơn giá mặc định. Điều phối viên chỉnh ở màn hình Chính sách và giá trị đó
# được gửi kèm mỗi request, nên hai hằng số này chỉ là mức dự phòng.
DEFAULT_COST_PER_KM_VND = 15000       # chi phí xe chạy rỗng
DEFAULT_REVENUE_PER_RIDE_VND = 80000  # doanh thu trung bình mỗi cuốc hoàn thành


# Define the structured output using Pydantic for the Final Synthesis Step
class ProposalMetrics(BaseModel):
    # KHÔNG đặt số cụ thể làm ví dụ trong description: model yếu (llama-3.3-70b)
    # có xu hướng chép thẳng số mẫu vào kết quả thay vì lấy số thật từ tool.
    irr_improvement: str = Field(description="Tỷ suất hoàn vốn kỳ vọng, định dạng dấu cộng/trừ kèm phần trăm một chữ số thập phân.")
    eta_before: str = Field(description="ETA trước khi điều phối, định dạng số phút kèm hậu tố 'p'.")
    eta_after: str = Field(description="ETA sau khi điều phối, định dạng số phút kèm hậu tố 'p'.")
    cost_vnd: int = Field(description="Chi phí ước tính (VNĐ), lấy đúng từ kết quả tool.")

class Proposal(BaseModel):
    id: str = Field(description="ID đề xuất, định dạng PROP- kèm 3 chữ số.")
    type: str = Field(description="'rebalance' hoặc 'surge_pricing'")
    title: str = Field(description="Tiêu đề ngắn gọn")
    # UI in thẳng 2 trường này ra màn hình nên phải là tên tiếng Việt có dấu,
    # không phải mã hex H3.
    source_zone: str = Field(description="Tên khu vực xuất phát, ví dụ 'Tây Hồ'. Tuyệt đối không dùng mã hex H3.")
    target_zone: str = Field(description="Tên khu vực đích, ví dụ 'Cầu Giấy'. Tuyệt đối không dùng mã hex H3.")
    quantity: float = Field(description="Số lượng xe (nếu rebalance) hoặc hệ số giá (nếu surge)")
    metrics: ProposalMetrics
    reasoning: List[str] = Field(description="3 gạch đầu dòng giải thích logic quyết định dựa trên tài chính và OR-Tools.")
    confidence_score: float = Field(description="Độ tin cậy của Agent (0.0 đến 1.0)")

class AgentResponse(BaseModel):
    proposals: List[Proposal]


# Khai báo tool theo chuẩn OpenAI mà Groq dùng.
TOOL_SCHEMAS = [
    {
        "type": "function",
        "function": {
            "name": "get_surplus_zones",
            "description": "Liệt kê các khu vực lân cận đang dư xe rảnh có thể điều động.",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "calculate_routing_roi",
            "description": (
                "Tính phương án điều xe tối ưu bằng Google OR-Tools (Min-Cost Flow). "
                "Trả về các tuyến đường, tổng chi phí, doanh thu và ROI."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "required_cars": {
                        "type": "integer",
                        "description": "Số xe cần điều động tới khu vực thiếu hụt.",
                    }
                },
                "required": ["required_cars"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "calculate_surge_roi",
            "description": (
                "Tính doanh thu, chi phí và ROI nếu áp dụng Surge Pricing "
                "thay vì điều chuyển xe."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "surge_multiplier": {
                        "type": "number",
                        "description": "Hệ số nhân giá, ví dụ 1.5.",
                    }
                },
                "required": ["surge_multiplier"],
            },
        },
    },
]


def _build_fallback_proposal(anomaly_context, deficit_zone, surplus_zones, note,
                             cost_per_km, revenue_per_ride):
    """Dựng đề xuất bằng OR-Tools thuần khi không gọi được LLM.

    Nhờ hàm này mà hệ thống không bao giờ sập: mất LLM thì vẫn còn phần
    toán tối ưu. Gom về một chỗ để hai nhánh fallback không trôi lệch nhau.
    """
    routing = solve_routing_ortools(surplus_zones, deficit_zone, 10)
    has_routes = routing.get("status") == "success" and len(routing.get("routes", [])) > 0

    total_cost = (
        sum(r["quantity"] * r["distance_km"] * cost_per_km for r in routing["routes"])
        if has_routes
        else 0
    )
    total_rev = routing.get("total_cars_moved", 10) * revenue_per_ride
    irr = ((total_rev - total_cost) / total_cost * 100) if total_cost > 0 else 0

    return {
        "proposals": [
            {
                "id": "PROP-999",
                "type": "rebalance",
                "title": f"Điều xe khẩn cấp đến {deficit_zone['name']} (Fallback)",
                "source_zone": routing["routes"][0]["source_name"] if has_routes else "Không tìm được vùng dư",
                "target_zone": deficit_zone["name"],
                "quantity": routing.get("total_cars_moved", 10),
                "metrics": {
                    "irr_improvement": f"+{irr:.1f}%",
                    "eta_before": "8.5p",
                    "eta_after": "4.2p",
                    "cost_vnd": int(total_cost),
                },
                "reasoning": [
                    f"[Fallback Mode] Phát hiện {anomaly_context.get('type', 'bất thường')} tại {deficit_zone['name']}.",
                    note,
                    f"Phương án dưới đây do OR-Tools tính, ROI ước tính {irr:+.1f}%.",
                ],
                "confidence_score": 0.85,
            }
        ]
    }


def run_agent(anomaly_context, surrounding_zones, policy=None):
    api_key = os.environ.get("GROQ_API_KEY")

    # Đơn giá lấy từ Chính sách vận hành do điều phối viên đặt; thiếu thì dùng
    # mặc định. Nhờ vậy con số ROI phản ánh đúng bài toán kinh tế hiện hành
    # thay vì một hằng số chôn trong code.
    policy = policy or {}
    cost_per_km = policy.get("cost_per_km_vnd") or DEFAULT_COST_PER_KM_VND
    revenue_per_ride = policy.get("revenue_per_ride_vnd") or DEFAULT_REVENUE_PER_RIDE_VND

    # Find the epicenter zone from surrounding_zones to get lat/lng
    epicenter_zone = next((z for z in surrounding_zones if z["id"] == anomaly_context["hex_id"]), None)

    metrics = anomaly_context.get("metrics", {})
    deficit_zone = {
        "id": anomaly_context["hex_id"],
        "name": anomaly_context.get("zone_name", epicenter_zone["name"] if epicenter_zone else "Unknown"),
        "lat": anomaly_context.get("lat", epicenter_zone["lat"] if epicenter_zone else 21.028511),
        "lng": anomaly_context.get("lng", epicenter_zone["lng"] if epicenter_zone else 105.804817),
        "deficit": max(0, metrics.get("requests", 0) - metrics.get("idle", 0)),
    }

    surplus_zones = []
    for z in surrounding_zones:
        # Zone sự cố không thể tự điều xe cho chính nó; để lọt vào đây sẽ làm
        # solve_routing_ortools ghi đè node của nó và hỏng bài toán luồng.
        if z["id"] == deficit_zone["id"]:
            continue
        # Frontend (dataSimulator) gửi zone dưới dạng demandIndex/activeFleet,
        # còn các script test gửi requests/idle. Chấp nhận cả hai.
        idle = z.get("idle", z.get("activeFleet", 0))
        requests_count = z.get("requests", z.get("demandIndex", 0))
        if idle > (requests_count / 2):
            surplus_zones.append({
                "id": z["id"],
                "name": z["name"],
                "lat": z["lat"],
                "lng": z["lng"],
                "surplus": int(idle - (requests_count / 2)),
            })

    if not api_key:
        print("Missing GROQ_API_KEY, using OR-Tools fallback...")
        return _build_fallback_proposal(
            anomaly_context, deficit_zone, surplus_zones,
            "Chưa cấu hình GROQ_API_KEY nên bỏ qua bước suy luận LLM.",
            cost_per_km, revenue_per_ride,
        )

    client = Groq(api_key=api_key)

    # Giữ lại kết quả OR-Tools của lần tính cuối để ghi đè số liệu tài chính
    # sau khi LLM tổng hợp. Spec §3.3: không để LLM tự bịa con số.
    last_routing = {}
    last_surge = {}

    # 1. Define Tools
    def get_surplus_zones() -> str:
        """Returns a string listing the nearby zones that have idle cars available for rebalancing."""
        if not surplus_zones:
            return "No surplus zones found nearby."
        lines = [f"- {z['name']} (ID: {z['id']}): {z['surplus']} surplus cars" for z in surplus_zones]
        return "\n".join(lines)

    def calculate_routing_roi(required_cars: int) -> str:
        """Calculates routing using Google OR-Tools. Returns the optimal routes, total cost, revenue, and ROI (IRR)."""
        routing_result = solve_routing_ortools(surplus_zones, deficit_zone, required_cars)
        if routing_result["status"] != "success":
            return "OR-Tools failed to find a valid routing plan (possibly not enough surplus)."

        total_cost_vnd = 0
        for route in routing_result["routes"]:
            total_cost_vnd += route["quantity"] * route["distance_km"] * cost_per_km

        total_moved = routing_result["total_cars_moved"]
        total_revenue_vnd = total_moved * revenue_per_ride

        profit = total_revenue_vnd - total_cost_vnd
        irr_percentage = (profit / total_cost_vnd * 100) if total_cost_vnd > 0 else 0

        last_routing.update({
            "cost_vnd": int(total_cost_vnd),
            "roi_percentage": round(irr_percentage, 1),
            "cars_moved": total_moved,
            # Min-Cost Flow có thể gom xe từ nhiều vùng dư cùng lúc; ghi đủ tên
            # để con số tổng trên UI không bị quy sai về một khu vực.
            "source_name": " + ".join(r["source_name"] for r in routing_result["routes"]),
            # Thời điểm chiếc xe cứu viện ĐẦU TIÊN có mặt. Lấy max sẽ thành thời
            # gian chờ chiếc cuối cùng, khiến ETA "sau" tệ hơn ETA "trước".
            "eta_mins": min(r["eta_mins"] for r in routing_result["routes"]),
        })

        return json.dumps({
            "routes": routing_result["routes"],
            "financials": {
                "total_cost_vnd": int(total_cost_vnd),
                "total_revenue_vnd": int(total_revenue_vnd),
                "expected_profit_vnd": int(profit),
                "roi_percentage": round(irr_percentage, 1),
            },
        }, ensure_ascii=False)

    def calculate_surge_roi(surge_multiplier: float) -> str:
        """Calculates expected revenue, cost, and ROI if applying a Surge Pricing multiplier instead of rebalancing."""
        # Surge pricing kills demand but increases revenue per ride. No empty miles cost.
        current_requests = metrics.get("requests", 0)
        current_idle = metrics.get("idle", 0)

        # Simple elasticity model: demand drops by 20% for every 0.5x surge above 1.0
        elasticity_drop = ((surge_multiplier - 1.0) / 0.5) * 0.20
        retained_demand = max(0, int(current_requests * (1 - elasticity_drop)))

        fulfilled_rides = min(retained_demand, current_idle)
        revenue = fulfilled_rides * (revenue_per_ride * surge_multiplier)
        base_revenue = fulfilled_rides * revenue_per_ride
        roi = ((revenue - base_revenue) / base_revenue * 100) if fulfilled_rides > 0 else 0

        last_surge.update({
            "multiplier": surge_multiplier,
            "roi_percentage": round(roi, 1),
        })

        return json.dumps({
            "surge_applied": surge_multiplier,
            "retained_demand": retained_demand,
            "fulfilled_rides": fulfilled_rides,
            "financials": {
                "total_cost_vnd": 0,
                "total_revenue_vnd": int(revenue),
                "roi_percentage": round(roi, 1),
            },
        }, ensure_ascii=False)

    def dispatch_tool(name, args):
        if name == "get_surplus_zones":
            return get_surplus_zones()
        if name == "calculate_routing_roi":
            return calculate_routing_roi(int(args.get("required_cars", 10)))
        if name == "calculate_surge_roi":
            return calculate_surge_roi(float(args.get("surge_multiplier", 1.5)))
        return "Unknown function"

    # 2. ReAct Chat Session (Reasoning Phase)
    system_prompt = """Bạn là AI Dispatcher. Khi nhận Báo cáo Bất thường, hãy Lập Kế Hoạch (Plan) và sử dụng các Công cụ (Tools) để Nghiên cứu (Research).
Sau khi tính toán xong, nếu thấy ROI > 0 thì đề xuất Rebalance. Nếu Rebalance quá đắt hoặc bất khả thi, hãy thử tính toán Surge Pricing.
Khi đã chốt phương án, hãy kết thúc bằng cụm từ: "FINAL_PLAN_READY"
"""

    gio = anomaly_context.get("hour")
    mo_ta_gio = f"{gio}:00" if gio is not None else "không rõ"

    user_prompt = f"""
[ANOMALY DETECTED]
Thời điểm: {mo_ta_gio} (giờ Hà Nội)
Tầng: {anomaly_context.get('layer', 'N/A')} - {anomaly_context.get('type', 'N/A')}
Khu vực: {deficit_zone['name']} (Nhu cầu: {metrics.get('requests', 0)}, Xe rảnh: {metrics.get('idle', 0)})
Thiếu hụt: {deficit_zone['deficit']} xe.

Hãy suy nghĩ như một điều phối viên am hiểu Hà Nội: khung giờ này và đặc điểm
khu vực này thường kéo theo nhu cầu gì (giờ tan tầm, khu văn phòng, trường học,
trung tâm thương mại, bến xe, phố ăn đêm...).
"""

    try:
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]

        print("Agent is thinking (Multi-step Reasoning)...")
        max_steps = 4
        chat_history_summary = ""

        for step in range(max_steps):
            response = client.chat.completions.create(
                model=GROQ_MODEL,
                messages=messages,
                tools=TOOL_SCHEMAS,
                tool_choice="auto",
                temperature=0.2,
            )
            msg = response.choices[0].message
            print(f"Step {step+1}: LLM response text:", msg.content)
            if msg.content:
                chat_history_summary += f"LLM: {msg.content}\n"

            assistant_turn = {"role": "assistant", "content": msg.content or ""}
            if msg.tool_calls:
                assistant_turn["tool_calls"] = [
                    {
                        "id": tc.id,
                        "type": "function",
                        "function": {"name": tc.function.name, "arguments": tc.function.arguments},
                    }
                    for tc in msg.tool_calls
                ]
            messages.append(assistant_turn)

            if msg.content and "FINAL_PLAN_READY" in msg.content:
                print("Agent reached a conclusion.")
                break

            if not msg.tool_calls:
                break

            for tc in msg.tool_calls:
                args = json.loads(tc.function.arguments or "{}")
                print(f"-> Agent called Tool: {tc.function.name}({args})")
                result = dispatch_tool(tc.function.name, args)
                print(f"<- Tool Result: {result}")
                chat_history_summary += f"TOOL {tc.function.name} -> {result}\n"
                messages.append({
                    "role": "tool",
                    "tool_call_id": tc.id,
                    "name": tc.function.name,
                    "content": result,
                })

        # 3. Final Synthesis Phase (Structured Output)
        print("Agent is synthesizing Final Structured Proposal...")
        # Mẫu JSON viết tay thay cho AgentResponse.model_json_schema(): ngắn hơn
        # ~500 token mỗi lượt (quan trọng vì Groq free tier tính theo token/ngày)
        # và model yếu bám mẫu cụ thể tốt hơn bám JSON Schema.
        schema_hint = """{
  "proposals": [{
    "id": "<chuỗi dạng PROP- kèm 3 chữ số>",
    "type": "<rebalance hoặc surge_pricing>",
    "title": "<tiêu đề ngắn, tiếng Việt>",
    "source_zone": "<tên khu vực xuất phát, không dùng mã hex>",
    "target_zone": "<tên khu vực đích, không dùng mã hex>",
    "quantity": <số xe nếu rebalance, hệ số giá nếu surge_pricing>,
    "metrics": {
      "irr_improvement": "<ví dụ dạng dấu cộng kèm phần trăm>",
      "eta_before": "<số phút kèm chữ p>",
      "eta_after": "<số phút kèm chữ p>",
      "cost_vnd": <số nguyên VNĐ>
    },
    "reasoning": ["<câu kể bối cảnh>", "<câu kể hệ quả>", "<câu kể phương án>"],
    "confidence_score": <số thực từ 0.0 đến 1.0>
  }]
}"""
        synthesis_prompt = f"""
Dựa trên quá trình suy luận và tính toán sau:
{chat_history_summary}

Hãy tổng hợp lại thành ĐÚNG MỘT Đề xuất (Proposal) xuất sắc nhất.
Mảng "proposals" phải chứa đúng 1 phần tử, không được nhiều hơn.

Chỉ trả về JSON hợp lệ, không kèm giải thích, theo đúng khuôn sau
(thay phần trong dấu ngoặc nhọn bằng giá trị thật, giữ nguyên tên khoá):
{schema_hint}

QUY TẮC BẮT BUỘC:
- Mọi con số phải lấy ĐÚNG từ kết quả TOOL ở trên. Tuyệt đối không tự bịa,
  không làm tròn khác đi, không dùng số minh hoạ trong phần mô tả schema.
- Toàn bộ nội dung chữ (title, reasoning) viết bằng tiếng Việt có dấu.

- reasoning gồm ĐÚNG 3 CÂU KỂ, viết như một điều phối viên kỳ cựu đang giải
  thích tình hình cho đồng nghiệp qua bộ đàm. Người đọc phải hình dung được
  chuyện gì đang xảy ra ngoài đường, KHÔNG phải đọc một bảng chỉ số.
    Câu 1 - BỐI CẢNH: {mo_ta_gio} ở {deficit_zone['name']} đang diễn ra chuyện
      gì và vì sao. Suy luận từ khung giờ và đặc điểm khu vực: giờ tan tầm,
      khu văn phòng, trường học, trung tâm thương mại, bến xe, phố ăn đêm...
    Câu 2 - HỆ QUẢ nếu không can thiệp: khách chờ lâu rồi bỏ sang hãng khác,
      tài xế mất cuốc, uy tín khu vực đi xuống.
    Câu 3 - PHƯƠNG ÁN: lấy xe từ đâu, vì sao chọn nguồn đó, đánh đổi là gì.

  Viết tự nhiên như lời nói. MỖI CÂU TỐI ĐA MỘT CON SỐ, và chỉ dùng khi con số
  đó thực sự làm câu chuyện rõ hơn. Cấm liệt kê chỉ số kiểu "ROI 35.7%, chi phí
  1.473.750 VNĐ, quãng đường 3.93 km" - các số đó đã hiện ở ô riêng trên giao
  diện rồi, nhắc lại là thừa.

  Ví dụ giọng văn mong muốn:
    "Cuối giờ chiều quanh Keangnam, dân văn phòng đổ ra cùng lúc nên nhu cầu
     gọi xe vọt lên gấp đôi lượng xe đang trống."
"""

        final_response = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": "Bạn là bộ tổng hợp JSON. Chỉ xuất ra JSON hợp lệ."},
                {"role": "user", "content": synthesis_prompt},
            ],
            response_format={"type": "json_object"},
            temperature=0.1,
        )
        raw = final_response.choices[0].message.content
        # Validate qua Pydantic để lỗi schema lộ ra ngay tại đây và rơi vào
        # fallback, thay vì đẩy JSON méo sang frontend.
        result = AgentResponse.model_validate_json(raw).model_dump()

        # LLM thỉnh thoảng trả nhiều hơn 1 đề xuất dù prompt đã yêu cầu đúng 1;
        # UI mỗi sự cố chỉ hiển thị 1 thẻ nên cắt phần thừa cho chắc chắn.
        result["proposals"] = result["proposals"][:1]

        # Ghi đè số liệu tài chính bằng kết quả tool. Model yếu hay chép nhầm
        # số, mà đây là con số đưa lên màn hình cho người duyệt lệnh.
        if result["proposals"]:
            p = result["proposals"][0]
            # eta_before là thời gian chờ thực đo lúc phát hiện bất thường,
            # đúng cho mọi loại phương án.
            ttm = metrics.get("time_to_match_mins")
            if ttm:
                p["metrics"]["eta_before"] = f"{ttm:.1f}p"
            if p["type"] == "surge_pricing" and last_surge:
                # Surge không điều xe: không có chi phí xe chạy rỗng, và
                # quantity mang nghĩa hệ số giá chứ không phải số xe.
                p["metrics"]["cost_vnd"] = 0
                p["metrics"]["irr_improvement"] = f"{last_surge['roi_percentage']:+.1f}%"
                p["quantity"] = last_surge["multiplier"]
                p["source_zone"] = deficit_zone["name"]
                p["target_zone"] = deficit_zone["name"]
            elif last_routing:
                p["metrics"]["cost_vnd"] = last_routing["cost_vnd"]
                p["metrics"]["irr_improvement"] = f"{last_routing['roi_percentage']:+.1f}%"
                # eta_after: thời điểm xe cứu viện đầu tiên có mặt, do OR-Tools tính.
                p["metrics"]["eta_after"] = f"{last_routing['eta_mins']:.1f}p"
                p["quantity"] = last_routing["cars_moved"]
                p["source_zone"] = last_routing["source_name"]
                p["target_zone"] = deficit_zone["name"]

        return result

    except Exception as e:
        print(f"Agent API Error (Quota/Auth/Internal): {e}")
        print("Falling back to OR-Tools proposal to ensure system stability...")
        return _build_fallback_proposal(
            anomaly_context, deficit_zone, surplus_zones,
            f"Không gọi được Groq API ({type(e).__name__}). Đang dùng phương án dự phòng.",
            cost_per_km, revenue_per_ride,
        )
