import React, { useState, useEffect } from 'react';

export default function OrderModal({ isOpen, onClose, stock, initialSide = 'BUY' }) {
    const [orderForm, setOrderForm] = useState({
        quantity: '1',
        side: initialSide,
        order_type: 'MARKET',
        limit_price: ''
    });

    useEffect(() => {
        setOrderForm(prev => ({ ...prev, side: initialSide }));
    }, [initialSide]);

    if (!isOpen || !stock) return null;

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('http://localhost:3000/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    symbol: stock.symbol,
                    instrument_key: stock.instrument_key,
                    quantity: orderForm.quantity,
                    side: orderForm.side,
                    order_type: orderForm.order_type,
                    limit_price: orderForm.limit_price
                })
            });
            if (res.ok) {
                // Success
                onClose();
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to place order');
            }
        } catch (err) {
            console.error('Error placing order', err);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-md p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center mb-4 border-b pb-3 border-gray-200 dark:border-gray-700">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white uppercase">{stock.symbol}</h2>
                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
                            {stock.instrument_key} &middot; LTP: <span className="text-gray-900 dark:text-white">₹{stock.ltp ? Number(stock.ltp).toFixed(2) : '--'}</span>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                {/* Mode Toggles */}
                <div className="flex space-x-2 mb-5">
                    <button type="button" onClick={() => setOrderForm({ ...orderForm, side: 'BUY' })} className={`flex-1 py-2 font-bold rounded-md transition-colors ${orderForm.side === 'BUY' ? 'bg-blue-600 text-white shadow-sm' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'}`}>BUY</button>
                    <button type="button" onClick={() => setOrderForm({ ...orderForm, side: 'SELL' })} className={`flex-1 py-2 font-bold rounded-md transition-colors ${orderForm.side === 'SELL' ? 'bg-red-600 text-white shadow-sm' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'}`}>SELL</button>
                </div>
                <form onSubmit={handlePlaceOrder}>
                    <div className="flex space-x-4 mb-4">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Quantity</label>
                            <input type="number" required value={orderForm.quantity} onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })} className="w-full px-3 py-2.5 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none" min="1" />
                        </div>
                    </div>
                    <div className="flex space-x-4 mb-6">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Order Type</label>
                            <select value={orderForm.order_type} onChange={(e) => setOrderForm({ ...orderForm, order_type: e.target.value })} className="w-full px-3 py-2.5 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none">
                                <option value="MARKET">MARKET</option>
                                <option value="LIMIT">LIMIT</option>
                            </select>
                        </div>
                        {orderForm.order_type === 'LIMIT' && (
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Limit Price</label>
                                <input type="number" step="0.05" required value={orderForm.limit_price} onChange={(e) => setOrderForm({ ...orderForm, limit_price: e.target.value })} className="w-full px-3 py-2.5 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none" />
                            </div>
                        )}
                    </div>

                    <div className="flex justify-between items-center mb-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Est. Margin required</span>
                        <span className="text-xl font-bold text-gray-900 dark:text-white">
                            ₹{orderForm.order_type === 'LIMIT' && orderForm.limit_price ? (orderForm.limit_price * orderForm.quantity).toFixed(2) : (stock.ltp * orderForm.quantity || 0).toFixed(2)}
                        </span>
                    </div>

                    <button type="submit" className={`w-full font-bold py-3.5 rounded-md text-white transition-colors flex justify-center items-center gap-2 ${orderForm.side === 'BUY' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'}`}>
                        {orderForm.side === 'BUY' ? 'Buy' : 'Sell'} {stock.symbol}
                    </button>
                </form>
            </div>
        </div>
    );
}
