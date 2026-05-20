import React, { useState, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';

export default function MainLayout() {
    const { user } = useAuth();
    const [watchlists, setWatchlists] = useState([]);
    const [activeWatchlist, setActiveWatchlist] = useState(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const fetchWatchlists = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/watchlists', { credentials: 'include' }); // change 'omit' to 'include' in production
            if (res.ok) {
                const data = await res.json();
                if (data.watchlists) {
                    setWatchlists(data.watchlists);
                    if (data.watchlists.length > 0 && !activeWatchlist) {
                        setActiveWatchlist(data.watchlists[0]._id);
                    }
                }
            }
        } catch (err) {
            console.error("Error fetching watchlists", err);
        }
    };

    const triggerRefresh = () => {
        fetchWatchlists();
        setRefreshTrigger(prev => prev + 1);
    };

    useEffect(() => {
        fetchWatchlists();
    }, []);

    return (
        <div className="flex flex-col h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
            <Header
                user={user}
                activeWatchlist={activeWatchlist}
                onStockAdded={triggerRefresh}
            />

            <div className="flex flex-1 overflow-hidden">
                {/* Left Sidebar */}
                <Sidebar
                    watchlists={watchlists}
                    activeWatchlist={activeWatchlist}
                    onWatchlistChange={setActiveWatchlist}
                    onWatchlistAdded={triggerRefresh}
                    refreshTrigger={refreshTrigger}
                />

                {/* Right Content Area */}
                <div className="flex-1 overflow-y-auto flex flex-col">
                    {/* Navigation Tabs */}
                    <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3 shrink-0">
                        <div className="flex space-x-8">
                            <NavLink
                                to="/dashboard"
                                end
                                className={({ isActive }) =>
                                    `font-medium pb-3 ${isActive
                                        ? 'text-orange-600 dark:text-orange-400 border-b-2 border-orange-600 dark:border-orange-400'
                                        : 'text-gray-600 dark:text-gray-300 hover:text-orange-600 dark:hover:text-orange-400 border-b-2 border-transparent'
                                    }`
                                }
                            >
                                Dashboard
                            </NavLink>
                            <NavLink
                                to="/orders"
                                className={({ isActive }) =>
                                    `pb-3 ${isActive
                                        ? 'text-orange-600 dark:text-orange-400 border-b-2 border-orange-600 dark:border-orange-400 font-medium'
                                        : 'text-gray-600 dark:text-gray-300 hover:text-orange-600 dark:hover:text-orange-400 border-b-2 border-transparent'
                                    }`
                                }
                            >
                                Orders
                            </NavLink>
                            <NavLink
                                to="/holdings"
                                className={({ isActive }) =>
                                    `pb-3 ${isActive
                                        ? 'text-orange-600 dark:text-orange-400 border-b-2 border-orange-600 dark:border-orange-400 font-medium'
                                        : 'text-gray-600 dark:text-gray-300 hover:text-orange-600 dark:hover:text-orange-400 border-b-2 border-transparent'
                                    }`
                                }
                            >
                                Holdings
                            </NavLink>
                            <NavLink
                                to="/positions"
                                className={({ isActive }) =>
                                    `pb-3 ${isActive
                                        ? 'text-orange-600 dark:text-orange-400 border-b-2 border-orange-600 dark:border-orange-400 font-medium'
                                        : 'text-gray-600 dark:text-gray-300 hover:text-orange-600 dark:hover:text-orange-400 border-b-2 border-transparent'
                                    }`
                                }
                            >
                                Positions
                            </NavLink>
                            <NavLink
                                to="/funds"
                                className={({ isActive }) =>
                                    `pb-3 ${isActive
                                        ? 'text-orange-600 dark:text-orange-400 border-b-2 border-orange-600 dark:border-orange-400 font-medium'
                                        : 'text-gray-600 dark:text-gray-300 hover:text-orange-600 dark:hover:text-orange-400 border-b-2 border-transparent'
                                    }`
                                }
                            >
                                Funds
                            </NavLink>
                            <NavLink
                                to="/trade-journal"
                                className={({ isActive }) =>
                                    `pb-3 ${isActive
                                        ? 'text-orange-600 dark:text-orange-400 border-b-2 border-orange-600 dark:border-orange-400 font-medium'
                                        : 'text-gray-600 dark:text-gray-300 hover:text-orange-600 dark:hover:text-orange-400 border-b-2 border-transparent'
                                    }`
                                }
                            >
                                Trade Journal
                            </NavLink>
                        </div>
                    </div>

                    {/* The specific page content renders here */}
                    <div className="flex-1 overflow-y-auto">
                        <Outlet />
                    </div>
                </div>
            </div>
        </div>
    );
}
