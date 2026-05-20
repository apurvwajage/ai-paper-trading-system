const axios = require('axios');

async function fetchNews(symbol) {
    const apiKey = process.env.NEWS_API_KEY;
    if (!apiKey) {
        console.warn("No NEWS_API_KEY found in environment variables.");
        return [];
    }

    try {
        // Fetch news related to the symbol (limit to 5 most recent/relevant)
        // Using "everything" endpoint with a search query for the symbol name
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(symbol)}&sortBy=publishedAt&pageSize=5&language=en&apiKey=${apiKey}`;

        const response = await axios.get(url);

        if (response.data && response.data.articles) {
            // Map to our SentimentRequest schema format
            return response.data.articles.map(article => ({
                title: article.title,
                description: article.description,
                content: article.content,
                publishedAt: article.publishedAt
            }));
        }
        return [];
    } catch (error) {
        console.error("Error fetching news from NewsAPI:", error?.response?.data || error.message);
        return [];
    }
}

async function getSentimentAnalysis(symbol, financialData) {
    const sentimentUrl = process.env.SENTIMENT_SERVICE_URL || 'http://localhost:8000/analyze';

    try {
        // 1. Fetch News
        const news = await fetchNews(symbol);

        // 2. Prepare Payload
        const payload = {
            symbol: symbol,
            news: news,
            financial_data: financialData
        };

        // 3. Call internal Python ML Service
        const response = await axios.post(sentimentUrl, payload, {
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: 30000 // Increased from 10s to 30s for ML inference
        });

        return response.data;
    } catch (error) {
        console.error("Error calling sentiment service:", error?.response?.data || error.message);
        // Return a default neutral response if service is down
        return {
            symbol: symbol,
            overall_sentiment_label: "NEUTRAL",
            overall_sentiment_score: 0.0,
            confidence: 0.0,
            analysis_summary: "Sentiment service unavailable. Falling back to neutral outlook.",
            error: true
        };
    }
}

module.exports = {
    getSentimentAnalysis
};
