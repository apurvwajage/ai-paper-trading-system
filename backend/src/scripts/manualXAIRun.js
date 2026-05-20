require("dotenv").config({ path: __dirname + '/../../.env' });
const mongoose = require("mongoose");
const TradeJournal = require("../models/trade-journal-model");
const { getXAIAnalysis } = require("../services/xaiService");

async function runManualXAI() {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log("Connected to MongoDB for Manual XAI Run.");

        const trades = await TradeJournal.find({ status: "CLOSED" }).sort({ closed_at: -1 }).limit(10);

        if (trades.length === 0) {
            console.log("No closed trades found in the database.");
            process.exit(0);
        }

        console.log(`Found ${trades.length} recent closed trades to summarize.\n`);

        for (const trade of trades) {
            console.log(`--- Analyzing ${trade.symbol} (Closed: ${trade.closed_at}) ---`);
            const techIndicators = {
                rsi: 50 + (Math.random() * 20),
                ma_50: 100,
                ma_200: 100,
                volume_change: (Math.random() * 10) - 5
            };
            const sentiment = { score: 0.5, label: "BULLISH" }; // Mocked sentiment placeholder

            // In actual usage, this hits the XAI Service which could be calling an external LLM/AI.
            const analysis = await getXAIAnalysis(trade.symbol, techIndicators, sentiment);

            console.log(`Recommendation: ${analysis.recommendation}`);
            console.log(`Confidence: ${(analysis.confidence * 100).toFixed(0)}%`);
            console.log(`Risk Level: ${analysis.risk_level}`);
            console.log(`Summary: ${analysis.summary}\n`);
        }
    } catch (err) {
        console.error("Error during manual XAI run:", err);
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
}

runManualXAI();
