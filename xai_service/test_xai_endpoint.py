import requests

payload = {
    "symbol": "RELIANCE",
    "sentiment_data": {
        "score": 0.8,
        "label": "BULLISH"
    }
}

try:
    res = requests.post("http://localhost:8001/analyze", json=payload)
    print("Status Code:", res.status_code)
    print("Response:", res.json())
except Exception as e:
    print("Error:", e)
