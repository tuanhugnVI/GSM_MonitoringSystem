"""Gửi một sự cố giả lập tới Agent API và in đề xuất nhận về.

Yêu cầu server đang chạy: python server.py

Payload dưới đây mô phỏng ĐÚNG hình dạng dữ liệu mà frontend gửi lên: zone do
dataSimulator.js dựng ra mang field demandIndex/activeFleet (không phải
requests/idle), còn anomaly thì lấy metrics từ file anomalies_data.json.
Giữ đúng hình dạng này mới phát hiện được lỗi lệch schema giữa hai đầu.
"""
import json
import os

import requests
from dotenv import load_dotenv

load_dotenv("../.env")

url = "http://localhost:8000/agent/propose"


def get_access_token():
    """Đăng nhập Supabase lấy token, vì /agent/propose đòi xác thực.

    Đặt GSM_ADMIN_EMAIL và GSM_ADMIN_PASSWORD trong .env. Nếu đang chạy server
    với REQUIRE_AUTH=false thì không cần, script vẫn chạy bình thường.
    """
    supabase_url = (os.environ.get("VITE_SUPABASE_URL") or "").rstrip("/")
    anon_key = os.environ.get("VITE_SUPABASE_ANON_KEY") or ""
    email = os.environ.get("GSM_ADMIN_EMAIL")
    password = os.environ.get("GSM_ADMIN_PASSWORD")

    if not (supabase_url and anon_key and email and password):
        print("(Thiếu GSM_ADMIN_EMAIL/GSM_ADMIN_PASSWORD trong .env - gửi request không kèm token)")
        return ""

    resp = requests.post(
        f"{supabase_url}/auth/v1/token?grant_type=password",
        headers={"apikey": anon_key, "Content-Type": "application/json"},
        json={"email": email, "password": password},
        timeout=20,
    )
    if resp.status_code != 200:
        print(f"(Đăng nhập thất bại: {resp.status_code} {resp.text[:120]})")
        return ""
    return resp.json()["access_token"]

data = {
    "anomaly_context": {
        "hour": 7,
        "hex_id": "87415cb49ffffff",
        "zone_name": "Cầu Giấy",
        "layer": "L3",
        "type": "high_ttm",
        "severity": "high",
        "message": "[ML Detected] Thời gian chờ xe (TTM) quá cao",
        "metrics": {
            "requests": 50,
            "idle": 10,
            "supply_ratio": 0.39,
            "time_to_match_mins": 9.4,
            "cancel_rate": 0.4,
        },
    },
    "surrounding_zones": [
        {
            "id": "8741436b2ffffff",
            "name": "Tây Hồ",
            "nameEn": "Tay Ho",
            "lat": 21.06,
            "lng": 105.81,
            "is_active": True,
            "demandIndex": 10,
            "activeFleet": 30,
            "status": "surplus",
        },
        {
            "id": "8741436b4ffffff",
            "name": "Long Biên",
            "nameEn": "Long Bien",
            "lat": 21.05,
            "lng": 105.85,
            "is_active": True,
            "demandIndex": 20,
            "activeFleet": 28,
            "status": "surplus",
        },
        {
            "id": "87415cb49ffffff",
            "name": "Cầu Giấy",
            "nameEn": "Cau Giay",
            "lat": 21.03,
            "lng": 105.79,
            "is_active": True,
            "demandIndex": 50,
            "activeFleet": 10,
            "status": "deficit",
        },
    ],
}

print("Gửi yêu cầu tới Agent...")
token = get_access_token()
response = requests.post(
    url,
    json=data,
    headers={"Authorization": f"Bearer {token}"} if token else {},
    timeout=180,
)

if response.status_code == 200:
    result = response.json()
    print("Thành công! Kết quả từ Agent:")
    print(json.dumps(result, indent=2, ensure_ascii=False))

    proposal = result["proposals"][0]
    is_fallback = any("Fallback" in s for s in proposal["reasoning"])
    print()
    print("Chạy bằng Fallback (OR-Tools thuần)" if is_fallback
          else "Chạy bằng LLM thật (không phải Fallback)")
else:
    print(f"Thất bại. Mã lỗi: {response.status_code}")
    print(response.text)
