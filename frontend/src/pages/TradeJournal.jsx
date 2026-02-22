import React, { useState, useEffect } from 'react';

export default function TradeJournal() {
    const [trades, setTrades] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTrades = async () => {
            try {
                // Hitting a mock API or the actual backend if implemented
                const res = await fetch('http://localhost:3000/api/trade-journal', { credentials: 'include' });
                if (res.ok) {
                    const json = await res.json();
                    setTrades(json.trades || []);
                } else {
                    // Provide some fallback mock data for visually matching EJS
                    setTrades([
                        { id: 1, date: 'Jan 15, 2026', symbol: 'RELIANCE', action: 'BUY → SELL', quantity: 50, price: '₹2,420 → ₹2,456', pnl: 1800, analysis: 'Good Trade', aiScoreClass: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
                        { id: 2, date: 'Jan 14, 2026', symbol: 'TCS', action: 'BUY → SELL', quantity: 25, price: '₹3,280 → ₹3,234', pnl: -1150, analysis: 'Poor Timing', aiScoreClass: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' },
                        { id: 3, date: 'Jan 13, 2026', symbol: 'INFY', action: 'BUY → SELL', quantity: 75, price: '₹1,555 → ₹1,567', pnl: 900, analysis: 'Risky Entry', aiScoreClass: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' },
                        { id: 4, date: 'Jan 12, 2026', symbol: 'HDFC BANK', action: 'BUY → SELL', quantity: 40, price: '₹1,670 → ₹1,679', pnl: 360, analysis: 'Excellent', aiScoreClass: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
                        { id: 5, date: 'Jan 11, 2026', symbol: 'ITC', action: 'BUY → SELL', quantity: 200, price: '₹459 → ₹456', pnl: -600, analysis: 'Bad Entry', aiScoreClass: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' }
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

    const totalTradesThisMonth = 47;
    const winRate = "68.1%";
    const winLossRatio = "32 wins / 15 losses";
    const avgPnL = 1247;
    const avgReturn = "+2.3% avg return";
    const xaiScore = "B+";
    const xaiScoreLabel = "Good performance";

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
                                    <tr key={trade.id || Math.random()} className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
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
