import requests
import json

url = "http://localhost:8000/agent/propose"

data = {
    "anomaly_context": {
        "hex_id": "cau-giay",
        "zone_name": "Cầu Giấy",
        "layer": "L2",
        "type": "Thiếu xe trầm trọng",
        "message": "Nhu cầu vượt quá 50% cung",
        "metrics": {
            "requests": 50,
            "idle": 10
        }
    },
    "surrounding_zones": [
        {
            "id": "tay-ho",
            "name": "Tây Hồ",
            "lat": 21.06,
            "lng": 105.81,
            "requests": 10,
            "idle": 30
        },
        {
            "id": "cau-giay",
            "name": "Cầu Giấy",
            "lat": 21.03,
            "lng": 105.79,
            "requests": 50,
            "idle": 10
        }
    ]
}

print("Gửi yêu cầu tới Agent...")
response = requests.post(url, json=data)

if response.status_code == 200:
    print("Thành công! Kết quả từ Agent:")
    print(json.dumps(response.json(), indent=2, ensure_ascii=False))
else:
    print(f"Thất bại. Mã lỗi: {response.status_code}")
    print(response.text)
