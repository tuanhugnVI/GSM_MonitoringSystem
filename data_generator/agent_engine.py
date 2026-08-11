import os
import json
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from typing import List, Dict, Any
from agent_tools import solve_routing_ortools

# Define the structured output using Pydantic for the Final Synthesis Step
class ProposalMetrics(BaseModel):
    irr_improvement: str = Field(description="Tỷ suất hoàn vốn kỳ vọng (e.g. '+3.6%')")
    eta_before: str = Field(description="ETA trước khi điều phối (e.g. '5.2p')")
    eta_after: str = Field(description="ETA sau khi điều phối (e.g. '3.8p')")
    cost_vnd: int = Field(description="Chi phí ước tính (VNĐ)")

class Proposal(BaseModel):
    id: str = Field(description="ID đề xuất (e.g. 'PROP-102')")
    type: str = Field(description="'rebalance' hoặc 'surge_pricing'")
    title: str = Field(description="Tiêu đề ngắn gọn")
    source_zone: str = Field(description="ID của zone xuất phát (nếu có)")
    target_zone: str = Field(description="ID của zone đích (nếu có)")
    quantity: float = Field(description="Số lượng xe (nếu rebalance) hoặc hệ số giá (nếu surge)")
    metrics: ProposalMetrics
    reasoning: List[str] = Field(description="3 gạch đầu dòng giải thích logic quyết định dựa trên tài chính và OR-Tools.")
    confidence_score: float = Field(description="Độ tin cậy của Agent (0.0 đến 1.0)")

class AgentResponse(BaseModel):
    proposals: List[Proposal]

