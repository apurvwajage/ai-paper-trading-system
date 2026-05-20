import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import OrderModal from '../OrderModal';

export default function Sidebar({ watchlists = [], activeWatchlist, onWatchlistChange, onWatchlistAdded, refreshTrigger }) {
    const navigate = useNavigate();
    const { livePrices, liveData, subscribeToStock } = useSocket();
    const [stocks, setStocks] = useState([]);
    const [baselinePrices, setBaselinePrices] = useState({});
    const [loading, setLoading] = useState(false);

    // Order Modal state
    const [modalStock, setModalStock] = useState(null);
    const [modalSide, setModalSide] = useState('BUY');

    useEffect(() => {
        if (!activeWatchlist) return;

        const loadWatchlistData = async () => {
            setLoading(true);
            try {
                // Fetch the detailed list of stocks belonging to the active watchlist
                const res = await fetch(`http://localhost:3000/api/watchlists/${activeWatchlist}`, {
                    credentials: 'include' // use 'include' later for real auth
                });
                if (res.ok) {
                    const data = await res.json();
                    setStocks(data.stocks || []);
                    // Request socket subscription for these new stocks
                    data.stocks?.forEach(stock => {
                        if (stock.instrument_key) {
                            subscribeToStock(stock.instrument_key);
                        }
                    });
                }
            } catch (err) {
                console.error("Failed to load watchlist data", err);
            } finally {
                setLoading(false);
            }
        };

        loadWatchlistData();
    }, [activeWatchlist, subscribeToStock, refreshTrigger]);

    const handleCreateWatchlist = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/watchlists/create', {
                method: 'POST',
                credentials: 'include'
            });
            if (res.ok) {
                if (onWatchlistAdded) onWatchlistAdded();
            } else {
                const data = await res.json();
                alert(data.msg || "Cannot create watchlist");
            }
        } catch (err) {
            console.error("Error creating watchlist", err);
        }
    };

    const handleDeleteWatchlist = async () => {
        if (!activeWatchlist) return;
        if (!window.confirm("Are you sure you want to delete this watchlist?")) return;

        try {
            const res = await fetch(`http://localhost:3000/api/watchlists/${activeWatchlist}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (res.ok) {
                if (onWatchlistAdded) onWatchlistAdded(); // triggers a re-fetch of watchlists effectively
            } else {
                const data = await res.json();
                alert(data.msg || "Failed to delete watchlist");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleRemoveStock = async (symbol) => {
        if (!activeWatchlist) return;
        try {
            const res = await fetch(`http://localhost:3000/api/watchlists/${activeWatchlist}/remove/${symbol}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (res.ok) {
                // reload watchlist UI directly instead of parent
                setStocks(stocks.filter(s => s.symbol !== symbol));
            } else {
                const data = await res.json();
                alert(data.msg || "Failed to remove stock");
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col hidden md:flex">
            {/* Watchlist Header */}
            <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Marketwatch</h2>
                    <button onClick={handleDeleteWatchlist} title="Delete Watchlist" className="p-1 rounded hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/50">
                        <svg className="w-4 h-4 text-gray-500 dark:text-gray-400 hover:text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>

                {/* Watchlist Tabs */}
                <div className="flex space-x-1 mt-3 overflow-x-auto pb-1">
                    {watchlists.map((wl) => (
                        <button
                            key={wl._id}
                            onClick={() => onWatchlistChange(wl._id)}
                            className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${activeWatchlist === wl._id
                                ? 'bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                }`}
                        >
                            {wl.name || `Watchlist ${watchlists.indexOf(wl) + 1}`}
                        </button>
                    ))}
                    <button
                        onClick={handleCreateWatchlist}
                        className="px-3 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                    >
                        +
                    </button>
                </div>
            </div>

            {/* Watchlist Content */}
            <div className="flex-1 overflow-y-auto">
                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                    {loading ? (
                        <div className="p-4 text-center text-sm text-gray-500">Loading watchlist...</div>
                    ) : stocks.length === 0 ? (
                        <div className="p-4 text-center text-sm text-gray-500">
                            {watchlists.length === 0 ? 'Loading watchlists...' : 'Watchlist is empty'}
                        </div>
                    ) : (
                        stocks.map((stock, idx) => {
                            const ltp = livePrices[stock.instrument_key] || stock.latestPrice || 0;

                            // Try to get change from liveData, else fallback to baseline from API
                            const change = liveData[stock.instrument_key]?.change ?? stock.change ?? 0;
                            const changePercent = liveData[stock.instrument_key]?.changePercent ?? stock.change_percent ?? 0;
                            const colorClass = change >= 0 ? 'text-green-500' : 'text-red-500';

                            return (
                                <div key={idx} onClick={() => navigate(`/stock/${encodeURIComponent(stock.instrument_key)}`)} className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer group flex items-center justify-between transition-colors">
                                    {/* Left side: Symbol & Exchange */}
                                    <div>
                                        <div className="text-sm font-medium text-gray-900 dark:text-white hover:text-blue-500 transition-colors">
                                            {stock.symbol}
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 uppercase">
                                            {stock.instrument_key?.split('|')[0] || 'NSE_EQ'}
                                        </div>
                                    </div>

                                    {/* Right side: Prices & Actions */}
                                    <div className="text-right flex items-center gap-3 relative">
                                        <div className="hidden group-hover:flex space-x-1 border border-gray-200 dark:border-gray-600 rounded p-1 bg-white dark:bg-gray-800 shadow-sm transition-opacity opacity-0 group-hover:opacity-100 duration-200 absolute right-16 z-10">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setModalStock({ ...stock, ltp }); setModalSide('BUY'); }}
                                                className="px-2 py-1 bg-blue-500 text-white text-xs font-medium rounded hover:bg-blue-600 transition-colors"
                                            >B</button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setModalStock({ ...stock, ltp }); setModalSide('SELL'); }}
                                                className="px-2 py-1 bg-red-500 text-white text-xs font-medium rounded hover:bg-red-600 transition-colors"
                                            >S</button>
                                            <button onClick={(e) => { e.stopPropagation(); handleRemoveStock(stock.symbol); }} className="px-2 py-1 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 transition-colors" title="Remove Stock">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                            </button>
                                        </div>
                                        <div>
                                            <div className={`text-sm font-medium ${colorClass}`}>
                                                {ltp ? Number(ltp).toFixed(2) : '--'}
                                            </div>
                                            <div className={`text-xs ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                                {change >= 0 ? '+' : ''}{Number(change || 0).toFixed(2)} ({Number(changePercent || 0).toFixed(2)}%)
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Add Stock Button */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 mt-auto">
                    <button
                        onClick={() => document.getElementById('stock-search-input')?.focus()}
                        className="w-full px-3 py-2 text-sm text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-800 rounded-md hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors"
                    >
                        + Add Stock
                    </button>
                </div>
            </div>

            {/* Order Modal */}
            <OrderModal
                isOpen={!!modalStock}
                stock={modalStock}
                initialSide={modalSide}
                onClose={() => setModalStock(null)}
            />
        </div>
    );
}
