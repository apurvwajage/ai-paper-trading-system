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


exports.getDashboard = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const user = await User.findById(userId);


    //Handling watchlists part
    const watchlists = await Watchlist.find({ user: userId });

    // 2. Collect all unique symbols across watchlists
    const instrumentKeys = [
      ...new Set(watchlists.flatMap((wl) => wl.stocks.map((s) => s.instrument_key))),
    ];


    // // 4. Subscribe to default indices + user’s instruments
    // upstox.subscribe(instrumentKeys);
    upstox.subscribe_ltp(["NSE_INDEX|Nifty Bank", "NSE_INDEX|Nifty 50", "BSE_INDEX|SENSEX"]);


    const latestPriceWatchlist = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN);





    //Handling Holdings part
    //Calculating portfolio amount
    const holdings = await Holdings.find({
      user: userId,
      holding_type: "PORTFOLIO",
    });


    let buy_price_holding = 0,
      current_price_holding = 0,
      current_change_holding = 0,
      percent_change_holding = 0;


    if (holdings.length > 0) {
      const instrumentKeysHoldings = holdings.map(data => data.instrument_key);

      upstox.subscribe_ltp(instrumentKeysHoldings);

      const holdings_ltp = await getLatestPrices(instrumentKeysHoldings, process.env.UPSTOX_ACCESS_TOKEN);

      // Merge by common `instrument_key`
      const merged = holdings.map(h => {
        const latestPriceObj = holdings_ltp[h.instrument_key];
        const latestPrice = latestPriceObj?.last_price || h.avg_price || 0; // fallback if missing
        return {
          ...h.toObject(),   // convert mongoose doc to plain object if needed
          latestPrice
        };
      });


      merged.forEach((holding) => {
        buy_price_holding = holding.quantity * holding.avg_price;
        current_price_holding = holding.quantity * holding.latestPrice; // we will use latest price here after upstox connection
      });
      current_change_holding = (current_price_holding - buy_price_holding);
      percent_change_holding =
        (current_change_holding / buy_price_holding) * 100;
    }


    const positions = await Holdings.find({
      user: userId,
      holding_type: "POSITION",
    });


    let buy_price_position = 0,
      current_price_position = 0,
      current_change_position = 0,
      percent_change_position = 0;

    if (positions.length > 0) {

      const instrumentKeysPositions = positions.map(data => data.instrument_key);

      upstox.subscribe_ltp(instrumentKeysPositions);

      const positions_ltp = await getLatestPrices(instrumentKeysPositions, process.env.UPSTOX_ACCESS_TOKEN);

      // Merge by common `instrument_key`
      const merged = positions.map(p => {
        const latestPriceObj = positions_ltp[p.instrument_key];
        const latestPrice = latestPriceObj?.last_price || p.avg_price || 0; // fallback if missing
        return {
          ...p.toObject(),   // convert mongoose doc to plain object if needed
          latestPrice
        };
      });

      merged.forEach((position) => {
        buy_price_position = position.quantity * position.avg_price;
        current_price_position = position.quantity * position.latestPrice; // we will use latest price here after upstox connection
      });
      current_change_position = current_price_position - buy_price_position
      percent_change_position =
        (current_change_position / buy_price_position) *
        100;
    }
    let total_profit = current_change_holding + current_change_position;
    let total_profit_percent = ((total_profit / (buy_price_holding + buy_price_position)) * 100) || 0; // The or makes sure we are not dividing by zero

    const indices = ["NSE_INDEX|Nifty Bank", "NSE_INDEX|Nifty 50", "BSE_INDEX|SENSEX"];

    const latestPriceIndices = await getLatestPrices(indices, process.env.UPSTOX_ACCESS_TOKEN);


    //Add the change and percent we have created for smoother changes
    res.status(200).json({
      funds: user.balance,
      user: user.name,
      watchlists: watchlists,
      first_watchlist: watchlists.length > 0 ? watchlists[0]._id : null,
      current_price_holding: current_price_holding,
      percent_change_holding: percent_change_holding,
      buy_price_holding: buy_price_holding,
      current_price_position: current_price_position,
      percent_change_position: percent_change_position,
      buy_price_position: buy_price_position,
      total_pl: total_profit_percent,
      watchlist_ltp: latestPriceWatchlist,
      indices: latestPriceIndices
    });
  } catch (err) {
    console.log(err.message);
  }
};