import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
import uvicorn
from dotenv import load_dotenv

load_dotenv("../.env")  # load GROQ_API_KEY

from agent_engine import run_agent  # noqa: E402  (cần .env đã nạp trước khi import)

app = FastAPI(title="Xanh SM Agent API")

# Domain được phép gọi API, phân tách bằng dấu phẩy.
# Mặc định "*" cho tiện chạy local; khi deploy public PHẢI đặt ALLOWED_ORIGINS
# về đúng domain frontend, nếu không người khác trỏ web của họ vào API này và
# đốt hết quota Groq của mình.
allowed_origins = [
    o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "*").split(",") if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AgentRequest(BaseModel):
    anomaly_context: Dict[str, Any]
    surrounding_zones: List[Dict[str, Any]]


@app.get("/health")
async def health():
    """Health check cho các nền tảng hosting (Render/Railway/Fly) thăm dò."""
    return {"status": "ok"}


@app.post("/agent/propose")
async def generate_proposal(req: AgentRequest):
    try:
        print(f"Received Anomaly Context: {req.anomaly_context.get('message', 'N/A')}")
        result = run_agent(req.anomaly_context, req.surrounding_zones)
        if result:
            return result
        else:
            raise HTTPException(status_code=500, detail="Agent failed to generate response")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    # Nền tảng hosting tiêm cổng qua biến PORT; không nghe đúng cổng đó thì
    # container bị coi là chết. Local không có biến này nên mặc định 8000.
    port = int(os.environ.get("PORT", 8000))
    print(f"Starting Agent Server on port {port}...")
    uvicorn.run(app, host="0.0.0.0", port=port)
