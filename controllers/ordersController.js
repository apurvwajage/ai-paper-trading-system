const axios = require("axios");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Equity = require("../models/equities-model");
const Holdings = require("../models/holding-model");
const Watchlist = require("../models/watchlist-model");
const Order = require("../models/order-model");
const upstox = require("../utils/upstoxSocketInstance");


//Fetching orders page
exports.getOrderPage = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const user = await User.findById(userId);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    const orders = await Order.find({
      user: userId,
      timestamp: { $gte: startOfDay, $lte: endOfDay },
    }).sort({ createdAt: -1 });
    //Addition- Only subscribe to those stock whose orders are open-----------------------------------------
    const instrumentKeysOrders = orders.map(order => order.instrument_key);

    upstox.subscribeFullMarket(instrumentKeysOrders);

    const watchlists = await Watchlist.find({ user: userId });

    
    upstox.subscribe_ltp(["NSE_INDEX|Nifty Bank", "NSE_INDEX|Nifty 50", "BSE_INDEX|SENSEX"]);

    

    res.render("user/orders", {
      name: user.name,
      orders,
      watchlists,
      first_watchlist: watchlists[0]._id,
    });
  } catch (err) {
    console.log(err.message);
  }
};