import requests
import json

def test_complex_sentiment():
    url = "http://localhost:8000/analyze"
    
    # Simulating data fetched from NewsAPI + internal DB
    payload = {
        "symbol": "TCS",
        "news": [
            {
                "title": "TCS bags $1 billion deal from European telecom giant",
                "description": "The multi-year contract will boost future revenue visibility.",
                "publishedAt": "2026-02-28T10:00:00Z"
            },
            {
                "title": "IT sector faces headwinds over US recession fears",
                "description": "Analysts downgrade the sector citing lower IT spending budgets.",
                "publishedAt": "2026-02-28T11:00:00Z"
            }
        ],
        "financial_data": {
            "ltp": 3950.00,
            "volume": 2500000,
            "change_percent": 2.1
        }
    }
    
    headers = {
        "Content-Type": "application/json"
    }

    try:
        print("Sending request to Sentiment API...")
        response = requests.post(url, data=json.dumps(payload), headers=headers)
        if response.status_code == 200:
            print("\n✅ Test Passed!\n")
            result = response.json()
            print(json.dumps(result, indent=2))
        else:
            print(f"❌ Test Failed! Status Code: {response.status_code}")
            print("Error:", response.text)
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    test_complex_sentiment()
