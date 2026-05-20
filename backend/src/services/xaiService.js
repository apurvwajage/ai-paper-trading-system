const axios = require('axios');

async function getXAIAnalysis(symbol, technicalIndicators, sentimentData) {
    const xaiUrl = process.env.XAI_SERVICE_URL || 'http://localhost:8001/analyze';

    try {
        const payload = {
            symbol: symbol,
            technical_indicators: technicalIndicators,
            sentiment_data: sentimentData,
            market_context: {
                is_market_open: true // In a real app, this would be dynamic
            }
        };

        const response = await axios.post(xaiUrl, payload, {
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: 5000
        });

        return response.data;
    } catch (error) {
        console.error("Error calling XAI service:", error?.response?.data || error.message);
        return {
            symbol,
            recommendation: "HOLD",
            confidence: 0,
            factors: [],
            risk_level: "MEDIUM",
            summary: "XAI service currently unavailable.",
            error: true
        };
    }
}

async function getXAITradeSummary(trade) {
    const xaiUrl = process.env.XAI_SUMMARY_URL || 'http://localhost:8001/summarize_trade';

    try {
        const payload = { trade: trade };

        const response = await axios.post(xaiUrl, payload, {
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: 5000
        });

        return response.data;
    } catch (error) {
        console.error("Error calling XAI trade summary service:", error?.response?.data || error.message);
        return {
            symbol: trade.symbol || "Unknown",
            rating: "N/A",
            summary: "XAI summary service currently unavailable.",
            error: true
        };
    }
}

module.exports = {
    getXAIAnalysis,
    getXAITradeSummary
};
