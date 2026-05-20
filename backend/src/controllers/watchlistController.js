const upstoxFeed = require("../utils/upstoxSocketInstance");
const axios = require("axios");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Equity = require("../models/equities-model");
const Holdings = require("../models/holding-model");
const Watchlist = require("../models/watchlist-model");
const Order = require("../models/order-model");
const { getLatestPrices } = require("../utils/latestPrice");

const upstox = require("../utils/upstoxSocketInstance");



exports.createWatchlist = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;
    const watchlists = await Watchlist.find({ user: userId }).sort({
      createdAt: -1,
    });

    if (watchlists.length >= 5) {
      console.log("You cannot create more watchlists");
      return res.status(400).json({ msg: "Maximum of 5 watchlists allowed" });
    }

    const new_watchlist = new Watchlist({
      user: userId,
      name: `Watchlist ${watchlists.length + 1}` // default name logic
    });
    await new_watchlist.save();
    console.log("Watchlist created successfully!!");
    return res.status(201).json({ msg: "Watchlist created", watchlist: new_watchlist });
  } catch (err) {
    console.log(err.message);
    return res.status(500).json({ msg: "Server error" });
  }
};


//Function for rendering watchlist
exports.renderWatchlist = async (req, res) => {
  try {
    const watchlist = await Watchlist.findById(req.params.id);

    if (!watchlist) return res.status(404).json({ msg: "Watchlist not found" });

    const instrument_keys = watchlist.stocks.map(w => w.instrument_key);

    if (instrument_keys.length > 0) {
      upstox.subscribe_ltp(instrument_keys);
    }

    const watchlist_ltp = instrument_keys.length > 0 ? await getLatestPrices(instrument_keys, process.env.UPSTOX_ACCESS_TOKEN) : {};

    res.json({
      watchlist: watchlist,
      stocks: watchlist.stocks,
      prices: watchlist_ltp
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ msg: "Server Error" });
  }
};

// Function to add stock to a watchlist
exports.addStock = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const watchlist = await Watchlist.findById(req.params.watchlist);

    if (!watchlist) return res.status(404).json({ msg: "Watchlist not found" });

    if (watchlist.user.toString() !== userId) {
      return res
        .status(403)
        .json({ msg: "Not allowed to modify this watchlist" });
    }
    // Prevent duplicate stock entry
    const exists = watchlist.stocks.some(
      (stock) => stock.symbol === req.params.symbol
    );
    if (exists) {
      return res.status(400).json({ msg: "Stock already in watchlist" });
    }

    watchlist.stocks.push({ symbol: req.params.symbol, instrument_key: req.params.instrument_key });

    await watchlist.save();
    return res.status(200).json({ msg: "Stock added", watchlist });
  } catch (err) {
    console.log(err.message);
    return res.status(500).json({ msg: "Server error" });
  }
};

// Function to remove stock from a watchlist
exports.removeStock = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const watchlist = await Watchlist.findOneAndUpdate(
      { _id: req.params.watchlist },
      { $pull: { stocks: { symbol: req.params.symbol } } },
      { new: true }
    );

    if (!watchlist) return res.status(404).json({ msg: "Watchlist not found" });

    if (watchlist.user.toString() !== userId) {
      return res.status(403).json({ msg: "Not allowed to modify this watchlist" });
    }

    return res.status(200).json({ msg: "Stock deleted", watchlist });
  } catch (err) {
    console.log(err.message);
    return res.status(500).json({ msg: "Server error" });
  }
};

// Function to delete an entire watchlist
exports.deleteWatchlist = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    // Check if user owns it
    const watchlist = await Watchlist.findById(req.params.id);
    if (!watchlist) return res.status(404).json({ msg: "Watchlist not found" });

    if (watchlist.user.toString() !== userId) {
      return res.status(403).json({ msg: "Forbidden" });
    }

    await Watchlist.findByIdAndDelete(req.params.id);
    return res.status(200).json({ msg: "Watchlist deleted successfully" });
  } catch (err) {
    console.log(err.message);
    return res.status(500).json({ msg: "Server error" });
  }
};


// //Render watchlist
// exports.renderWatchlist = async (req, res) => {
//     const watchlistSymbols = ["NSE_EQ|INE002A01018", "NSE_EQ|INE467B01029"];

//   // Subscribe to these symbols
//   upstoxFeed.subscribe(watchlistSymbols);

//   res.render("watchlist", { symbols: watchlistSymbols });
// }