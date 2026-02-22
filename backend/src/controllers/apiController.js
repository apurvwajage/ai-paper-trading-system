const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Holdings = require("../models/holding-model");
const Transaction = require("../models/transaction-model");
const Order = require("../models/order-model");
const Watchlist = require("../models/watchlist-model");
const { getLatestPrices } = require("../utils/latestPrice");
const upstox = require("../utils/upstoxSocketInstance");

exports.getDashboardData = async (req, res) => {
    // Relying on the existing dashboardController's getDashboard, 
    // it already responds with JSON! So we can just map it in the routes.
};

exports.getOrdersData = async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ msg: "Unauthorized" });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;

        const now = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000;
        const istNow = new Date(now.getTime() + istOffset);
        const startOfDay = new Date(istNow.getFullYear(), istNow.getMonth(), istNow.getDate(), 0, 0, 0, 0);
        const endOfDay = new Date(istNow.getFullYear(), istNow.getMonth(), istNow.getDate(), 23, 59, 59, 999);

        startOfDay.setTime(startOfDay.getTime() - istOffset);
        endOfDay.setTime(endOfDay.getTime() - istOffset);

        const orders = await Order.find({
            user: userId,
            timestamp: { $gte: startOfDay, $lte: endOfDay },
        }).sort({ createdAt: -1 });

        res.json({ orders });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getHoldingsData = async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ msg: "Unauthorized" });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;

        const holdings = await Holdings.find({
            user: userId,
            holding_type: "PORTFOLIO",
        });

        let buy_price = 0, current_price = 0, percent_change = 0;
        let mergedHoldings = [];

        if (holdings.length > 0) {
            const instrumentKeys = holdings.map(data => data.instrument_key);
            const holdings_ltp = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN || process.env.ACCESS_TOKEN);

            mergedHoldings = holdings.map(h => {
                const latestPrice = holdings_ltp[h.instrument_key] || h.avg_price || 0;
                return {
                    ...h.toObject(),
                    latestPrice
                };
            });

            mergedHoldings.forEach(holding => {
                buy_price += holding.avg_price * holding.quantity;
                current_price += holding.latestPrice * holding.quantity;
            });
            const change = current_price - buy_price;
            percent_change = buy_price > 0 ? (change / buy_price) * 100 : 0;
        }

        res.json({
            holdings: mergedHoldings,
            summary: { buy_price, current_price, percent_change }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getPositionsData = async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ msg: "Unauthorized" });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;

        const user = await User.findById(userId);

        const positions = await Holdings.find({
            user: userId,
            holding_type: "POSITION",
        });

        let buy_price = 0, current_price = 0, percent_change = 0;
        let mergedPositions = [];

        if (positions.length > 0) {
            const instrumentKeys = positions.map(data => data.instrument_key);
            const positions_ltp = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN || process.env.ACCESS_TOKEN);

            mergedPositions = positions.map(p => {
                const latestPrice = positions_ltp[p.instrument_key] || p.avg_price || 0;
                return {
                    ...p.toObject(),
                    latestPrice
                };
            });

            mergedPositions.forEach(position => {
                buy_price += position.avg_price * position.quantity;
                current_price += position.latestPrice * position.quantity;
            });
            const change = current_price - buy_price;
            percent_change = buy_price > 0 ? (change / buy_price) * 100 : 0;
        }

        res.json({
            positions: mergedPositions,
            summary: { buy_price, current_price, percent_change, funds: user ? user.balance : 0 }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getFundsData = async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ msg: "Unauthorized" });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ msg: "User not found" });

        const transactions = await Transaction.find({ user: userId })
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({
            funds: user.balance,
            transactions
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getTradeJournalData = async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ msg: "Unauthorized" });

        // Logic for fetching trade journal data can be implemented here.
        // Returning empty trades array, so the React mock kicks in or parses empty nicely.
        res.json({ trades: [] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getWatchlists = async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ msg: "Unauthorized" });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;

        const watchlists = await Watchlist.find({ user: userId });
        res.json({ watchlists });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getSingleWatchlist = async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ msg: "Unauthorized" });

        const watchlist = await Watchlist.findById(req.params.id);
        if (!watchlist) return res.status(404).json({ msg: "Watchlist not found" });

        const instrumentKeys = watchlist.stocks.map(w => w.instrument_key);

        // Subscribe to these stocks for live feed
        if (instrumentKeys.length > 0) {
            upstox.subscribe_ltp(instrumentKeys);
        }

        const watchlist_ltp = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN || process.env.ACCESS_TOKEN);

        const stocksWithPrices = watchlist.stocks.map(s => {
            return {
                ...s.toObject(),
                latestPrice: watchlist_ltp[s.instrument_key] || 0
            }
        });

        res.json({ id: watchlist._id, name: watchlist.name || 'Watchlist', stocks: stocksWithPrices });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};
