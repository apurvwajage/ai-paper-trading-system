import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function TradeJournal() {
    const navigate = useNavigate();
    const [trades, setTrades] = useState([]);
    const [summary, setSummary] = useState({
        totalTradesThisMonth: 0,
        winRate: "0%",
        winLossRatio: "0 wins / 0 losses",
        avgPnL: 0,
        avgReturn: "0%",
        xaiScore: "-",
        xaiScoreLabel: "Calculating..."
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTrades = async () => {
            try {
                // Hitting a mock API or the actual backend if implemented
                const res = await fetch('http://localhost:3000/api/trade-journal', { credentials: 'include' });
                if (res.ok) {
                    const json = await res.json();
                    setTrades(json.trades || []);
                    if (json.summary) setSummary(json.summary);
                } else {
                    // Provide some fallback mock data for visually matching EJS
                    setTrades([
                        { id: 1, date: 'Jan 15, 2026', symbol: 'RELIANCE', action: 'BUY → SELL', quantity: 50, price: '₹2,420 → ₹2,456', pnl: 1800, analysis: 'EXCELLENT', aiScoreClass: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
                    ]);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchTrades();
    }, []);

    const { totalTradesThisMonth, winRate, winLossRatio, avgPnL, avgReturn, xaiScore, xaiScoreLabel } = summary;

    return (
        <div className="p-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total Trades</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">{totalTradesThisMonth}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">This month</div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Win Rate</div>
                    <div className="text-lg font-semibold text-green-500 mt-1">{winRate}</div>
                    <div className="text-xs text-green-500 mt-1">{winLossRatio}</div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Avg P&L per Trade</div>
                    <div className={`text-lg font-semibold mt-1 ${avgPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {avgPnL >= 0 ? '+' : ''}₹{avgPnL.toLocaleString()}
                    </div>
                    <div className="text-xs text-green-500 mt-1">{avgReturn}</div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">XAI Score</div>
                    <div className="text-lg font-semibold text-yellow-600 dark:text-yellow-400 mt-1">{xaiScore}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{xaiScoreLabel}</div>
                </div>
            </div>

            {/* Trade History with AI Analysis */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Trade History & AI Analysis</h3>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Symbol</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Action</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Qty</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Price</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">P&L</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">XAI Analysis</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">Loading trades...</td>
                                </tr>
                            ) : trades.length > 0 ? (
                                trades.map((trade) => (
                                    <tr key={trade.id || Math.random()} className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors" onClick={() => navigate(`/trade-journal/${trade.id}`)}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{trade.date}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{trade.symbol}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{trade.action}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{trade.quantity}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{trade.price}</td>
                                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${trade.pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                            {trade.pnl >= 0 ? '+' : ''}₹{Math.abs(trade.pnl)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${trade.aiScoreClass || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'}`}>
                                                {trade.analysis}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="7" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">No trades found</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
