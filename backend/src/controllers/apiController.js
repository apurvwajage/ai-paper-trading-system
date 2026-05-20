const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Holdings = require("../models/holding-model");
const Transaction = require("../models/transaction-model");
const Order = require("../models/order-model");
const Watchlist = require("../models/watchlist-model");
const { getLatestPrices } = require("../utils/latestPrice");
const upstox = require("../utils/upstoxSocketInstance");
const { getSentimentAnalysis } = require("../services/sentimentService");
const { getXAIAnalysis } = require("../services/xaiService");
const TradeJournal = require("../models/trade-journal-model");
const XaiAnalysis = require("../models/xai-data-model");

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
            holding_type: "HOLDING",
        });

        let buy_price = 0, current_price = 0, percent_change = 0;
        let mergedHoldings = [];

        if (holdings.length > 0) {
            const instrumentKeys = holdings.map(data => data.instrument_key);
            const holdings_ltp = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN);

            mergedHoldings = holdings.map(h => {
                const latestPriceObj = holdings_ltp[h.instrument_key];
                const latestPrice = latestPriceObj?.last_price || h.avg_price || 0;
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
            const positions_ltp = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN);

            mergedPositions = positions.map(p => {
                const latestPriceObj = positions_ltp[p.instrument_key];
                const latestPrice = latestPriceObj?.last_price || p.avg_price || 0;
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

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;

        const journals = await TradeJournal.find({ user: userId, status: "CLOSED" }).sort({ closed_at: -1 });

        const trades = await Promise.all(journals.map(async (journal) => {
            const xai = await XaiAnalysis.findOne({ trade_journal: journal._id }).sort({ created_at: -1 });

            // Calculate simple buy and sell action strings and prices
            const buyQty = journal.buy_orders.reduce((acc, order) => acc + order.quantity, 0);
            const sellQty = journal.sell_orders.reduce((acc, order) => acc + order.quantity, 0);
            const buyPrice = journal.buy_orders.length ? journal.buy_orders[0].price : 0;
            const sellPrice = journal.sell_orders.length ? journal.sell_orders[0].price : 0;

            const aiScoreClass = xai?.rating === "EXCELLENT" || xai?.rating === "GOOD"
                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                : xai?.rating === "AVERAGE"
                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                    : xai?.rating === "POOR"
                        ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";

            return {
                id: journal._id.toString(),
                date: journal.closed_at ? new Date(journal.closed_at).toLocaleDateString() : 'N/A',
                symbol: journal.symbol,
                action: "BUY → SELL",
                quantity: Math.max(buyQty, sellQty),
                price: `₹${buyPrice} → ₹${sellPrice}`,
                pnl: journal.pnl || 0,
                analysis: xai ? xai.rating : "Pending Analysis",
                aiScoreClass,
                xai_rating: xai?.rating
            };
        }));

        const totalTradesThisMonth = trades.length;
        let wins = 0;
        let losses = 0;
        let totalPnL = 0;
        let totalInvestment = 0;
        let xaiScoresSum = 0;
        let xaiScoredCount = 0;

        trades.forEach(t => {
            if (t.pnl > 0) wins++;
            else losses++;

            totalPnL += t.pnl;
            const buyP = parseFloat(t.price.split(' → ')[0].replace('₹', ''));
            totalInvestment += (buyP * t.quantity);

            if (t.xai_rating) {
                xaiScoredCount++;
                if (t.xai_rating === "EXCELLENT") xaiScoresSum += 4;
                else if (t.xai_rating === "GOOD") xaiScoresSum += 3;
                else if (t.xai_rating === "AVERAGE") xaiScoresSum += 2;
                else if (t.xai_rating === "POOR") xaiScoresSum += 1;
            }
        });

        const winRate = trades.length ? ((wins / trades.length) * 100).toFixed(1) + "%" : "0%";
        const winLossRatio = `${wins} wins / ${losses} losses`;
        const avgPnL = trades.length ? Math.round(totalPnL / trades.length) : 0;
        const avgReturn = totalInvestment > 0 ? ((totalPnL / totalInvestment) * 100).toFixed(1) + "% avg return" : "0% avg return";

        let xaiScore = "N/A";
        let xaiScoreLabel = "No Analysis";

        if (xaiScoredCount > 0) {
            const avgScore = xaiScoresSum / xaiScoredCount;
            if (avgScore >= 3.5) { xaiScore = "A"; xaiScoreLabel = "Excellent performance"; }
            else if (avgScore >= 2.5) { xaiScore = "B"; xaiScoreLabel = "Good performance"; }
            else if (avgScore >= 1.5) { xaiScore = "C"; xaiScoreLabel = "Average performance"; }
            else { xaiScore = "D"; xaiScoreLabel = "Poor performance"; }
        }

        const stats = {
            totalTradesThisMonth,
            winRate, winLossRatio, avgPnL,
            avgReturn: (totalPnL > 0 ? "+" : "") + avgReturn,
            xaiScore, xaiScoreLabel
        };

        res.json({ trades, summary: stats });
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

        const watchlist_ltp = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN);

        const stocksWithPrices = watchlist.stocks.map(s => {
            const latestPriceObj = watchlist_ltp[s.instrument_key];

            let change = 0, change_percent = 0;
            if (latestPriceObj && latestPriceObj.last_price && latestPriceObj.ohlc && latestPriceObj.ohlc.close) {
                change = latestPriceObj.last_price - latestPriceObj.ohlc.close;
                change_percent = (change / latestPriceObj.ohlc.close) * 100;
            }

            return {
                ...s.toObject(),
                latestPrice: latestPriceObj?.last_price || 0,
                change: change,
                change_percent: change_percent
            };
        });

        res.json({ id: watchlist._id, name: watchlist.name || 'Watchlist', stocks: stocksWithPrices });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getSentiment = async (req, res) => {
    try {
        const { symbol, instrument_key } = req.body;

        if (!symbol) {
            return res.status(400).json({ msg: "Symbol is required" });
        }

        // 1. Try to get latest financial data for this symbol to enrich sentiment
        let financialData = null;
        if (instrument_key) {
            try {
                // Check if we have an access token to get live price
                const accessToken = req.cookies.token ? process.env.UPSTOX_ACCESS_TOKEN : null;
                if (accessToken) {
                    const priceData = await getLatestPrices([instrument_key], accessToken);
                    const ltpObj = priceData[instrument_key];
                    if (ltpObj) {
                        // Calculate change percent if possible
                        let changePercent = 0;
                        if (ltpObj.last_price && ltpObj.ohlc && ltpObj.ohlc.close) {
                            const change = ltpObj.last_price - ltpObj.ohlc.close;
                            changePercent = (change / ltpObj.ohlc.close) * 100;
                        }

                        financialData = {
                            ltp: ltpObj.last_price,
                            volume: ltpObj.volume || null, // Might not be in this payload, but schema allows null
                            change_percent: changePercent
                        };
                    }
                }
            } catch (priceErr) {
                console.warn("Could not fetch price data for sentiment enrichment:", priceErr.message);
            }
        }

        // 2. Call the sentiment service
        const sentimentResult = await getSentimentAnalysis(symbol, financialData);

        res.json(sentimentResult);
    } catch (err) {
        console.error("Error in getSentiment:", err);
        res.status(500).json({ msg: "Failed to fetch sentiment" });
    }
};

exports.getTradeJournalDetail = async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ msg: "Unauthorized" });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;

        const journal = await TradeJournal.findOne({ _id: req.params.id, user: userId })
            .populate('buy_orders.order')
            .populate('sell_orders.order');

        if (!journal) return res.status(404).json({ msg: "Trade journal not found" });

        const xai = await XaiAnalysis.findOne({ trade_journal: journal._id }).sort({ created_at: -1 });

        res.json({ journal, xai });
    } catch (err) {
        console.error("Error fetching trade journal detail", err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getXAI = async (req, res) => {
    try {
        const { symbol, technical_indicators, sentiment_data } = req.body;

        if (!symbol || !sentiment_data) {
            return res.status(400).json({ msg: "Symbol and sentiment data are required" });
        }

        const xaiResult = await getXAIAnalysis(symbol, technical_indicators || null, sentiment_data);
        res.json(xaiResult);
    } catch (err) {
        console.error("Error in getXAI:", err);
        res.status(500).json({ msg: "Failed to fetch XAI analysis" });
    }
};
