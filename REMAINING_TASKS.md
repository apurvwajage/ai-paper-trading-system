# Remaining Project Tasks

This document outlines the remaining tasks, technical debt, and pending features needed to complete the EJS to React migration and fully polish the Trading Web Application.

### 1. Watchlist Capabilities (Sidebar)
- **Remove Stocks**: The "Remove" (trash/cross) icon on individual stocks in the `Sidebar` is currently a UI placeholder. It needs to be wired up to call the `DELETE` or `GET` `/api/watchlists/:watchlist/remove/:symbol` endpoint.
- **Create Watchlist**: The `+` button in the watchlist tabs section of the `Sidebar` is not functional. It needs to call the backend to create a new watchlist and then update the local state.
- **Percent Change Calculation**: The daily change percentage in the sidebar is currently mocked. The backend needs to supply yesterday's close price (or the initial feed needs to supply it) to calculate the active `% change`.

### 2. Trade Journal
- **Full Implementation**: `TradeJournal.jsx` currently lacks the complex calendar and daily P&L visualization that might have existed in the EJS version. It needs to fetch the user's historical trades and render them appropriately.

### 3. Authentication & Security
- **Update Fetch Credentials**: Throughout the app (`Orders.jsx`, `Positions.jsx`, `Funds.jsx`, `Sidebar.jsx`, etc.), `fetch` requests are currently using `credentials: 'omit'`. Now that the Auth system is established using HTTP-only cookies, these all need to be switched to `credentials: 'include'` to securely pass the JWT to the backend.
- **Logout Functionality**: There is no way for the user to log out. A "Logout" button must be added to the `Header.jsx` profile dropdown that hits an API endpoint to clear the JWT cookie and resets the `AuthContext`.

### 4. UI/UX Polish
- **Toast Notifications**: Replace standard browser `window.alert()` and `window.confirm()` dialogs (currently residing in Orders and Positions) with a modern notification system (like `react-hot-toast` or `react-toastify`).
- **Loading States**: Replace basic "Loading..." text strings with CSS skeleton loaders or spinner components for a more premium feel.
- **Used/Available Margin Logic**: In real-time layouts (like `Funds.jsx` and `Positions.jsx`), the exact mapping of "Used Margin" and "Available Margin" needs to correctly reflect the user's open orders and positions against their base capital.

### 5. Backend & Upstox Integration
- **Upstox Token Refresh**: The Upstox `ACCESS_TOKEN` generally expires daily. The backend should implement logic to detect a 401 Unauthorized from Upstox and automatically use the `REFRESH_TOKEN` (saved in `.env`) to request a new access token without interrupting the user's session.
- **CORS and Environment Variables**: Ensure `FRONTEND_URL` and `CORS` settings in `app.js` are strictly scoped for production deployments instead of `localhost:3000` hardcoding.
