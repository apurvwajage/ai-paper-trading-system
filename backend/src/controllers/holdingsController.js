const axios = require("axios");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Equity = require("../models/equities-model");
const Holdings = require("../models/holding-model");
const Watchlist = require("../models/watchlist-model");
const Order = require("../models/order-model");


const upstox = require("../utils/upstoxSocketInstance");
const { getLatestPrices } = require("../utils/latestPrice");


// Fetching holdngs page
exports.getHoldingsPage = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const user = await User.findById(userId);
    const holdings = await Holdings.find({
      user: userId,
      holding_type: "PORTFOLIO",
    });

    let buy_price = 0,
      current_price = 0,
      change = 0,
      percent_change = 0;

    if (holdings.length > 0) {
      const instrumentKeys = holdings.map(data => data.instrument_key);

      upstox.subscribe_ltp(instrumentKeys);

      const holdings_ltp = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN);

      // Merge by common `instrument_key`
      const merged = holdings.map(h => {
        const latestPriceObj = holdings_ltp[h.instrument_key];
        const latestPrice = latestPriceObj?.last_price || h.avg_price || 0; // fallback if missing

        return {
          ...h.toObject(),   // convert mongoose doc to plain object if needed
          latestPrice
        };
      });

      merged.forEach(holding => {
        buy_price += holding.price * holding.quantity;
        current_price += holding.latestPrice * holding.quantity;
      });
      change = current_price - buy_price;
      percent_change = (change / buy_price) * 100;
    }


    const watchlists = await Watchlist.find({ user: userId });


    res.render("user/holdings", {
      name: user.name,
      buy_price,
      current_price,
      percent_change,
      holdings,
      watchlists,
      first_watchlist: watchlists[0]._id,
    });
  } catch (err) {
    console.log(err.message);
  }
};