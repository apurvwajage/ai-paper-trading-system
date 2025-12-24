const User = require("../models/user-model");
const Transaction = require("../models/transaction-model");
const jwt = require("jsonwebtoken");
const Watchlist = require("../models/watchlist-model");

// Function to send request along with the data to the funds page
exports.getFundsPage = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const user = await User.findOne({ _id: userId });
    if (!user) return res.status(404).json({ msg: "User not found" });

    const transactions = await Transaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(4);

    const watchlists = await Watchlist.find({ user: userId });

    res.render("user/funds", {
      name: user.name,
      funds: user.balance,
      transactions,
      watchlists,
      first_watchlist: watchlists[0]._id,
    });
  } catch (err) {
    console.log(err.message);
  }
};

// Function to add funds to the user's account
exports.addFunds = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ msg: "Invalid amount" });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: "User not found" });

    user.balance += Number(amount);
    await user.save();

    await Transaction.create({
      user: user._id,
      type: "ADD",
      amount: Number(amount),
      balanceAfter: user.balance,
    });

    // send back updated balance
    return res.json({
      msg: "Funds added successfully",
      balance: user.balance,
    });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// Function to withdraw funds to the user's account
exports.withdrawFunds = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const { amount } = req.body;

    const user = await User.findOne({ _id: userId });
    if (!user) return res.status(404).json({ msg: "User not found" });
    if (!amount || amount <= 0 || Number(amount) > user.balance) {
      return res.status(400).json({ msg: "Invalid amount" });
    }

    user.balance -= Number(amount);
    await user.save();

    await Transaction.create({
      user: user._id,
      type: "WITHDRAW",
      amount: Number(amount),
      balanceAfter: user.balance,
    });

    return res.json({
      msg: "Funds withdrawn successfully",
      balance: user.balance,
    });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};
