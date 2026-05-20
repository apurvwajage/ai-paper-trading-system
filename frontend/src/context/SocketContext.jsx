import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);
    const [livePrices, setLivePrices] = useState({});
    const [liveData, setLiveData] = useState({}); // New state for full object

    useEffect(() => {
        // Connect to the backend server
        const newSocket = io('http://localhost:3000', {
            withCredentials: true
        });
        setSocket(newSocket);

        // Listen for connection
        newSocket.on('connect', () => {
            console.log('Connected to WebSocket server:', newSocket.id);
        });

        const handleTick = (tick) => {
            if (tick && tick.instrumentKey) {
                const ltp = tick.lastTradedPrice || tick.ltp || tick.price;
                const cp = tick.closingPrice || ltp; // Fallback to ltp if cp is missing
                const change = ltp - cp;
                const changePercent = cp > 0 ? (change / cp) * 100 : 0;

                setLivePrices(prev => ({
                    ...prev,
                    [tick.instrumentKey]: ltp
                }));

                setLiveData(prev => ({
                    ...prev,
                    [tick.instrumentKey]: {
                        ltp,
                        cp,
                        change,
                        changePercent,
                        volume: tick.volume?.low || null,
                        oi: tick.oi || null,
                        depth: tick.depth || null
                    }
                }));
            }
        };

        newSocket.on('priceUpdate', handleTick);
        newSocket.on('marketUpdate', handleTick);

        // Cleanup on unmount
        return () => {
            newSocket.disconnect();
        };
    }, []);

    // Helper to request a subscription if needed
    const subscribeToStock = useCallback((symbol) => {
        if (socket) {
            socket.emit("subscribeStock", symbol);
        }
    }, [socket]);

    return (
        <SocketContext.Provider value={{ socket, livePrices, liveData, subscribeToStock }}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => useContext(SocketContext);
