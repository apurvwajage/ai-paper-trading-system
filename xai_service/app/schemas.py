from pydantic import BaseModel
from typing import List, Optional

class TechnicalIndicators(BaseModel):
    rsi: float
    ma_50: float
    ma_200: float
    volume_change: float

class SentimentData(BaseModel):
    score: float # -1 to 1
    label: str # BULLISH, BEARISH, NEUTRAL

class MarketContext(BaseModel):
    is_market_open: bool

class XAIRequest(BaseModel):
    symbol: str
    technical_indicators: Optional[TechnicalIndicators] = None
    sentiment_data: SentimentData
    market_context: Optional[MarketContext] = None

class ExplanationFactor(BaseModel):
    factor_name: str
    impact: str # POSITIVE, NEGATIVE, NEUTRAL
    description: str

class XAIResponse(BaseModel):
    symbol: str
    recommendation: str # BUY, SELL, HOLD
    confidence: float
    factors: List[ExplanationFactor]
    risk_level: str # LOW, MEDIUM, HIGH
    summary: str

class OrderDetails(BaseModel):
    quantity: int
    price: float
    timestamp: str

class TradeData(BaseModel):
    symbol: str
    buy_orders: List[OrderDetails]
    sell_orders: List[OrderDetails]
    pnl: float
    status: str

class TradeSummaryRequest(BaseModel):
    trade: TradeData

class TradeSummaryResponse(BaseModel):
    symbol: str
    rating: str 
    summary: str
