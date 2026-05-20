import React, { useEffect, useState, useMemo } from 'react';
import { useSocket } from '../context/SocketContext';

export default function Dashboard() {
    const [dashData, setDashData] = useState(null);
    const [holdings, setHoldings] = useState([]);
    const [positions, setPositions] = useState([]);
    const [loading, setLoading] = useState(true);
    const { livePrices, liveData, subscribeToStock } = useSocket();

    useEffect(() => {
        if (subscribeToStock) {
            subscribeToStock('NSE_INDEX|Nifty 50');
            subscribeToStock('BSE_INDEX|SENSEX');
            subscribeToStock('NSE_INDEX|Nifty Bank');
        }
    }, [subscribeToStock]);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const [dashRes, holdRes, posRes] = await Promise.all([
                    fetch('http://localhost:3000/api/dashboard', { credentials: 'include' }),
                    fetch('http://localhost:3000/api/holdings', { credentials: 'include' }),
                    fetch('http://localhost:3000/api/positions', { credentials: 'include' })
                ]);

                if (dashRes.ok) setDashData(await dashRes.json());

                if (holdRes.ok) {
                    const hData = await holdRes.json();
                    setHoldings(hData.holdings || []);
                }

                if (posRes.ok) {
                    const pData = await posRes.json();
                    setPositions(pData.positions || []);
                }

            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, []);

    // Subscribe to all instruments once loaded
    useEffect(() => {
        if (subscribeToStock) {
            holdings.forEach(h => {
                if (h.instrument_key) subscribeToStock(h.instrument_key);
            });
            positions.forEach(p => {
                if (p.instrument_key) subscribeToStock(p.instrument_key);
            });
        }
    }, [holdings, positions, subscribeToStock]);

    // Dynamic Calculations using useMemo
    const { eqBuy, eqValue, posBuy, posValue, totalBuy, totalPL, eqChange, eqPercent, posChange, posPercent, totalPLPercent } = useMemo(() => {
        let eqB = 0;
        let eqV = 0;

        holdings.forEach(h => {
            const qty = h.quantity || 0;
            const avg = h.avg_price || 0;
            const ltp = livePrices[h.instrument_key] || h.latestPrice || avg;

            eqB += avg * qty;
            eqV += ltp * qty;
        });

        let posB = 0;
        let posV = 0;

        positions.forEach(p => {
            const qty = p.quantity || 0;
            const avg = p.avg_price || 0;
            const ltp = livePrices[p.instrument_key] || p.latestPrice || avg;

            posB += avg * qty;
            posV += ltp * qty;
        });

        const eChange = eqV - eqB;
        const ePercent = eqB > 0 ? (eChange / eqB) * 100 : 0;

        const pChange = posV - posB;
        const pPercent = posB > 0 ? (pChange / posB) * 100 : 0;

        const tBuy = eqB + posB;
        const tPL = eChange + pChange;
        const tPLPercent = tBuy > 0 ? (tPL / tBuy) * 100 : 0;

        return {
            eqBuy: eqB, eqValue: eqV, posBuy: posB, posValue: posV,
            totalBuy: tBuy, totalPL: tPL,
            eqChange: eChange, eqPercent: ePercent,
            posChange: pChange, posPercent: pPercent,
            totalPLPercent: tPLPercent
        };
    }, [holdings, positions, livePrices]);

    const funds = dashData?.funds ?? 0;
    const availableMargin = funds - posBuy;

    if (loading) {
        return <div className="p-6 text-gray-500">Loading dashboard data...</div>;
    }

    return (
        <div className="p-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide font-medium">
                        Equity
                    </div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
                        ₹{Number(eqValue || 0).toFixed(2)}
                    </div>
                    <div className={`text-sm mt-1 font-medium ${eqChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {eqChange >= 0 ? '+' : ''}{Number(eqChange || 0).toFixed(2)} ({Number(eqPercent || 0).toFixed(2)}%)
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide font-medium">
                        Positions
                    </div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
                        ₹{Number(posValue || 0).toFixed(2)}
                    </div>
                    <div className={`text-sm mt-1 font-medium ${posChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {posChange >= 0 ? '+' : ''}{Number(posChange || 0).toFixed(2)} ({Number(posPercent || 0).toFixed(2)}%)
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide font-medium">
                        Total P&L
                    </div>
                    <div className={`text-2xl font-bold mt-2 ${totalPL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {totalPL >= 0 ? '+' : ''}₹{Number(totalPL || 0).toFixed(2)}
                    </div>
                    <div className={`text-sm mt-1 font-medium ${totalPLPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {Number(totalPLPercent || 0).toFixed(2)}%
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide font-medium">
                        Available Margin
                    </div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
                        ₹{availableMargin.toFixed(2)}
                    </div>
                </div>
            </div>

            {/* Holdings Visualization */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                {/* Treemap Visualization */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                        Holdings (₹{eqValue.toFixed(2)})
                    </h3>
                    <div className="grid grid-cols-4 gap-2 h-48 auto-rows-fr">
                        {holdings.length === 0 ? (
                            <div className="col-span-4 flex items-center justify-center text-gray-500">No holdings available</div>
                        ) : holdings.map((h, i) => {
                            const qty = h.quantity || 0;
                            const avg = h.avg_price || 0;
                            const ltp = livePrices[h.instrument_key] || h.latestPrice || avg;
                            const value = ltp * qty;
                            const isProfit = value >= avg * qty;

                            const bgClass = isProfit ? 'bg-green-500' : 'bg-red-500';
                            const spanClass = i === 0 ? 'col-span-2 row-span-2' : 'col-span-1 row-span-1';

                            return (
                                <div key={i} className={`${spanClass} ${bgClass} rounded flex flex-col items-center justify-center text-white text-xs font-medium hover:opacity-80 transition-opacity`}>
                                    <div className="text-center px-1 truncate w-full">
                                        <div className="truncate font-bold">{h.symbol || h.instrument_key.split('|')[1]}</div>
                                        <div className="text-[10px] sm:text-xs">₹{value.toFixed(2)}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* P&L Chart */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm overflow-y-auto max-h-[300px]">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                        P&L Breakdown
                    </h3>

                    {(() => {
                        const profitable = holdings.filter(h => {
                            const ltp = livePrices[h.instrument_key] || h.latestPrice || h.avg_price || 0;
                            return (ltp * h.quantity) >= (h.avg_price * h.quantity);
                        });
                        const lossMaking = holdings.filter(h => {
                            const ltp = livePrices[h.instrument_key] || h.latestPrice || h.avg_price || 0;
                            return (ltp * h.quantity) < (h.avg_price * h.quantity);
                        });

                        const calcPnL = (arr) => arr.reduce((acc, h) => {
                            const ltp = livePrices[h.instrument_key] || h.latestPrice || h.avg_price || 0;
                            return acc + ((ltp - h.avg_price) * h.quantity);
                        }, 0);

                        const profVal = calcPnL(profitable);
                        const lossVal = calcPnL(lossMaking);

                        return (
                            <>
                                {/* Profitable Section */}
                                <div className="mb-6">
                                    <div className="flex justify-between items-center mb-3">
                                        <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">Profitable ({profitable.length})</span>
                                        <span className="text-sm font-bold text-green-500">+₹{profVal.toFixed(2)}</span>
                                    </div>
                                    <div className="space-y-3">
                                        {profitable.map((h, i) => {
                                            const pl = ((livePrices[h.instrument_key] || h.latestPrice || h.avg_price) - h.avg_price) * h.quantity;
                                            const maxProf = Math.max(...profitable.map(x => ((livePrices[x.instrument_key] || x.latestPrice || x.avg_price) - x.avg_price) * x.quantity));
                                            const width = maxProf > 0 ? Math.max((pl / maxProf) * 100, 10) : 10;

                                            return (
                                                <div key={i} className="flex items-center">
                                                    <div className="w-2 h-2 bg-green-500 rounded-full mr-3 shrink-0"></div>
                                                    <div className="flex-1 bg-green-100 dark:bg-green-900/50 h-2.5 rounded-full overflow-hidden">
                                                        <div className="bg-green-500 h-full rounded-full" style={{ width: `${width}%` }}></div>
                                                    </div>
                                                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 ml-3 w-16 truncate text-right">
                                                        {h.symbol || h.instrument_key.split('|')[1]}
                                                    </span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>

                                {/* Loss Making Section */}
                                {lossMaking.length > 0 && (
                                    <div>
                                        <div className="flex justify-between items-center mb-3">
                                            <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">Loss making ({lossMaking.length})</span>
                                            <span className="text-sm font-bold text-red-500">-₹{Math.abs(lossVal).toFixed(2)}</span>
                                        </div>
                                        <div className="space-y-3">
                                            {lossMaking.map((h, i) => {
                                                const pl = ((livePrices[h.instrument_key] || h.latestPrice || h.avg_price) - h.avg_price) * h.quantity;
                                                const minLoss = Math.min(...lossMaking.map(x => ((livePrices[x.instrument_key] || x.latestPrice || x.avg_price) - x.avg_price) * x.quantity));
                                                const width = minLoss < 0 ? Math.max((pl / minLoss) * 100, 10) : 10;

                                                return (
                                                    <div key={i} className="flex items-center">
                                                        <div className="w-2 h-2 bg-red-500 rounded-full mr-3 shrink-0"></div>
                                                        <div className="flex-1 bg-red-100 dark:bg-red-900/50 h-2.5 rounded-full overflow-hidden">
                                                            <div className="bg-red-500 h-full rounded-full" style={{ width: `${width}%` }}></div>
                                                        </div>
                                                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 ml-3 w-16 truncate text-right">
                                                            {h.symbol || h.instrument_key.split('|')[1]}
                                                        </span>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )}
                            </>
                        );
                    })()}
                </div>
            </div>

            {/* Market Indices Placeholder */}
            <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">
                    Market Overview
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* NIFTY 50 */}
                    <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-100 dark:border-gray-800">
                        <div>
                            <div className="text-base font-bold text-gray-900 dark:text-white">NIFTY 50</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">NSE</div>
                        </div>
                        <div className="text-right">
                            {(() => {
                                const ltp = livePrices['NSE_INDEX|Nifty 50'] ?? dashData?.indices?.['NSE_INDEX|Nifty 50']?.last_price;
                                const change = liveData?.['NSE_INDEX|Nifty 50']?.change ?? dashData?.indices?.['NSE_INDEX|Nifty 50']?.change;
                                const changePercent = liveData?.['NSE_INDEX|Nifty 50']?.changePercent ?? dashData?.indices?.['NSE_INDEX|Nifty 50']?.change_percent;

                                return ltp ? (
                                    <>
                                        <div className="text-lg font-bold text-gray-900 dark:text-white">₹{Number(ltp).toFixed(2)}</div>
                                        {change !== undefined && (
                                            <div className={`text-xs mt-1 font-medium ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {change >= 0 ? '+' : ''}{Number(change).toFixed(2)} ({Number(changePercent).toFixed(2)}%)
                                            </div>
                                        )}
                                    </>
                                ) : <div className="text-lg font-bold text-gray-900 dark:text-white">N/A</div>;
                            })()}
                        </div>
                    </div>
                    {/* SENSEX */}
                    <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-100 dark:border-gray-800">
                        <div>
                            <div className="text-base font-bold text-gray-900 dark:text-white">SENSEX</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">BSE</div>
                        </div>
                        <div className="text-right">
                            {(() => {
                                const ltp = livePrices['BSE_INDEX|SENSEX'] ?? dashData?.indices?.['BSE_INDEX|SENSEX']?.last_price;
                                const change = liveData?.['BSE_INDEX|SENSEX']?.change ?? dashData?.indices?.['BSE_INDEX|SENSEX']?.change;
                                const changePercent = liveData?.['BSE_INDEX|SENSEX']?.changePercent ?? dashData?.indices?.['BSE_INDEX|SENSEX']?.change_percent;

                                return ltp ? (
                                    <>
                                        <div className="text-lg font-bold text-gray-900 dark:text-white">₹{Number(ltp).toFixed(2)}</div>
                                        {change !== undefined && (
                                            <div className={`text-xs mt-1 font-medium ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {change >= 0 ? '+' : ''}{Number(change).toFixed(2)} ({Number(changePercent).toFixed(2)}%)
                                            </div>
                                        )}
                                    </>
                                ) : <div className="text-lg font-bold text-gray-900 dark:text-white">N/A</div>;
                            })()}
                        </div>
                    </div>
                    {/* BANK NIFTY */}
                    <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-100 dark:border-gray-800">
                        <div>
                            <div className="text-base font-bold text-gray-900 dark:text-white">BANK NIFTY</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">NSE</div>
                        </div>
                        <div className="text-right">
                            {(() => {
                                const ltp = livePrices['NSE_INDEX|Nifty Bank'] ?? dashData?.indices?.['NSE_INDEX|Nifty Bank']?.last_price;
                                const change = liveData?.['NSE_INDEX|Nifty Bank']?.change ?? dashData?.indices?.['NSE_INDEX|Nifty Bank']?.change;
                                const changePercent = liveData?.['NSE_INDEX|Nifty Bank']?.changePercent ?? dashData?.indices?.['NSE_INDEX|Nifty Bank']?.change_percent;

                                return ltp ? (
                                    <>
                                        <div className="text-lg font-bold text-gray-900 dark:text-white">₹{Number(ltp).toFixed(2)}</div>
                                        {change !== undefined && (
                                            <div className={`text-xs mt-1 font-medium ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {change >= 0 ? '+' : ''}{Number(change).toFixed(2)} ({Number(changePercent).toFixed(2)}%)
                                            </div>
                                        )}
                                    </>
                                ) : <div className="text-lg font-bold text-gray-900 dark:text-white">N/A</div>;
                            })()}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
