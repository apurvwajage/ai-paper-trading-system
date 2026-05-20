from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = FastAPI(
    title="Financial Sentiment Analysis Service",
    description="Microservice for analyzing market sentiment using FinBERT.",
    version="1.0.0"
)

from schemas import SentimentRequest, SentimentResponse

@app.on_event("startup")
async def startup_event():
    import model
    print("Preloading FinBERT model on startup...")
    model.load_model()
    print("FinBERT model loaded successfully.")

@app.get("/")
def read_root():
    return {"message": "Sentiment Analysis Service is Running", "docs": "/docs"}

@app.post("/analyze", response_model=SentimentResponse)
async def analyze_sentiment(request: SentimentRequest):
    # Placeholder for actual model inference
    # We will implement this in model.py
    try:
        import model
        result = model.predict_complex_sentiment(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
