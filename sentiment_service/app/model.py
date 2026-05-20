from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch
import torch.nn.functional as F
from schemas import SentimentRequest, SentimentResponse
import statistics

# Model name for FinBERT
MODEL_NAME = "ProsusAI/finbert"

# Global variables to store model and tokenizer
tokenizer = None
model = None

def load_model():
    """Load the model and tokenizer from HuggingFace."""
    global tokenizer, model
    if tokenizer is None or model is None:
        print(f"Loading model {MODEL_NAME}...")
        # Add local_files_only=False to ensure it downloads if not present
        tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
        model = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME)
    return tokenizer, model

def predict_single_text(text: str):
    """Run inference on a single piece of text."""
    if not text or len(text.strip()) == 0:
        return {"label": "neutral", "score": 0.0}

    tokenizer, model = load_model()
    
    # Tokenize input
    inputs = tokenizer(text, return_tensors="pt", padding=True, truncation=True, max_length=512)
    
    # Get predictions
    with torch.no_grad():
        outputs = model(**inputs)
        probabilities = F.softmax(outputs.logits, dim=1)
        
    # FinBERT labels: 0: positive, 1: negative, 2: neutral
    labels = ["positive", "negative", "neutral"]
    scores = probabilities[0].tolist()
    
    # Map to [-1, 1] range for easier aggregation: Neutral=0, Pos=score, Neg=-score
    pos_score = scores[0]
    neg_score = scores[1]
    net_score = pos_score - neg_score 
    
    return {
        "net_score": net_score,
        "confidence": max(scores)
    }

def predict_complex_sentiment(request: SentimentRequest) -> SentimentResponse:
    """Run inference on a complex request containing news and financial data."""
    
    # 1. Process News Articles
    news_scores = []
    confidences = []
    
    if request.news:
        for article in request.news:
            # Combine title and description for better context
            text_to_analyze = f"{article.title}. {article.description or ''}"
            result = predict_single_text(text_to_analyze)
            news_scores.append(result["net_score"])
            confidences.append(result["confidence"])
            
    # 2. Process Financial Data (Rules-based heuristic integration)
    financial_score = 0.0
    if request.financial_data:
        fd = request.financial_data
        if fd.change_percent is not None:
            # E.g., a +2% change adds +0.2 to the score
            financial_score += min(max(fd.change_percent / 10.0, -0.5), 0.5) 
            
    # 3. Aggregate Scores
    avg_news_score = sum(news_scores) / len(news_scores) if news_scores else 0.0
    avg_confidence = sum(confidences) / len(confidences) if confidences else 0.5
    
    # Weighting: 70% News, 30% Financial metrics (if present)
    if request.financial_data:
        final_score = (avg_news_score * 0.7) + (financial_score * 0.3)
    else:
        final_score = avg_news_score
        
    # Cap score between -1 and 1
    final_score = min(max(final_score, -1.0), 1.0)
    
    # 4. Determine Final Label
    if final_score > 0.2:
        label = "BULLISH"
    elif final_score < -0.2:
        label = "BEARISH"
    else:
        label = "NEUTRAL"
        
    # 5. Generate Summary
    num_articles = len(request.news)
    fin_status = f" alongside a {request.financial_data.change_percent}% price change" if request.financial_data and request.financial_data.change_percent is not None else ""
    summary = f"Analyzed {num_articles} recent news articles{fin_status}. The prevailing sentiment is {label}."

    return SentimentResponse(
        symbol=request.symbol,
        overall_sentiment_label=label,
        overall_sentiment_score=round(final_score, 3),
        confidence=round(avg_confidence, 3),
        analysis_summary=summary
    )

# Initialization block for standalone testing
if __name__ == "__main__":
    from schemas import NewsArticle, FinancialData
    
    test_req = SentimentRequest(
        symbol="RELIANCE",
        news=[
            NewsArticle(title="Reliance profit jumps 15% in Q3, beats estimates", description="Strong showing in retail and Jio."),
            NewsArticle(title="Crude oil prices drop, impacting refinery margins", description="Warning signs for O2C business.")
        ],
        financial_data=FinancialData(change_percent=1.5, volume=1000000)
    )
    
    print(predict_complex_sentiment(test_req))
