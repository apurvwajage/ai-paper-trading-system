import requests

payload = {
    "symbol": "RELIANCE",
    "news": [],
    "financial_data": None
}

try:
    res = requests.post("http://localhost:8000/analyze", json=payload)
    print("Status Code:", res.status_code)
    print("Response:", res.json())
except Exception as e:
    print("Error:", e)
