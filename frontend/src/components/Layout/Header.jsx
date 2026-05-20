import React, { useState, useEffect, useRef } from 'react';

export default function Header({ user, activeWatchlist, onStockAdded }) {
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        // Check initial theme from localStorage or system preference
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            setIsDark(true);
            document.documentElement.classList.add('dark');
        } else {
            setIsDark(false);
            document.documentElement.classList.remove('dark');
        }
    }, []);

    const toggleTheme = () => {
        if (isDark) {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
            setIsDark(false);
        } else {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
            setIsDark(true);
        }
    };

    // --- Search Functionality ---
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const searchRef = useRef(null);

    useEffect(() => {
        const delaySearch = setTimeout(async () => {
            if (searchQuery.trim().length === 0) {
                setSearchResults([]);
                return;
            }
            setIsSearching(true);
            try {
                const res = await fetch('http://localhost:3000/api/search', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ query: searchQuery, searchInstruments: [] })
                });
                if (res.ok) {
                    const data = await res.json();
                    setSearchResults(data);
                }
            } catch (err) {
                console.error("Search error", err);
            } finally {
                setIsSearching(false);
            }
        }, 400); // 400ms debounce
        return () => clearTimeout(delaySearch);
    }, [searchQuery]);

    // Close search dropdown if clicked outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setSearchResults([]);
                setSearchQuery('');
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleAddStock = async (stock) => {
        if (!activeWatchlist) {
            alert('No active watchlist selected!');
            return;
        }
        try {
            const res = await fetch(`http://localhost:3000/api/watchlists/${activeWatchlist}/add/${stock.trading_symbol || stock.symbol}/${stock.instrument_key}`, {
                credentials: 'include'
            });
            if (res.ok) {
                setSearchResults([]);
                setSearchQuery('');
                if (onStockAdded) onStockAdded();
            } else {
                const errorData = await res.json();
                alert(errorData.msg || 'Failed to add stock');
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-8">
                    <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-transparent rounded flex items-center justify-center">
                            <svg className="w-5 h-5 text-gray-900 dark:text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"></path>
                            </svg>
                        </div>
                        <span className="font-semibold text-gray-900 dark:text-white text-lg">TradeMentor</span>
                    </div>

                    {/* Search Bar */}
                    <div className="hidden md:block" ref={searchRef}>
                        <div className="relative">
                            <input
                                id="stock-search-input"
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search"
                                className="w-80 px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            />
                            {isSearching ? (
                                <div className="absolute right-3 top-2.5 w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <svg
                                    className="absolute right-3 top-2.5 w-4 h-4 text-gray-400"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                                </svg>
                            )}
                        </div>

                        {/* Search Results Dropdown */}
                        {searchResults.length > 0 && (
                            <div className="absolute z-50 mt-1 w-80 bg-white dark:bg-gray-800 rounded-md shadow-lg border border-gray-200 dark:border-gray-700 max-h-96 overflow-y-auto">
                                <ul className="py-1">
                                    {searchResults.map((result, idx) => (
                                        <li key={idx} className="px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex justify-between items-center group border-b border-gray-100 dark:border-gray-700 last:border-0">
                                            <div>
                                                <div className="text-sm font-semibold text-gray-900 dark:text-white">{result.trading_symbol || result.name}</div>
                                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{result.name} &bull; {result.segment}</div>
                                            </div>
                                            <div className="flex items-center space-x-3">
                                                {result.last_price ? (
                                                    <span className="text-sm font-bold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-800 px-2.5 py-1 rounded">
                                                        ₹{result.last_price.toFixed(2)}
                                                    </span>
                                                ) : null}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleAddStock(result);
                                                    }}
                                                    className="bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 hover:bg-orange-500 hover:text-white dark:hover:bg-orange-500 dark:hover:text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200"
                                                    title="Add to Watchlist"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path>
                                                    </svg>
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center space-x-4">
                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                        {isDark ? (
                            <svg className="w-5 h-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd"></path>
                            </svg>
                        ) : (
                            <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"></path>
                            </svg>
                        )}
                    </button>

                    {/* User Profile */}
                    <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                {user ? user.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U'}
                            </span>
                        </div>
                        <span className="hidden md:block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {user ? user.split(' ')[0] : 'User'}
                        </span>
                    </div>
                </div>
            </div>
        </header>
    );
}
