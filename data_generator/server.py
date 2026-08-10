from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
from agent_engine import run_agent
import uvicorn
from dotenv import load_dotenv

load_dotenv("../.env") # load GEMINI_API_KEY

app = FastAPI(title="Xanh SM Agent API")

# Allow CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class AgentRequest(BaseModel):
    anomaly_context: Dict[str, Any]
    surrounding_zones: List[Dict[str, Any]]

@app.post("/agent/propose")
async def generate_proposal(req: AgentRequest):
    try:
        print(f"Received Anomaly Context: {req.anomaly_context['message']}")
        result = run_agent(req.anomaly_context, req.surrounding_zones)
        if result:
            return result
        else:
            raise HTTPException(status_code=500, detail="Agent failed to generate response")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    print("Starting Agent Server on port 8000...")
    uvicorn.run(app, host="0.0.0.0", port=8000)
