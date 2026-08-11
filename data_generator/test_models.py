"""Kiểm tra model Groq nào còn gọi được và còn hạn mức token trong ngày.

Free tier của Groq giới hạn theo token/ngày và tính RIÊNG cho từng model, nên
khi Agent bắt đầu rơi vào Fallback Mode giữa buổi demo, chạy script này để tìm
model còn quota rồi đặt lại biến GROQ_MODEL trong .env.

    python test_models.py
"""
import os
from dotenv import load_dotenv
load_dotenv("../.env")

from groq import Groq

client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

models_to_try = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
]

# Một lượt Agent thật tốn khoảng 5-8 nghìn token. Phải xin đúng tầm đó thì phép
# thử mới có ý nghĩa: request tí hon vẫn lọt qua khi TPD sắp cạn, khiến script
# báo "còn quota" trong khi Agent thật lại hỏng.
NGAN_SACH_MOT_LUOT = 6000

for m in models_to_try:
    try:
        client.chat.completions.create(
            model=m,
            messages=[{"role": "user", "content": "ping"}],
            max_tokens=NGAN_SACH_MOT_LUOT,
        )
        print(f"CÒN QUOTA   {m}")
    except Exception as e:
        msg = str(e).replace("\n", " ")
        if "rate_limit" in msg or "429" in msg:
            # Trích phần hạn mức cho biết còn thiếu bao nhiêu.
            import re
            chi_tiet = re.search(r"Limit \d+, Used \d+", msg)
            print(f"HẾT QUOTA   {m}" + (f" ({chi_tiet.group()})" if chi_tiet else ""))
        else:
            print(f"LỖI         {m}: {msg[:120]}")
