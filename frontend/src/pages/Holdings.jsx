import React, { useState, useEffect, useMemo } from 'react';
import { useSocket } from '../context/SocketContext';
import OrderModal from '../components/OrderModal';

export default function Holdings() {
    const { livePrices, subscribeToStock } = useSocket();
    const [data, setData] = useState({
        holdings: [],
        summary: { buy_price: 0, current_price: 0, percent_change: 0 }
    });
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [modalSide, setModalSide] = useState("BUY");
    const [selectedStock, setSelectedStock] = useState(null);

    const openOrderModal = (holding, side) => {
        const ltp = livePrices[holding.instrument_key] || holding.latestPrice || holding.avg_price;
        setSelectedStock({
            symbol: holding.symbol,
            instrument_key: holding.instrument_key,
            ltp: ltp
        });
        setModalSide(side);
        setModalOpen(true);
    };

    useEffect(() => {
        const fetchHoldings = async () => {
            try {
                const res = await fetch('http://localhost:3000/api/holdings', { credentials: 'include' });
                if (res.ok) {
                    const json = await res.json();
                    setData(json);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchHoldings();
    }, []);

    const holdings = data.holdings || [];

    // As items load, request WebSocket subscription
    useEffect(() => {
        if (holdings.length > 0) {
            holdings.forEach(h => {
                if (h.instrument_key) subscribeToStock(h.instrument_key);
            });
        }
    }, [holdings, subscribeToStock]);

    // Calculate real-time totals using useMemo
    const { buy_price, current_price, total_pl, percent_change } = useMemo(() => {
        let bp = 0;
        let cp = 0;
        holdings.forEach(h => {
            bp += h.avg_price * h.quantity;
            const ltp = livePrices[h.instrument_key] || h.latestPrice || h.avg_price;
            cp += ltp * h.quantity;
        });
        const tpl = cp - bp;
        const pc = bp > 0 ? (tpl / bp) * 100 : 0;
        return { buy_price: bp, current_price: cp, total_pl: tpl, percent_change: pc };
    }, [holdings, livePrices]);

    // Day's P&L is mocked in EJS as +3,245
    const day_pl = 3245;
    const day_percent = 0.72;

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Holdings</h1>

            {/* Holdings Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total Investment</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">₹{buy_price.toFixed(2)}</div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Current Value</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">₹{current_price.toFixed(2)}</div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total P&L</div>
                    <div className={`text-lg font-semibold mt-1 ${total_pl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {total_pl >= 0 ? '+' : ''}₹{total_pl.toFixed(2)}
                    </div>
                    <div className={`text-xs mt-1 ${percent_change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {percent_change >= 0 ? '+' : ''}{percent_change.toFixed(2)}%
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Day's P&L</div>
                    <div className={`text-lg font-semibold mt-1 ${day_pl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {day_pl >= 0 ? '+' : ''}₹{day_pl.toFixed(2)}
                    </div>
                    <div className={`text-xs mt-1 ${day_percent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {day_percent >= 0 ? '+' : ''}{day_percent.toFixed(2)}%
                    </div>
                </div>
            </div>

            {/* Holdings Table */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Instrument</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Qty</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Avg Cost</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">LTP</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Current Value</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">P&L</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Net Chg</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">Loading holdings...</td>
                                </tr>
                            ) : holdings.length > 0 ? (
                                holdings.map((holding, idx) => {
                                    const ltp = livePrices[holding.instrument_key] || holding.latestPrice || holding.avg_price;
                                    const currentVal = ltp * holding.quantity;
                                    const itemPL = currentVal - (holding.avg_price * holding.quantity);
                                    const itemNetChg = holding.avg_price > 0 ? (itemPL / (holding.avg_price * holding.quantity)) * 100 : 0;

                                    return (
                                        <tr key={idx}>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                                                {holding.symbol}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                {holding.quantity}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                ₹{holding.avg_price}
                                            </td>
                                            <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${livePrices[holding.instrument_key] && livePrices[holding.instrument_key] > holding.latestPrice ? 'text-green-500' : livePrices[holding.instrument_key] && livePrices[holding.instrument_key] < holding.latestPrice ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                                                ₹{ltp.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                ₹{currentVal.toFixed(2)}
                                            </td>
                                            <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${itemPL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {itemPL >= 0 ? '+' : ''}₹{itemPL.toFixed(2)}
                                            </td>
                                            <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${itemNetChg >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {itemNetChg >= 0 ? '+' : ''}{itemNetChg.toFixed(2)}%
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                                <button onClick={() => openOrderModal(holding, "BUY")} className="bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-900/50 px-3 py-1 rounded">Buy</button>
                                                <button onClick={() => openOrderModal(holding, "SELL")} className="bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 px-3 py-1 rounded">Sell</button>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="8" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">No holdings found</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {modalOpen && selectedStock && (
                <OrderModal
                    isOpen={modalOpen}
                    onClose={() => setModalOpen(false)}
                    stock={selectedStock}
                    initialSide={modalSide}
                />
            )}
        </div>
    );
}
