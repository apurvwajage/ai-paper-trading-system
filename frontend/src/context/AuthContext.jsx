import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Here we could implement an endpoint like GET /api/auth/me 
        // to verify if the HTTP-only cookie is still valid.
        // For now, let's assume if there's no auth check required initially, 
        // we just set loading to false. Let's make a mock check.

        const checkAuth = async () => {
            try {
                // To actually check in a secure way, we should hit a protected route
                // If it succeeds, we are authenticated.
                const res = await fetch('http://localhost:3000/api/dashboard', { credentials: 'include' });
                if (res.ok) {
                    const data = await res.json();
                    setUser(data.user); // Using the user.name string from your API
                    setIsAuthenticated(true);
                } else {
                    setIsAuthenticated(false);
                    setUser(null);
                }
            } catch (err) {
                console.error("Auth check failed:", err);
                setIsAuthenticated(false);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, []);

    const login = () => {
        setIsAuthenticated(true);
    };

    const logout = () => {
        // Optional: hit a backend /api/auth/logout endpoint to clear the cookie
        setIsAuthenticated(false);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ isAuthenticated, user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
