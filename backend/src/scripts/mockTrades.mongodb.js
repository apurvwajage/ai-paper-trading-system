// Save this script and run it using mongosh against your database.
// E.g., mongosh "your_mongodb_uri" --file mockTrades.mongodb.js
// IMPORTANT: Replace the dummy user ObjectId ("65da1a2b3c4d5e6f7a8b9c0d") with a real user ObjectId from your `users` collection.

use('TradingApp'); // Replace with your actual database name if different

const userId = ObjectId("68ad8fb5bdeddb66e8ad5b9b"); // REPLACE THIS WITH A REAL USER _id

const mockTrades = [
    {
        user: userId,
        symbol: "RELIANCE",
        buy_orders: [
            { quantity: 50, price: 2420, timestamp: new Date("2026-01-15T09:30:00Z") }
        ],
        sell_orders: [
            { quantity: 50, price: 2456, timestamp: new Date("2026-01-15T14:15:00Z") }
        ],
        pnl: 1800,
        started_at: new Date("2026-01-15T09:30:00Z"),
        closed_at: new Date("2026-01-15T14:15:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "TCS",
        buy_orders: [
            { quantity: 25, price: 3280, timestamp: new Date("2026-01-14T10:00:00Z") }
        ],
        sell_orders: [
            { quantity: 25, price: 3234, timestamp: new Date("2026-01-14T15:00:00Z") }
        ],
        pnl: -1150,
        started_at: new Date("2026-01-14T10:00:00Z"),
        closed_at: new Date("2026-01-14T15:00:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "INFY",
        buy_orders: [
            { quantity: 75, price: 1555, timestamp: new Date("2026-01-13T09:45:00Z") }
        ],
        sell_orders: [
            { quantity: 75, price: 1567, timestamp: new Date("2026-01-13T11:20:00Z") }
        ],
        pnl: 900,
        started_at: new Date("2026-01-13T09:45:00Z"),
        closed_at: new Date("2026-01-13T11:20:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "HDFCBANK",
        buy_orders: [
            { quantity: 40, price: 1670, timestamp: new Date("2026-01-12T10:30:00Z") }
        ],
        sell_orders: [
            { quantity: 40, price: 1679, timestamp: new Date("2026-01-12T13:45:00Z") }
        ],
        pnl: 360,
        started_at: new Date("2026-01-12T10:30:00Z"),
        closed_at: new Date("2026-01-12T13:45:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "ITC",
        buy_orders: [
            { quantity: 200, price: 459, timestamp: new Date("2026-01-11T09:15:00Z") }
        ],
        sell_orders: [
            { quantity: 200, price: 456, timestamp: new Date("2026-01-11T14:55:00Z") }
        ],
        pnl: -600,
        started_at: new Date("2026-01-11T09:15:00Z"),
        closed_at: new Date("2026-01-11T14:55:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "SBIN",
        buy_orders: [
            { quantity: 100, price: 620, timestamp: new Date("2026-01-10T11:00:00Z") }
        ],
        sell_orders: [
            { quantity: 100, price: 635, timestamp: new Date("2026-01-10T14:30:00Z") }
        ],
        pnl: 1500,
        started_at: new Date("2026-01-10T11:00:00Z"),
        closed_at: new Date("2026-01-10T14:30:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "ICICIBANK",
        buy_orders: [
            { quantity: 30, price: 980, timestamp: new Date("2026-01-09T09:50:00Z") },
            { quantity: 20, price: 975, timestamp: new Date("2026-01-09T10:30:00Z") }
        ],
        sell_orders: [
            { quantity: 50, price: 990, timestamp: new Date("2026-01-09T15:10:00Z") }
        ],
        pnl: 650, // ((990 - 980)*30) + ((990 - 975)*20)
        started_at: new Date("2026-01-09T09:50:00Z"),
        closed_at: new Date("2026-01-09T15:10:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "AXISBANK",
        buy_orders: [
            { quantity: 60, price: 1100, timestamp: new Date("2026-01-08T12:00:00Z") }
        ],
        sell_orders: [
            { quantity: 60, price: 1080, timestamp: new Date("2026-01-08T14:00:00Z") }
        ],
        pnl: -1200,
        started_at: new Date("2026-01-08T12:00:00Z"),
        closed_at: new Date("2026-01-08T14:00:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "KOTAKBANK",
        buy_orders: [
            { quantity: 10, price: 1850, timestamp: new Date("2026-01-07T09:20:00Z") }
        ],
        sell_orders: [
            { quantity: 10, price: 1875, timestamp: new Date("2026-01-07T13:40:00Z") }
        ],
        pnl: 250,
        started_at: new Date("2026-01-07T09:20:00Z"),
        closed_at: new Date("2026-01-07T13:40:00Z"),
        status: "CLOSED"
    },
    {
        user: userId,
        symbol: "WIPRO",
        buy_orders: [
            { quantity: 150, price: 420, timestamp: new Date("2026-01-06T10:15:00Z") }
        ],
        sell_orders: [
            { quantity: 150, price: 410, timestamp: new Date("2026-01-06T12:30:00Z") }
        ],
        pnl: -1500,
        started_at: new Date("2026-01-06T10:15:00Z"),
        closed_at: new Date("2026-01-06T12:30:00Z"),
        status: "CLOSED"
    }
];

db.getCollection('trade journals').insertMany(mockTrades);
print('Successfully inserted 10 mock trades.');
