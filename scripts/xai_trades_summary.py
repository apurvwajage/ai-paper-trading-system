import os
import requests
from pymongo import MongoClient
import json
from datetime import datetime

# Database configurations
MONGO_URI = "mongodb://localhost:27017" # Update based on your cluster uri
DB_NAME = "TradingApp"

# XAI Service Configuration
XAI_SUMMARY_URL = "http://localhost:8001/summarize_trade"

def datetime_handler(obj):
    if hasattr(obj, 'isoformat'):
        return obj.isoformat()
    return obj

def main():
    try:
        client = MongoClient(MONGO_URI)
        db = client[DB_NAME]
        collection = db['trade journals']
        
        # Fetch up to 10 recently closed trades
        trades = list(collection.find({"status": "CLOSED"}).sort("closed_at", -1).limit(10))
        
        if not trades:
            print("No closed trades found.")
            return

        print(f"Found {len(trades)} recent closed trades. Generating XAI Summaries...\n")

        for trade in trades:
            # We must map MongoDB ObjectId and dates to strings, so we format standard serializable dicts
            payload = {
                "trade": {
                    "symbol": trade.get("symbol", "UNKNOWN"),
                    "pnl": float(trade.get("pnl", 0.0)),
                    "status": trade.get("status", "CLOSED"),
                    "buy_orders": [
                        {
                            "quantity": int(bo.get("quantity", 0)),
                            "price": float(bo.get("price", 0.0)),
                            "timestamp": datetime_handler(bo.get("timestamp", "")) 
                        } for bo in trade.get("buy_orders", [])
                    ],
                    "sell_orders": [
                        {
                            "quantity": int(so.get("quantity", 0)),
                            "price": float(so.get("price", 0.0)),
                            "timestamp": datetime_handler(so.get("timestamp", ""))
                        } for so in trade.get("sell_orders", [])
                    ]
                }
            }

            print(f"--- Analyzing {trade.get('symbol')} (Closed: {trade.get('closed_at')}) ---")
            
            try:
                res = requests.post(XAI_SUMMARY_URL, json=payload, timeout=5)
                if res.status_code == 200:
                    analysis = res.json()
                    rating = analysis.get('rating')
                    summary = analysis.get('summary')
                    print(f"Rating: {rating}")
                    print(f"Summary: {summary}\n")

                    # Store in DB
                    xai_collection = db['xaianalyses']
                    xai_doc = {
                        "trade_journal": trade.get("_id"),
                        "summary": summary,
                        "rating": rating,
                        "created_at": datetime.utcnow()
                    }
                    xai_collection.update_one(
                        {"trade_journal": trade.get("_id")},
                        {"$set": xai_doc},
                        upsert=True
                    )
                    print(f"-> Successfully saved XAI analysis to DB for {trade.get('symbol')}\n")
                else:
                    print(f"Error from XAI Service: HTTP {res.status_code}")
                    print(res.text)
                    print("\n")
            except Exception as req_err:
                print(f"Failed to connect to XAI service for {trade.get('symbol')}: {req_err}\n")

    except Exception as e:
        print(f"Database Error: {e}")
    finally:
        client.close()

if __name__ == "__main__":
    main()
