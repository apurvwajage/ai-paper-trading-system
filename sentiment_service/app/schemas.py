from pydantic import BaseModel
from typing import List, Optional

class NewsArticle(BaseModel):
    title: str
    description: Optional[str] = None
    content: Optional[str] = None
    publishedAt: Optional[str] = None

class FinancialData(BaseModel):
    ltp: Optional[float] = None
    volume: Optional[int] = None
    change_percent: Optional[float] = None

class SentimentRequest(BaseModel):
    symbol: str
    news: List[NewsArticle]
    financial_data: Optional[FinancialData] = None

class SentimentResponse(BaseModel):
    symbol: str
    overall_sentiment_label: str  # BULLISH, BEARISH, NEUTRAL
    overall_sentiment_score: float # -1 to 1 (normalized)
    confidence: float
    analysis_summary: str
