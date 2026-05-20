import React, { useState, useEffect } from 'react';

export default function Funds() {
    const [data, setData] = useState({
        funds: 0,
        transactions: []
    });
    const [loading, setLoading] = useState(true);
    const [addAmount, setAddAmount] = useState('');
    const [withdrawAmount, setWithdrawAmount] = useState('');

    const fetchFunds = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/funds', { credentials: 'include' });
            if (res.ok) {
                const json = await res.json();
                setData(json);
            } else {
                setData({ funds: 0, transactions: [] });
            }
        } catch (err) {
            console.error(err);
            setData({ funds: 0, transactions: [] });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFunds();
    }, []);

    const handleAddFunds = async () => {
        if (!addAmount || addAmount <= 0) return;
        try {
            const res = await fetch('http://localhost:3000/api/funds/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ amount: addAmount })
            });
            if (res.ok) {
                setAddAmount('');
                fetchFunds();
            } else {
                alert('Failed to add funds');
            }
        } catch (err) {
            console.error('Error adding funds', err);
        }
    };

    const handleWithdrawFunds = async () => {
        if (!withdrawAmount || withdrawAmount <= 0) return;
        try {
            const res = await fetch('http://localhost:3000/api/funds/withdraw', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ amount: withdrawAmount })
            });
            if (res.ok) {
                setWithdrawAmount('');
                fetchFunds();
            } else {
                alert('Failed to withdraw funds. Make sure you have enough balance.');
            }
        } catch (err) {
            console.error('Error withdrawing funds', err);
        }
    };

    const availableCash = data.funds || 0;
    const transactions = data.transactions || [];

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Funds</h1>

            {/* Funds Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Available Cash</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">
                        ₹{availableCash.toLocaleString()}
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Used Margin</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">
                        ₹0
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Available Margin</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">
                        ₹{availableCash.toLocaleString()}
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Opening Balance</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">
                        ₹{availableCash.toLocaleString()}
                    </div>
                </div>
            </div>

            {/* Fund Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add Funds</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Amount</label>
                            <input
                                type="number"
                                placeholder="Enter amount"
                                value={addAmount}
                                onChange={(e) => setAddAmount(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                            />
                        </div>
                        <button
                            onClick={handleAddFunds}
                            className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 px-4 rounded-md font-medium"
                        >
                            Add Funds
                        </button>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Withdraw Funds</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Amount</label>
                            <input
                                type="number"
                                placeholder="Enter amount"
                                value={withdrawAmount}
                                onChange={(e) => setWithdrawAmount(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                            />
                        </div>
                        <button
                            onClick={handleWithdrawFunds}
                            className="w-full bg-gray-500 hover:bg-gray-600 text-white py-2 px-4 rounded-md font-medium"
                        >
                            Withdraw Funds
                        </button>
                    </div>
                </div>
            </div>

            {/* Transaction History */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Transaction History</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Amount</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Balance</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {loading ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">Loading transactions...</td>
                                </tr>
                            ) : transactions && transactions.length > 0 ? (
                                transactions.map((transaction, idx) => (
                                    <tr key={idx}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {new Date(transaction.createdAt).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {transaction.type}
                                        </td>
                                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${transaction.type === 'ADD' ? 'text-green-500' : 'text-red-500'}`}>
                                            {transaction.amount}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {transaction.balanceAfter}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">No transactions found</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
