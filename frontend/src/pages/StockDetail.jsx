import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import OrderModal from '../components/OrderModal';

export default function StockDetail() {
    const { instrument_key } = useParams();
    const navigate = useNavigate();
    const { liveData, subscribeToStock } = useSocket();

    const [stock, setStock] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Sentiment state
    const [sentiment, setSentiment] = useState(null);
    const [sentimentLoading, setSentimentLoading] = useState(true);

    // XAI state
    const [xai, setXai] = useState(null);
    const [xaiLoading, setXaiLoading] = useState(true);

    // Order modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [modalSide, setModalSide] = useState("BUY");

    // Fetch initial stock details from API
    useEffect(() => {
        let isMounted = true;
        const fetchStock = async () => {
            try {
                setLoading(true);
                const res = await fetch("http://localhost:3000/api/showStock", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: 'include',
                    body: JSON.stringify({ instrument_key })
                });

                if (!res.ok) throw new Error("Failed to fetch stock details");

                const data = await res.json();
                // The API returns an object where the key is the instrument_key
                const stockData = Object.values(data)[0];

                if (isMounted) {
                    setStock(stockData);
                    setLoading(false);
                    // Optional: we can emit the subscribeStock event to ensure we get live ticks
                    subscribeToStock(instrument_key);
                }
            } catch (err) {
                if (isMounted) setError(err.message);
            }
        };

        if (instrument_key) {
            fetchStock();
        }

        return () => {
            isMounted = false;
            // Tell backend to unsubscribe if necessary
            fetch(`http://localhost:3000/api/unsubscribeStock/${instrument_key}`, { credentials: 'include' }).catch(console.error);
        };
    }, [instrument_key, subscribeToStock]);

    useEffect(() => {
        let isMounted = true;
        const fetchSentiment = async (symbol) => {
            try {
                setSentimentLoading(true);
                const res = await fetch("http://localhost:3000/api/sentiment", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: 'include',
                    body: JSON.stringify({ symbol, instrument_key })
                });

                if (res.ok) {
                    const data = await res.json();
                    if (isMounted) setSentiment(data);
                }
            } catch (err) {
                console.error("Failed to fetch sentiment:", err);
            } finally {
                if (isMounted) setSentimentLoading(false);
            }
        };

        if (stock && stock.symbol) {
            fetchSentiment(stock.symbol);
        } else if (stock && !stock.symbol) {
            fetchSentiment(instrument_key.split('|')[1])
        }

        return () => { isMounted = false; };
    }, [stock, instrument_key]);

    useEffect(() => {
        let isMounted = true;
        const fetchXAI = async () => {
            if (!stock || !sentiment) return;

            try {
                setXaiLoading(true);

                // Backend will calculate technical indicators using Yahoo Finance

                const res = await fetch("http://localhost:3000/api/xai", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: 'include',
                    body: JSON.stringify({
                        symbol: stock.symbol || instrument_key.split('|')[1],
                        sentiment_data: {
                            score: sentiment.overall_sentiment_score,
                            label: sentiment.overall_sentiment_label
                        }
                    })
                });

                if (res.ok) {
                    const data = await res.json();
                    if (isMounted) setXai(data);
                }
            } catch (err) {
                console.error("Failed to fetch XAI analysis:", err);
            } finally {
                if (isMounted) setXaiLoading(false);
            }
        };

        if (stock && sentiment) {
            fetchXAI();
        }

        return () => { isMounted = false; };
    }, [stock, sentiment, instrument_key]);

    if (loading) return <div className="p-6 text-gray-500 dark:text-gray-400">Loading...</div>;
    if (error) return <div className="p-6 text-red-500">{error}</div>;
    if (!stock) return <div className="p-6 text-gray-500">No stock data found.</div>;

    // Real-time overrides from SocketContext
    const socketData = liveData[instrument_key] || {};
    const currentPrice = socketData.ltp || stock.last_price || 0;

    // Calculate change
    // We use cp (closing price) from socket if available, else from stock.ohlc.open or stock.cp
    const cp = socketData.cp || (stock.ohlc ? stock.ohlc.open : currentPrice);
    const change = currentPrice - cp;
    const changePercent = cp > 0 ? (change / cp) * 100 : 0;

    const isProfit = change >= 0;
    const changeClass = isProfit ? "text-green-500 dark:text-green-400" : "text-red-500 dark:text-red-400";
    const sign = isProfit ? "+" : "";

    // Merge volume/depth: prefer live socket -> fallback to initial fetch
    const volume = socketData.volume ?? stock.volume ?? "-";
    const oi = socketData.oi ?? stock.oi ?? "-";

    // Socket provides an array of { bidP, bidQ, askP, askQ } for depth
    // The initial stock object has .depth = { buy: [...], sell: [...] } each with { price, quantity }
    let buyDepth = [];
    let sellDepth = [];

    if (socketData.depth && Array.isArray(socketData.depth)) {
        // Socket format
        buyDepth = socketData.depth.map(d => ({ price: d.bidP || 0, quantity: d.bidQ || 0 }));
        sellDepth = socketData.depth.map(d => ({ price: d.askP || 0, quantity: d.askQ || 0 }));
    } else if (stock.depth) {
        // Initial fetch format
        buyDepth = stock.depth.buy || [];
        sellDepth = stock.depth.sell || [];
    }

    const openOrderModal = (side) => {
        setModalSide(side);
        setModalOpen(true);
    };

    return (
        <div className="p-6 overflow-y-auto w-full">
            <div className="mb-4">
                <button
                    onClick={() => navigate('/dashboard')}
                    className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                    </svg>
                    Back to Dashboard
                </button>
            </div>

            {/* Stock Header */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 mb-6 shadow-sm">
                <div className="flex flex-col md:flex-row justify-between md:items-start gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                            {stock.symbol || instrument_key.split('|')[1]}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {stock.name || "NSE"}
                        </p>
                    </div>

                    <div className="flex space-x-2 order-3 md:order-none">
                        <button
                            className="px-6 py-2 rounded-md text-sm font-semibold bg-green-600 hover:bg-green-700 text-white transition-colors"
                            onClick={() => openOrderModal("BUY")}
                        >
                            Buy
                        </button>
                        <button
                            className="px-6 py-2 rounded-md text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors"
                            onClick={() => openOrderModal("SELL")}
                        >
                            Sell
                        </button>
                    </div>

                    <div className="text-right">
                        <div className="text-3xl font-bold text-gray-900 dark:text-white">
                            ₹{currentPrice.toFixed(2)}
                        </div>
                        <div className={`text-lg font-medium ${changeClass}`}>
                            {sign}{change.toFixed(2)} ({sign}{changePercent.toFixed(2)}%)
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
                {/* Left Col: Chart Placeholder & Market Depth */}
                <div className="space-y-6">

                    {/* Market Depth */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            Market Depth
                        </h3>
                        <div className="grid grid-cols-2 gap-6">
                            {/* Bids */}
                            <div>
                                <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-3 border-b border-gray-100 dark:border-gray-700 pb-2 flex justify-between">
                                    <span>BID (Price)</span>
                                    <span>Qty</span>
                                </h4>
                                <div className="space-y-2">
                                    {buyDepth.length > 0 ? buyDepth.map((entry, i) => (
                                        <div key={i} className="flex justify-between text-sm">
                                            <span className="text-blue-600 dark:text-blue-400">₹{entry.price}</span>
                                            <span className="text-gray-700 dark:text-gray-300 font-medium">{entry.quantity}</span>
                                        </div>
                                    )) : (
                                        <div className="text-sm text-gray-400 text-center py-2">No bids</div>
                                    )}
                                </div>
                            </div>

                            {/* Asks */}
                            <div>
                                <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-3 border-b border-gray-100 dark:border-gray-700 pb-2 flex justify-between">
                                    <span>ASK (Price)</span>
                                    <span>Qty</span>
                                </h4>
                                <div className="space-y-2">
                                    {sellDepth.length > 0 ? sellDepth.map((entry, i) => (
                                        <div key={i} className="flex justify-between text-sm">
                                            <span className="text-red-500 dark:text-red-400">₹{entry.price}</span>
                                            <span className="text-gray-700 dark:text-gray-300 font-medium">{entry.quantity}</span>
                                        </div>
                                    )) : (
                                        <div className="text-sm text-gray-400 text-center py-2">No asks</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Col: AI & Stats */}
                <div className="space-y-6">

                    {/* XAI Recommendation */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            XAI Recommendation
                        </h3>
                        {xaiLoading ? (
                            <div className="text-sm text-gray-500 animate-pulse">Computing explainable insights...</div>
                        ) : xai && !xai.error ? (
                            <div className="space-y-4">
                                <div className="flex items-center space-x-3">
                                    <div className={`w-3 h-3 rounded-full animate-pulse ${xai.recommendation === 'BUY' ? 'bg-green-500' :
                                        xai.recommendation === 'SELL' ? 'bg-red-500' : 'bg-gray-500'
                                        }`}></div>
                                    <span className={`font-bold text-lg ${xai.recommendation === 'BUY' ? 'text-green-600 dark:text-green-400' :
                                        xai.recommendation === 'SELL' ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-400'
                                        }`}>{xai.recommendation}</span>
                                    <span className="text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                                        Confidence: {(xai.confidence * 100).toFixed(0)}%
                                    </span>
                                    <span className={`text-xs ml-auto font-medium px-2 py-0.5 rounded ${xai.risk_level === 'LOW' ? 'bg-green-100 text-green-700' :
                                        xai.risk_level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                                        }`}>
                                        Risk: {xai.risk_level}
                                    </span>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 leading-relaxed tracking-wide shadow-inner">
                                    <p className="text-sm text-gray-700 dark:text-gray-300">
                                        {xai.summary}
                                    </p>
                                </div>

                                <div className="space-y-3 pt-2">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Key Decision Factors</h4>
                                    {xai.factors.map((factor, idx) => (
                                        <div key={idx} className="flex flex-col py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                                            <div className="flex justify-between items-center mb-1">
                                                <span className="text-sm font-semibold text-gray-900 dark:text-white">{factor.factor_name}</span>
                                                <span className={`text-xs font-bold ${factor.impact === 'POSITIVE' ? 'text-green-500' :
                                                    factor.impact === 'NEGATIVE' ? 'text-red-500' : 'text-gray-400'
                                                    }`}>{factor.impact}</span>
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{factor.description}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="text-sm text-red-500">Failed to load XAI recommendations.</div>
                        )}
                    </div>

                    {/* Sentiment Analysis */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            Machine Learning Sentiment
                        </h3>
                        {sentimentLoading ? (
                            <div className="text-sm text-gray-500 animate-pulse">Running FinBERT models...</div>
                        ) : sentiment && !sentiment.error ? (
                            <div className="space-y-5">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">ML Outlook</span>
                                    <span className={`font-bold ${sentiment.overall_sentiment_label === 'BULLISH' ? 'text-green-600 dark:text-green-400' :
                                        sentiment.overall_sentiment_label === 'BEARISH' ? 'text-red-600 dark:text-red-400' :
                                            'text-gray-600 dark:text-gray-400'
                                        }`}>
                                        {sentiment.overall_sentiment_label}
                                    </span>
                                </div>

                                <div>
                                    <div className="flex justify-between text-sm mb-1.5">
                                        <span className="text-gray-600 dark:text-gray-400 font-medium">Confidence Score</span>
                                        <span className="text-blue-600 dark:text-blue-400 font-bold">{(sentiment.confidence * 100).toFixed(1)}%</span>
                                    </div>
                                    <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
                                        <div className="bg-blue-500 h-2.5 rounded-full shadow-sm" style={{ width: `${sentiment.confidence * 100}%` }}></div>
                                    </div>
                                </div>

                                <div className="bg-blue-50 dark:bg-blue-900/10 rounded-lg p-3.5 border border-blue-100 dark:border-blue-900/30">
                                    <p className="text-sm text-blue-800 dark:text-blue-300 leading-relaxed font-medium">
                                        " {sentiment.analysis_summary} "
                                    </p>
                                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                                        Based on {sentiment.symbol}'s recent NewsAPI headlines and live financial heuristcs evaluated by ProsusAI/FinBERT.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="text-sm text-red-500">Failed to load real-time sentiment analysis from ML Service.</div>
                        )}
                    </div>

                    {/* Key Statistics */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            Key Statistics
                        </h3>
                        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                            <div className="flex justify-between items-center py-1 border-b border-gray-50 dark:border-gray-700/50">
                                <span className="text-sm text-gray-500 dark:text-gray-400">Volume</span>
                                <span className="text-sm font-semibold text-gray-900 dark:text-white">{volume}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-50 dark:border-gray-700/50">
                                <span className="text-sm text-gray-500 dark:text-gray-400">Stock OI</span>
                                <span className="text-sm font-semibold text-gray-900 dark:text-white">{oi}</span>
                            </div>

                            <div className="flex justify-between items-center py-1 border-b border-gray-50 dark:border-gray-700/50">
                                <span className="text-sm text-gray-500 dark:text-gray-400">Upper Circuit</span>
                                <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                                    ₹{stock.upper_circuit_limit || (currentPrice * 1.2).toFixed(2)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-50 dark:border-gray-700/50">
                                <span className="text-sm text-gray-500 dark:text-gray-400">Lower Circuit</span>
                                <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                                    ₹{stock.lower_circuit_limit || (currentPrice * 0.8).toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {modalOpen && (
                <OrderModal
                    isOpen={modalOpen}
                    onClose={() => setModalOpen(false)}
                    stock={{ symbol: stock.symbol || instrument_key.split('|')[1], instrument_key, ltp: currentPrice }}
                    initialSide={modalSide}
                />
            )}
        </div>
    );
}
