import requests
import json

def test_xai_endpoint():
    url = "http://localhost:8001/analyze"
    
    payload = {
        "symbol": "TCS",
        "technical_indicators": {
            "rsi": 35.5,
            "ma_50": 3850.0,
            "ma_200": 3700.0,
            "volume_change": 12.5
        },
        "sentiment_data": {
            "score": 0.85,
            "label": "BULLISH"
        },
        "market_context": {
            "is_market_open": True
        }
    }
    
    try:
        print("Testing XAI Analysis Endpoint...")
        response = requests.post(url, json=payload)
        if response.status_code == 200:
            print("✅ XAI Test Passed!")
            print(json.dumps(response.json(), indent=2))
        else:
            print(f"❌ XAI Test Failed! Status: {response.status_code}")
            print(response.text)
    except Exception as e:
        print(f"Error connecting to XAI service: {e}")

if __name__ == "__main__":
    test_xai_endpoint()
