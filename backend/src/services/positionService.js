const Holding = require("../models/holding-model");

/**
 * Apply an executed order to POSITION table
 * @param {Object} order - Executed order document
 * @param {Number} executionPrice - Price at which order executed
 */
async function applyExecution(order, executionPrice) {
  const signedQty =
    order.side === "BUY" ? order.quantity : -order.quantity;

  // Find existing position or holding
  let position = await Holding.findOne({
    user: order.user,
    instrument_key: order.instrument_key
  });

  let pnl = 0;
  let isClosed = false;
  let exitQty = 0;

  // 🟢 CASE 1: No existing position → create new
  if (!position) {
    await Holding.create({
      user: order.user,
      symbol: order.symbol,
      instrument_key: order.instrument_key,
      quantity: signedQty,
      avg_price: executionPrice,
    });
  } else if (position.quantity * signedQty > 0) {
    // 🟡 CASE 2: Same direction (add to position)
    const newQty = position.quantity + signedQty;

    position.avg_price =
      (position.avg_price * position.quantity +
        executionPrice * signedQty) / newQty;

    position.quantity = newQty;
    position.updated_at = Date.now();

    await position.save();
  } else {
    // 🔴 CASE 3: Opposite direction (exit / partial exit)
    exitQty = Math.min(
      Math.abs(position.quantity),
      Math.abs(signedQty)
    );

    pnl =
      exitQty *
      (executionPrice - position.avg_price) *
      (position.quantity > 0 ? 1 : -1);

    position.realized_pnl += pnl;
    position.quantity += signedQty;
    position.updated_at = Date.now();

    isClosed = position.quantity === 0;

    // Fully exited
    if (isClosed) {
      await position.deleteOne();
    } else {
      await position.save();
    }
  }

  // 🔥 XAI Trade Journal Logic
  try {
    const TradeJournal = require("../models/trade-journal-model");

    let journal = await TradeJournal.findOne({
      user: order.user,
      symbol: order.symbol,
      status: "OPEN"
    });

    if (!journal) {
      journal = new TradeJournal({
        user: order.user,
        symbol: order.symbol,
        started_at: new Date(),
        buy_orders: [],
        sell_orders: [],
        pnl: 0,
        status: "OPEN"
      });
    }

    const tradeEntry = {
      order: order._id,
      quantity: Math.abs(order.quantity),
      price: executionPrice,
      timestamp: new Date()
    };

    if (order.side === "BUY") {
      journal.buy_orders.push(tradeEntry);
    } else {
      journal.sell_orders.push(tradeEntry);
    }

    journal.pnl = (journal.pnl || 0) + pnl;

    if (isClosed) {
      journal.status = "CLOSED";
      journal.closed_at = new Date();
    }

    await journal.save();
  } catch (err) {
    console.error("Failed to log XAI TradeJournal:", err);
  }
}

module.exports = { applyExecution };
