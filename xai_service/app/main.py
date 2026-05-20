from fastapi import FastAPI, HTTPException
from .schemas import XAIRequest, XAIResponse, TradeSummaryRequest, TradeSummaryResponse
from .engine import generate_xai_analysis, generate_trade_summary
import uvicorn
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="XAI Trading Recommendation Service",
    description="Explainable AI service for trading signals.",
    version="1.0.0"
)

@app.get("/")
def read_root():
    return {"message": "XAI Service is Running", "docs": "/docs"}

@app.post("/analyze", response_model=XAIResponse)
async def analyze_xai(request: XAIRequest):
    try:
        result = generate_xai_analysis(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/summarize_trade", response_model=TradeSummaryResponse)
async def summarize_trade(request: TradeSummaryRequest):
    try:
        result = generate_trade_summary(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8001))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=True)
