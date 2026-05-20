import React, { useState, useEffect, useMemo } from 'react';
import { useSocket } from '../context/SocketContext';
import OrderModal from '../components/OrderModal';

export default function Positions() {
    const { livePrices, subscribeToStock } = useSocket();
    const [data, setData] = useState({
        positions: [],
        summary: { current_price: 0, buy_price: 0, percent_change: 0, funds: 0 }
    });
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('Net');
    const [modalOpen, setModalOpen] = useState(false);
    const [modalSide, setModalSide] = useState("BUY");
    const [selectedStock, setSelectedStock] = useState(null);

    const openOrderModal = (pos, side) => {
        const latestPrice = livePrices[pos.instrument_key] || pos.latestPrice || pos.avg_price;
        setSelectedStock({
            symbol: pos.symbol,
            instrument_key: pos.instrument_key,
            ltp: latestPrice
        });
        setModalSide(side);
        setModalOpen(true);
    };

    const fetchPositions = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/positions', { credentials: 'include' });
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

    useEffect(() => {
        fetchPositions();
    }, []);

    const handleExitPosition = async (pos) => {
        if (!window.confirm(`Are you sure you want to exit ${pos.symbol}?`)) return;
        try {
            const side = pos.quantity > 0 ? 'SELL' : 'BUY';
            const qty = Math.abs(pos.quantity);
            const orderForm = {
                symbol: pos.symbol,
                instrument_key: pos.instrument_key,
                quantity: qty,
                side: side,
                order_type: 'MARKET',
                limit_price: ''
            };
            const res = await fetch('http://localhost:3000/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(orderForm)
            });
            if (res.ok) {
                fetchPositions();
            } else {
                alert('Failed to exit position');
            }
        } catch (err) {
            console.error('Error exiting position', err);
        }
    };

    const positions = data.positions || [];
    const funds = data.summary?.funds || 0;

    useEffect(() => {
        if (positions.length > 0) {
            positions.forEach(p => {
                if (p.instrument_key) subscribeToStock(p.instrument_key);
            });
        }
    }, [positions, subscribeToStock]);

    const { buy_price, current_price, total_pl, percent_change, available_margin } = useMemo(() => {
        let bp = 0;
        let cp = 0;

        positions.forEach(p => {
            bp += p.avg_price * p.quantity;
            const ltp = livePrices[p.instrument_key] || p.latestPrice || p.avg_price;
            cp += ltp * p.quantity;
        });

        const tpl = cp - bp;
        const pc = bp > 0 ? (tpl / bp) * 100 : 0;
        const am = funds - bp;

        return { buy_price: bp, current_price: cp, total_pl: tpl, percent_change: pc, available_margin: am };
    }, [positions, livePrices, funds]);

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Positions</h1>

            {/* Positions Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Day's P&L</div>
                    <div className={`text-lg font-semibold mt-1 ${total_pl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {total_pl >= 0 ? '+' : ''}₹{total_pl.toFixed(2)}
                    </div>
                    <div className={`text-xs mt-1 ${percent_change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {percent_change.toFixed(2)}%
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total P&L</div>
                    <div className={`text-lg font-semibold mt-1 ${total_pl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {total_pl >= 0 ? '+' : ''}₹{total_pl.toFixed(2)}
                    </div>
                    <div className={`text-xs mt-1 ${percent_change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {percent_change.toFixed(2)}%
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Used Margin</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">₹{buy_price.toFixed(2)}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">Available: ₹{available_margin.toFixed(2)}</div>
                </div>
            </div>

            {/* Position Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-6">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex space-x-4">
                        {['Net', 'Day'].map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-4 py-2 text-sm font-medium rounded ${filter === f
                                    ? 'bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300'
                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                    }`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Positions Table */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Symbol</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Quantity</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Avg. Price</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">LTP</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">P&L</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Change</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Value</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">Loading positions...</td>
                                </tr>
                            ) : positions.length > 0 ? (
                                positions.map((pos, idx) => {
                                    const latestPrice = livePrices[pos.instrument_key] || pos.latestPrice || pos.avg_price;
                                    const pl = (latestPrice - pos.avg_price) * pos.quantity;
                                    const change = pos.avg_price > 0 ? ((latestPrice - pos.avg_price) / pos.avg_price) * 100 : 0;
                                    const value = latestPrice * pos.quantity;

                                    return (
                                        <tr key={idx}>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{pos.symbol}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{pos.quantity}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">₹{pos.avg_price}</td>
                                            <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${livePrices[pos.instrument_key] && livePrices[pos.instrument_key] > pos.latestPrice ? 'text-green-500' : livePrices[pos.instrument_key] && livePrices[pos.instrument_key] < pos.latestPrice ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                                                ₹{latestPrice.toFixed(2)}
                                            </td>
                                            <td className={`px-6 py-4 whitespace-nowrap text-sm ${pl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                ₹{pl.toFixed(2)}
                                            </td>
                                            <td className={`px-6 py-4 whitespace-nowrap text-sm ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {change >= 0 ? '+' : ''}{change.toFixed(2)}%
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                ₹{value.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                                <button onClick={() => openOrderModal(pos, "BUY")} className="bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-900/50 px-3 py-1 rounded">Buy</button>
                                                <button onClick={() => openOrderModal(pos, "SELL")} className="bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 px-3 py-1 rounded">Sell</button>
                                                <button
                                                    onClick={() => handleExitPosition(pos)}
                                                    className="bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 px-3 py-1 rounded"
                                                >
                                                    Exit
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="8" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">No positions found</td>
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
