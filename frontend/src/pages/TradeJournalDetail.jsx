import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function TradeJournalDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let isMounted = true;
        const fetchDetail = async () => {
            try {
                const res = await fetch(`http://localhost:3000/api/trade-journal/${id}`, {
                    credentials: 'include'
                });

                if (!res.ok) {
                    throw new Error("Failed to load trade journal entry.");
                }

                const json = await res.json();
                if (isMounted) {
                    setDetail(json);
                }
            } catch (err) {
                if (isMounted) {
                    setError(err.message);
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchDetail();

        return () => {
            isMounted = false;
        };
    }, [id]);

    if (loading) {
        return <div className="p-6 text-gray-500">Loading Trade Details...</div>;
    }

    if (error || !detail || !detail.journal) {
        return <div className="p-6 text-red-500">{error || "Trade Detail Not Found"}</div>;
    }

    const { journal, xai } = detail;

    // Derived states
    const closedTime = journal.closed_at ? new Date(journal.closed_at).toLocaleString() : 'N/A';
    const startedTime = journal.started_at ? new Date(journal.started_at).toLocaleString() : 'N/A';

    const isProfit = journal.pnl >= 0;
    const pnlClass = isProfit ? "text-green-500" : "text-red-500";
    const sign = isProfit ? "+" : "";

    // XAI UI matching
    const aiColorClass = xai?.rating === "EXCELLENT" || xai?.rating === "GOOD"
        ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
        : xai?.rating === "AVERAGE"
            ? "text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800"
            : xai?.rating === "POOR"
                ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
                : "text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700";

    return (
        <div className="p-6 overflow-y-auto w-full">
            <div className="mb-4">
                <button
                    onClick={() => navigate('/trade-journal')}
                    className="flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                    </svg>
                    Back to Trade Journal
                </button>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm mb-6">
                <div className="flex flex-col md:flex-row justify-between md:items-start gap-4 border-b border-gray-100 dark:border-gray-700 pb-4 mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                            {journal.symbol}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Status: <span className="font-semibold text-gray-700 dark:text-gray-300">{journal.status}</span>
                        </p>
                    </div>

                    <div className="text-right">
                        <div className="text-sm text-gray-500 dark:text-gray-400">Total Net PnL</div>
                        <div className={`text-3xl font-bold ${pnlClass}`}>
                            {sign}₹{Math.abs(journal.pnl || 0).toLocaleString()}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Entry Timestamp</p>
                        <p className="text-md text-gray-900 dark:text-gray-200 font-semibold">{startedTime}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Exit Timestamp</p>
                        <p className="text-md text-gray-900 dark:text-gray-200 font-semibold">{closedTime}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
                {/* Orders Columns */}
                <div className="space-y-6">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            Execution breakdown
                        </h3>

                        {/* Buys */}
                        <div className="mb-6">
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 border-b border-gray-100 dark:border-gray-700 pb-1">
                                Buy Executions
                            </h4>
                            <div className="space-y-2">
                                {journal.buy_orders.map((b, idx) => (
                                    <div key={idx} className="flex flex-col p-3 rounded-md bg-gray-50 dark:bg-gray-700/50">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{b.quantity} Shares</span>
                                            <span className="text-sm font-bold text-gray-900 dark:text-gray-100">₹{b.price}</span>
                                        </div>
                                        <span className="text-xs text-gray-500 dark:text-gray-400">{new Date(b.timestamp).toLocaleString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Sells */}
                        <div>
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 border-b border-gray-100 dark:border-gray-700 pb-1">
                                Sell Executions
                            </h4>
                            <div className="space-y-2">
                                {journal.sell_orders.map((s, idx) => (
                                    <div key={idx} className="flex flex-col p-3 rounded-md bg-gray-50 dark:bg-gray-700/50">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{s.quantity} Shares</span>
                                            <span className="text-sm font-bold text-gray-900 dark:text-gray-100">₹{s.price}</span>
                                        </div>
                                        <span className="text-xs text-gray-500 dark:text-gray-400">{new Date(s.timestamp).toLocaleString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* AI Summary Sidebar */}
                <div className="space-y-6">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col h-full">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Machine Learning Evaluation
                            </h3>
                            <div className="flex items-center">
                                <span className={`text-xs px-2 py-1 font-bold rounded-full ${aiColorClass} border`}>
                                    {xai?.rating || "Pending"}
                                </span>
                            </div>
                        </div>

                        {xai ? (
                            <div className={`flex-1 rounded-lg p-5 leading-relaxed tracking-wide ${aiColorClass} shadow-inner bg-opacity-40`}>
                                <p className="text-md font-medium">
                                    {xai.summary}
                                </p>
                                <p className="text-xs mt-4 opacity-75">
                                    Processed on: {new Date(xai.created_at).toLocaleString()}
                                </p>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col justify-center items-center rounded-lg p-5 bg-gray-50 dark:bg-gray-900/50 border border-dashed border-gray-300 dark:border-gray-600">
                                <span className="text-sm text-gray-500 dark:text-gray-400 mb-2 leading-relaxed text-center">
                                    No XAI engine evaluation found for this execution block.
                                </span>
                                <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                                    The summary cron job may not have processed it yet.
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
