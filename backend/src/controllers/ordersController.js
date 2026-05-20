const axios = require("axios");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Equity = require("../models/equities-model");
const Holdings = require("../models/holding-model");
const Watchlist = require("../models/watchlist-model");
const Order = require("../models/order-model");
const upstox = require("../utils/upstoxSocketInstance");
const executionEngine = require("../services/orderExecutionEngine");

exports.cancelOrder = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ msg: "Unauthorized" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;
    const { orderId } = req.params;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ msg: "Order not found" });
    }

    // Ownership check
    if (order.user.toString() !== userId.toString()) {
      return res.status(403).json({ msg: "Forbidden" });
    }

    // Status check
    if (order.status !== "OPEN") {
      return res.status(400).json({
        msg: "Only OPEN orders can be cancelled"
      });
    }

    // Only LIMIT orders can be cancelled
    if (order.order_type !== "LIMIT") {
      return res.status(400).json({
        msg: "Market orders cannot be cancelled"
      });
    }

    // Update DB
    order.status = "CANCELLED";
    await order.save();

    // 🔥 Remove from execution engine memory
    executionEngine.removeLimitOrder(order);

    res.json({
      success: true,
      message: "Order cancelled successfully"
    });

  } catch (err) {
    console.error("Cancel order error:", err);
    res.status(500).json({ msg: "Internal server error" });
  }
};


exports.placeOrder = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ msg: "Unauthorized" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const { symbol, instrument_key, quantity, side, order_type, limit_price } = req.body;

    // Basic validation
    if (!instrument_key || !quantity || !side || !order_type) {
      return res.status(400).json({ msg: "Missing required fields" });
    }

    // --- Market Hours Validation (IST) ---
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffset);

    const dayOfWeek = istNow.getUTCDay(); // 0(Sun) - 6(Sat) in UTC which matches IST day mostly if daytime
    const hours = istNow.getUTCHours();
    const minutes = istNow.getUTCMinutes();

    // Check if Mon-Fri
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return res.status(400).json({ msg: "Market is closed on weekends." });
    }

    const timeInMinutes = hours * 60 + minutes;
    const marketOpen = 9 * 60 + 15; // 09:15 AM
    const marketClose = 15 * 60 + 30; // 03:30 PM

    if (timeInMinutes < marketOpen || timeInMinutes >= marketClose) {
      return res.status(400).json({ msg: "Market is closed. Trading hours are 09:15 AM to 03:30 PM (IST)." });
    }
    // ------------------------------------

    const order = await Order.create({
      user: userId,
      symbol,
      instrument_key,
      quantity,
      side,
      order_type,
      limit_price
    });

    // 🔥 Forward order to execution engine
    await executionEngine.onNewOrder(order);

    // ✅ Respond to client
    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order
    });

  } catch (err) {
    console.log("In placeOrder controller function");
    console.error("Error placing order:", err);
    res.status(500).json({ msg: "Internal server error" });
  }
};




//Fetching orders page
exports.getOrderPage = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const user = await User.findById(userId);

    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;

    const istNow = new Date(now.getTime() + istOffset);

    const startOfDay = new Date(
      istNow.getFullYear(),
      istNow.getMonth(),
      istNow.getDate(),
      0, 0, 0, 0
    );

    const endOfDay = new Date(
      istNow.getFullYear(),
      istNow.getMonth(),
      istNow.getDate(),
      23, 59, 59, 999
    );

    // convert back to UTC for Mongo
    startOfDay.setTime(startOfDay.getTime() - istOffset);
    endOfDay.setTime(endOfDay.getTime() - istOffset);

    const orders = await Order.find({
      user: userId,
      timestamp: { $gte: startOfDay, $lte: endOfDay },
    }).sort({ createdAt: -1 });


    //Addition- Only subscribe to those stock whose orders are open-----------------------------------------
    const instrumentKeysOrders = orders
      .filter(order => order.status === "OPEN")
      .map(order => order.instrument_key);

    if (instrumentKeysOrders.length > 0) {
      upstox.subscribeFullMarket(instrumentKeysOrders);
    }



    const watchlists = await Watchlist.find({ user: userId });


    upstox.subscribe_ltp(["NSE_INDEX|Nifty Bank", "NSE_INDEX|Nifty 50", "BSE_INDEX|SENSEX"]);



    res.render("user/orders", {
      name: user.name,
      orders,
      watchlists,
      first_watchlist: watchlists[0]?._id || null,
    });
  } catch (err) {
    console.log(err.message);
  }
};