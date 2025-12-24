const axios = require("axios");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Equity = require("../models/equities-model");
const Holdings = require("../models/holding-model");
const Watchlist = require("../models/watchlist-model");
const Order = require("../models/order-model");

const upstox = require("../utils/upstoxSocketInstance");
const {getLatestPrices} = require("../utils/latestPrice");

exports.getPositionsPage = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;
    const user = await User.findById(userId);

    //Fetching all the positions
    const positions = await Holdings.find({
      user: userId,
      holding_type: "POSITION",
    });

    let buy_price = 0,
      current_price = 0,
      change = 0,
      percent_change = 0;


    if (positions.length > 0) {

      const instrumentKeys = positions.map(data => data.instrument_key);

      upstox.subscribe_ltp(instrumentKeys);

      const positions_ltp = await getLatestPrices(instrumentKeys, process.env.ACCESS_TOKEN);

      // Merge by common `instrument_key`
      const merged = positions.map(h => {
      const latestPrice = positions_ltp[h.instrument_key] || 0; // fallback if missing
          
      return {
        ...h.toObject(),   // convert mongoose doc to plain object if needed
        latestPrice
      };
      });

      merged.forEach((position) => {
        buy_price += position.price * position.quantity;
        current_price += position.latestPrice * position.quantity;
      });
      change = current_price - buy_price;
      percent_change = ((change) / buy_price) * 100;
    }

    const watchlists = await Watchlist.find({ user: userId });

    res.render("user/positions", {
      name: user.name,
      funds: user.balance,
      buy_price,
      current_price,
      percent_change,
      positions,
      watchlists,
      first_watchlist: watchlists[0]._id,
    });
  } catch (err) {
    console.log(err.message);
  }
};