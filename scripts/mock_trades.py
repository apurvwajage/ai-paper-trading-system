from pymongo import MongoClient
from bson.objectid import ObjectId
from datetime import datetime

# IMPORTANT: Replace with your actual database name if different, and a generic user ObjectId
MONGO_URI = "mongodb://localhost:27017" # Update based on your cluster uri
DB_NAME = "TradingApp"
USER_ID = ObjectId("68ad8fb5bdeddb66e8ad5b9b")

mock_trades = [
    {
        "user": USER_ID,
        "symbol": "RELIANCE",
        "buy_orders": [{"quantity": 50, "price": 2420, "timestamp": datetime(2026, 1, 15, 9, 30, 0)}],
        "sell_orders": [{"quantity": 50, "price": 2456, "timestamp": datetime(2026, 1, 15, 14, 15, 0)}],
        "pnl": 1800,
        "started_at": datetime(2026, 1, 15, 9, 30, 0),
        "closed_at": datetime(2026, 1, 15, 14, 15, 0),
        "status": "CLOSED"
    },
    {
        "user": USER_ID,
        "symbol": "TCS",
        "buy_orders": [{"quantity": 25, "price": 3280, "timestamp": datetime(2026, 1, 14, 10, 0, 0)}],
        "sell_orders": [{"quantity": 25, "price": 3234, "timestamp": datetime(2026, 1, 14, 15, 0, 0)}],
        "pnl": -1150,
        "started_at": datetime(2026, 1, 14, 10, 0, 0),
        "closed_at": datetime(2026, 1, 14, 15, 0, 0),
        "status": "CLOSED"
    },
    {
        "user": USER_ID,
        "symbol": "INFY",
        "buy_orders": [{"quantity": 75, "price": 1555, "timestamp": datetime(2026, 1, 13, 9, 45, 0)}],
        "sell_orders": [{"quantity": 75, "price": 1567, "timestamp": datetime(2026, 1, 13, 11, 20, 0)}],
        "pnl": 900,
        "started_at": datetime(2026, 1, 13, 9, 45, 0),
        "closed_at": datetime(2026, 1, 13, 11, 20, 0),
        "status": "CLOSED"
    },
    {
        "user": USER_ID,
        "symbol": "ITC",
        "buy_orders": [{"quantity": 200, "price": 459, "timestamp": datetime(2026, 1, 11, 9, 15, 0)}],
        "sell_orders": [{"quantity": 200, "price": 456, "timestamp": datetime(2026, 1, 11, 14, 55, 0)}],
        "pnl": -600,
        "started_at": datetime(2026, 1, 11, 9, 15, 0),
        "closed_at": datetime(2026, 1, 11, 14, 55, 0),
        "status": "CLOSED"
    },
    {
        "user": USER_ID,
        "symbol": "SBIN",
        "buy_orders": [{"quantity": 100, "price": 620, "timestamp": datetime(2026, 1, 10, 11, 0, 0)}],
        "sell_orders": [{"quantity": 100, "price": 635, "timestamp": datetime(2026, 1, 10, 14, 30, 0)}],
        "pnl": 1500,
        "started_at": datetime(2026, 1, 10, 11, 0, 0),
        "closed_at": datetime(2026, 1, 10, 14, 30, 0),
        "status": "CLOSED"
    }
]

def main():
    try:
        client = MongoClient(MONGO_URI)
        db = client[DB_NAME]
        collection = db['trade journals']
        
        result = collection.insert_many(mock_trades)
        print(f"Successfully inserted {len(result.inserted_ids)} mock trades.")
        print(f"Inserted IDs: {result.inserted_ids}")
    except Exception as e:
        print(f"Error connecting to MongoDB or inserting data: {e}")
    finally:
        client.close()

if __name__ == "__main__":
    main()
