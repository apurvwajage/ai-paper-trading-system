const Holding = require("../models/holding-model");

/**
 * Apply an executed order to POSITION table
 * @param {Object} order - Executed order document
 * @param {Number} executionPrice - Price at which order executed
 */
async function applyExecution(order, executionPrice) {
  const signedQty =
    order.side === "BUY" ? order.quantity : -order.quantity;

  // Find existing intraday position
  let position = await Holding.findOne({
    user: order.user,
    instrument_key: order.instrument_key,
    holding_type: "POSITION"
  });

  // 🟢 CASE 1: No existing position → create new
  if (!position) {
    await Holding.create({
      user: order.user,
      symbol: order.symbol,
      instrument_key: order.instrument_key,
      quantity: signedQty,
      avg_price: executionPrice,
    });
    return;
  }

  // 🟡 CASE 2: Same direction (add to position)
  if (position.quantity * signedQty > 0) {
    const newQty = position.quantity + signedQty;

    position.avg_price =
      (position.avg_price * position.quantity +
        executionPrice * signedQty) / newQty;

    position.quantity = newQty;
    position.updated_at = Date.now();

    await position.save();
    return;
  }

  // 🔴 CASE 3: Opposite direction (exit / partial exit)
  const exitQty = Math.min(
    Math.abs(position.quantity),
    Math.abs(signedQty)
  );

  const pnl =
    exitQty *
    (executionPrice - position.avg_price) *
    (position.quantity > 0 ? 1 : -1);

  position.realized_pnl += pnl;
  position.quantity += signedQty;
  position.updated_at = Date.now();

  // Fully exited
  if (position.quantity === 0) {
    await position.deleteOne();
    return;
  }

  await position.save();
}

module.exports = { applyExecution };
