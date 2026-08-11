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

for m in models_to_try:
    try:
        client.chat.completions.create(
            model=m,
            messages=[{"role": "user", "content": "ping"}],
            max_tokens=5,
        )
        print(f"CÒN QUOTA   {m}")
    except Exception as e:
        msg = str(e).replace("\n", " ")
        label = "HẾT QUOTA  " if "rate_limit" in msg or "429" in msg else "LỖI        "
        print(f"{label} {m}: {msg[:120]}")
