from .schemas import XAIRequest, XAIResponse, ExplanationFactor, TechnicalIndicators, TradeSummaryRequest, TradeSummaryResponse
import random
import yfinance as yf
import pandas as pd
from ta.momentum import RSIIndicator
from ta.trend import SMAIndicator

def get_technical_indicators(symbol: str) -> TechnicalIndicators:
    # Append .NS for Indian stocks if not present
    yf_symbol = symbol + ".NS" if not symbol.endswith(".NS") and not symbol.endswith(".BO") else symbol
    
    # Fetch 6 months of historical data
    try:
        data = yf.download(yf_symbol, period="6mo", progress=False)
        if data.empty:
            raise ValueError(f"No data found for {yf_symbol}")
            
        close_prices = data['Close'].squeeze()
        volume = data['Volume'].squeeze()
        
        # Calculate RSI (14 periods)
        rsi_indicator = RSIIndicator(close=close_prices, window=14)
        rsi_val = rsi_indicator.rsi().iloc[-1]
        
        # Calculate Moving Averages
        ma_50 = SMAIndicator(close=close_prices, window=50).sma_indicator().iloc[-1]
        ma_200 = SMAIndicator(close=close_prices, window=200).sma_indicator().iloc[-1]
        
        # Calculate Volume Change (%) from 10-day average
        vol_10d_avg = volume.tail(10).mean()
        current_vol = volume.iloc[-1]
        vol_change = ((current_vol - vol_10d_avg) / vol_10d_avg) * 100 if vol_10d_avg > 0 else 0
        
        return TechnicalIndicators(
            rsi=float(rsi_val) if not pd.isna(rsi_val) else 50.0,
            ma_50=float(ma_50) if not pd.isna(ma_50) else float(close_prices.iloc[-1]),
            ma_200=float(ma_200) if not pd.isna(ma_200) else float(close_prices.iloc[-1]),
            volume_change=float(vol_change) if not pd.isna(vol_change) else 0.0
        )
    except Exception as e:
        print(f"Error fetching data from yfinance for {symbol}: {e}")
        # Fallback to neutral indicators if yfinance fails
        return TechnicalIndicators(
            rsi=50.0,
            ma_50=100.0,
            ma_200=100.0,
            volume_change=0.0
        )

def generate_xai_analysis(request: XAIRequest) -> XAIResponse:
    """
    Simulates an XAI analysis using technical indicators and sentiment data.
    Uses real historical data via yfinance to calculate indicators if not provided.
    """
    ti = request.technical_indicators
    if not ti:
        ti = get_technical_indicators(request.symbol)
        
    sd = request.sentiment_data
    
    factors = []
    bull_score = 0
    bear_score = 0
    
    # Analyze RSI
    if ti.rsi > 70:
        factors.append(ExplanationFactor(
            factor_name="RSI (Overbought)",
            impact="NEGATIVE",
            description=f"RSI is at {ti.rsi}, suggesting the stock might be overextended and due for a pullback."
        ))
        bear_score += 2
    elif ti.rsi < 30:
        factors.append(ExplanationFactor(
            factor_name="RSI (Oversold)",
            impact="POSITIVE",
            description=f"RSI is at {ti.rsi}, indicating the stock is potentially undervalued in the short term."
        ))
        bull_score += 2
    else:
        factors.append(ExplanationFactor(
            factor_name="RSI (Neutral)",
            impact="NEUTRAL",
            description=f"RSI is at {ti.rsi}, showing no extreme overbought or oversold conditions."
        ))

    # Analyze Moving Averages (Golden Cross / Death Cross)
    if ti.ma_50 > ti.ma_200:
        factors.append(ExplanationFactor(
            factor_name="Moving Average Crossover",
            impact="POSITIVE",
            description="The 50-day MA is above the 200-day MA, confirming a long-term bullish trend."
        ))
        bull_score += 3
    else:
        factors.append(ExplanationFactor(
            factor_name="Moving Average Crossover",
            impact="NEGATIVE",
            description="The 50-day MA is below the 200-day MA, suggesting a long-term bearish trend."
        ))
        bear_score += 3

    # Analyze Sentiment
    if sd.label == "BULLISH":
        factors.append(ExplanationFactor(
            factor_name="Market Sentiment",
            impact="POSITIVE",
            description=f"FinBERT sentiment analysis shows a bullish outlook with a score of {sd.score}."
        ))
        bull_score += sd.score * 5
    elif sd.label == "BEARISH":
        factors.append(ExplanationFactor(
            factor_name="Market Sentiment",
            impact="NEGATIVE",
            description=f"FinBERT sentiment analysis shows a bearish outlook with a score of {sd.score}."
        ))
        bear_score += abs(sd.score) * 5

    # Determine Recommendation
    if bull_score > bear_score + 2:
        recommendation = "BUY"
        confidence = min(0.95, 0.5 + (bull_score - bear_score) / 20)
        risk_level = "LOW" if confidence > 0.8 else "MEDIUM"
    elif bear_score > bull_score + 2:
        recommendation = "SELL"
        confidence = min(0.95, 0.5 + (bear_score - bull_score) / 20)
        risk_level = "HIGH"
    else:
        recommendation = "HOLD"
        confidence = 0.5
        risk_level = "MEDIUM"

    # Generate Summary
    summary = f"The model recommends a {recommendation} for {request.symbol}. "
    if recommendation == "BUY":
        summary += "Strong technical support and positive sentiment are driving this outlook."
    elif recommendation == "SELL":
        summary += "Weak technical indicators and cautious market sentiment suggest potential downside."
    else:
        summary += "Conflicting indicators between technicals and sentiment suggest a neutral stance."

    return XAIResponse(
        symbol=request.symbol,
        recommendation=recommendation,
        confidence=round(confidence, 2),
        factors=factors,
        risk_level=risk_level,
        summary=summary
    )

def generate_trade_summary(request: TradeSummaryRequest) -> TradeSummaryResponse:
    t = request.trade
    pnl = t.pnl
    
    if pnl > 1000:
        rating = "EXCELLENT"
        summary = f"Highly profitable trade on {t.symbol} with a net PnL of rs {pnl}. Great timing on entries and exits. The strategy executed effectively."
    elif pnl > 0:
        rating = "GOOD"
        summary = f"Profitable trade on {t.symbol} yielding rs {pnl}. Solid execution, demonstrating disciplined trading."
    elif pnl > -500:
        rating = "AVERAGE"
        summary = f"Slight loss on {t.symbol} of rs {abs(pnl)}. Watch risk management and ensure stop-losses are respected."
    else:
        rating = "POOR"
        summary = f"Significant loss on {t.symbol} (rs {abs(pnl)}). Re-evaluate the underlying thesis or tighten stop-losses before entry."
        
    return TradeSummaryResponse(
        symbol=t.symbol,
        rating=rating,
        summary=summary
    )
