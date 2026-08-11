# Backend AI Agent (FastAPI + OR-Tools + Groq)
#
# Build:  docker build -t gsm-agent ./data_generator
# Run:    docker run -p 8000:8000 -e GROQ_API_KEY=... gsm-agent
#
# Trong container KHÔNG có file .env; biến môi trường do nền tảng hosting hoặc
# cờ -e cung cấp. server.py gọi load_dotenv trên file không tồn tại thì bỏ qua,
# nên không cần xử lý gì thêm.
FROM python:3.13-slim

WORKDIR /app

# Cài dependency trước, tách khỏi source để tận dụng cache Docker: sửa code
# không phải cài lại toàn bộ thư viện.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Nền tảng hosting tiêm cổng qua biến PORT, server.py tự đọc biến này.
ENV PORT=8000
EXPOSE 8000

CMD ["python", "server.py"]