def run_agent(anomaly_context, surrounding_zones):
    api_key = os.environ.get("GEMINI_API_KEY")
    
    # Find the epicenter zone from surrounding_zones to get lat/lng
    epicenter_zone = next((z for z in surrounding_zones if z["id"] == anomaly_context["hex_id"]), None)
    
    deficit_zone = {
        "id": anomaly_context["hex_id"],
        "name": anomaly_context.get("zone_name", epicenter_zone["name"] if epicenter_zone else "Unknown"),
        "lat": anomaly_context.get("lat", epicenter_zone["lat"] if epicenter_zone else 21.028511),
        "lng": anomaly_context.get("lng", epicenter_zone["lng"] if epicenter_zone else 105.804817),
        "deficit": max(0, anomaly_context["metrics"]["requests"] - anomaly_context["metrics"]["idle"])
    }
    
    surplus_zones = []
    for z in surrounding_zones:
        if z["idle"] > (z["requests"] / 2):
            surplus_zones.append({
                "id": z["id"],
                "name": z["name"],
                "lat": z["lat"],
                "lng": z["lng"],
                "surplus": int(z["idle"] - (z["requests"] / 2))
            })

    if not api_key:
        print("Missing GEMINI_API_KEY, using mock LLM response...")
        # Fallback math
        routing = solve_routing_ortools(surplus_zones, deficit_zone, 10)
        total_cost = sum(r["quantity"] * r["distance_km"] * 15000 for r in routing.get("routes", [])) if routing.get("status") == "success" else 0
        total_rev = routing.get("total_cars_moved", 10) * 80000
        irr = ((total_rev - total_cost) / total_cost * 100) if total_cost > 0 else 0
        return {
            "proposals": [
                {
                    "id": "PROP-999",
                    "type": "rebalance",
                    "title": f"Điều xe khẩn cấp đến {deficit_zone['name']}",
                    "source_zone": routing["routes"][0]["source_id"] if routing.get("status") == "success" else "unknown",
                    "target_zone": deficit_zone['id'],
                    "quantity": routing.get("total_cars_moved", 10),
                    "metrics": {
                        "irr_improvement": f"+{irr:.1f}%",
                        "eta_before": "8.5p",
                        "eta_after": "4.2p",
                        "cost_vnd": int(total_cost)
                    },
                    "reasoning": [
                        f"[Mock] Phát hiện {anomaly_context['type']} tại {deficit_zone['name']}.",
                        f"[Mock] Chi phí dự kiến {int(total_cost):,} VNĐ.",
                        f"[Mock] ROI ước tính {irr:+.1f}%."
                    ],
                    "confidence_score": 0.85
                }
            ]
        }
        
    client = genai.Client(api_key=api_key)
    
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
            total_cost_vnd += route["quantity"] * route["distance_km"] * 15000 # 15k VND per km empty run
            
        total_moved = routing_result["total_cars_moved"]
        total_revenue_vnd = total_moved * 80000 # Average 80k per fulfilled request
        
        profit = total_revenue_vnd - total_cost_vnd
        irr_percentage = (profit / total_cost_vnd * 100) if total_cost_vnd > 0 else 0
        
        return json.dumps({
            "routes": routing_result["routes"],
            "financials": {
                "total_cost_vnd": int(total_cost_vnd),
                "total_revenue_vnd": int(total_revenue_vnd),
                "expected_profit_vnd": int(profit),
                "roi_percentage": round(irr_percentage, 1)
            }
        })
        
    def calculate_surge_roi(surge_multiplier: float) -> str:
        """Calculates expected revenue, cost, and ROI if applying a Surge Pricing multiplier instead of rebalancing."""
        # Surge pricing kills demand but increases revenue per ride. No empty miles cost.
        current_requests = anomaly_context["metrics"]["requests"]
        current_idle = anomaly_context["metrics"]["idle"]
        
        # Simple elasticity model: demand drops by 20% for every 0.5x surge above 1.0
        elasticity_drop = ((surge_multiplier - 1.0) / 0.5) * 0.20
        retained_demand = max(0, int(current_requests * (1 - elasticity_drop)))
        
        fulfilled_rides = min(retained_demand, current_idle)
        revenue = fulfilled_rides * (80000 * surge_multiplier)
        cost = 0 # No dispatch cost
        roi = ((revenue - (fulfilled_rides * 80000)) / (fulfilled_rides * 80000) * 100) if fulfilled_rides > 0 else 0
        
        return json.dumps({
            "surge_applied": surge_multiplier,
            "retained_demand": retained_demand,
            "fulfilled_rides": fulfilled_rides,
            "financials": {
                "total_cost_vnd": cost,
                "total_revenue_vnd": int(revenue),
                "roi_percentage": round(roi, 1)
            }
        })

    # 2. ReAct Chat Session (Reasoning Phase)
    system_prompt = """Bạn là AI Dispatcher. Khi nhận Báo cáo Bất thường, hãy Lập Kế Hoạch (Plan) và sử dụng các Công cụ (Tools) để Nghiên cứu (Research).
Sau khi tính toán xong, nếu thấy ROI > 0 thì đề xuất Rebalance. Nếu Rebalance quá đắt hoặc bất khả thi, hãy thử tính toán Surge Pricing.
Khi đã chốt phương án, hãy kết thúc bằng cụm từ: "FINAL_PLAN_READY"
"""
    
    try:
        chat = client.chats.create(
            model="gemini-2.0-flash",
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                tools=[get_surplus_zones, calculate_routing_roi, calculate_surge_roi],
                temperature=0.2
            )
        )
        
        user_prompt = f"""
    [ANOMALY DETECTED]
    Tầng: {anomaly_context['layer']} - {anomaly_context['type']}
    Khu vực: {deficit_zone['name']} (Nhu cầu: {anomaly_context['metrics']['requests']}, Xe rảnh: {anomaly_context['metrics']['idle']})
    Thiếu hụt: {deficit_zone['deficit']} xe.
    """
    
        print("Agent is thinking (Multi-step Reasoning)...")
        max_steps = 4
        chat_history_summary = ""
        
        response = chat.send_message(user_prompt)
        for step in range(max_steps):
            print(f"Step {step+1}: LLM response text:", response.text)
            chat_history_summary += f"LLM: {response.text}\n"
            
            if response.text and "FINAL_PLAN_READY" in response.text:
                print("Agent reached a conclusion.")
                break
                
            if response.function_calls:
                function_responses = []
                for call in response.function_calls:
                    print(f"-> Agent called Tool: {call.name}({call.args})")
                    
                    result = ""
                    if call.name == "get_surplus_zones":
                        result = get_surplus_zones()
                    elif call.name == "calculate_routing_roi":
                        result = calculate_routing_roi(int(call.args.get("required_cars", 10)))
                    elif call.name == "calculate_surge_roi":
                        result = calculate_surge_roi(float(call.args.get("surge_multiplier", 1.5)))
                    else:
                        result = "Unknown function"
                        
                    print(f"<- Tool Result: {result}")
                    function_responses.append(
                        types.Part.from_function_response(
                            name=call.name,
                            response={"result": result}
                        )
                    )
                
                response = chat.send_message(function_responses)
            else:
                break

        # 3. Final Synthesis Phase (Structured Output)
        print("Agent is synthesizing Final Structured Proposal...")
        synthesis_prompt = f"""
        Dựa trên quá trình suy luận và tính toán sau:
        {chat_history_summary}
        
        Hãy tổng hợp lại thành 1 Đề xuất (Proposal) xuất sắc nhất, tuân thủ nghiêm ngặt định dạng JSON.
        """
        
        final_response = client.models.generate_content(
            model='gemini-2.0-flash',
            contents=synthesis_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=AgentResponse,
                temperature=0.1,
            ),
        )
        return json.loads(final_response.text)
        
    except Exception as e:
        print(f"Agent API Error (Quota/Auth/Internal): {e}")
        print("Falling back to mock LLM response to ensure system stability...")
        
        # Fallback math (duplicate for safety)
        routing = solve_routing_ortools(surplus_zones, deficit_zone, 10)
        total_cost = sum(r["quantity"] * r["distance_km"] * 15000 for r in routing.get("routes", [])) if routing.get("status") == "success" else 0
        total_rev = routing.get("total_cars_moved", 10) * 80000
        irr = ((total_rev - total_cost) / total_cost * 100) if total_cost > 0 else 0
        return {
            "proposals": [
                {
                    "id": "PROP-999",
                    "type": "rebalance",
                    "title": f"Điều xe khẩn cấp đến {deficit_zone['name']} (Fallback)",
                    "source_zone": routing["routes"][0]["source_id"] if routing.get("status") == "success" else "unknown",
                    "target_zone": deficit_zone['id'],
                    "quantity": routing.get("total_cars_moved", 10),
                    "metrics": {
                        "irr_improvement": f"+{irr:.1f}%",
                        "eta_before": "8.5p",
                        "eta_after": "4.2p",
                        "cost_vnd": int(total_cost)
                    },
                    "reasoning": [
                        f"[Fallback Mode] Phát hiện {anomaly_context['type']} tại {deficit_zone['name']}.",
                        f"Hệ thống API vượt quá hạn ngạch (Quota). Đang sử dụng phương án mặc định.",
                        f"ROI tính toán: {irr:+.1f}%. Hệ thống cần nâng cấp gói cước API."
                    ],
                    "confidence_score": 0.85
                }
            ]
        }
