const Order = require("../models/order-model");
const PositionService = require("./positionService");
const { getLatestPrices, getFullMarket } = require("../utils/latestPrice");
const upstoxSocketInstance = require("../utils/upstoxSocketInstance");

/**
 * OrderExecutionEngine
 * --------------------
 * - Reacts to new orders
 * - Reacts to live price ticks
 * - Executes MARKET orders using last known price
 * - Executes LIMIT orders when condition matches
 */
class OrderExecutionEngine {
  constructor() {
    /**
     * instrument_key -> Set(order_id)
     */
    this.limitOrderMap = new Map();

    /**
     * instrument_key -> last traded price (LTP)
     */
    this.latestPriceMap = new Map();
  }

  /* ================================
     BOOTSTRAP
     ================================ */

  async init() {
    console.log("[ExecutionEngine] Initializing...");

    const openLimitOrders = await Order.find({
      status: "OPEN",
      order_type: "LIMIT"
    });

    for (const order of openLimitOrders) {
      this._registerLimitOrder(order);
    }

    console.log(
      `[ExecutionEngine] Loaded ${openLimitOrders.length} open limit orders`
    );
  }

  /* ================================
     NEW ORDER ENTRY POINT
     ================================ */

  async onNewOrder(order) {
    // 🔥 ensure price feed
    console.log("Subscribing for:", order.instrument_key);

    upstoxSocketInstance.subscribe_ltp([order.instrument_key]);

    if (order.order_type === "MARKET") {
      let ltp = this.latestPriceMap.get(order.instrument_key);

      if (!ltp) {
        try {
          const prices = await getLatestPrices(
            [order.instrument_key],
            process.env.UPSTOX_ACCESS_TOKEN
          );

          const ltpObj = prices?.[order.instrument_key];
          if (!ltpObj || typeof ltpObj.last_price !== "number") {
            console.error("No price available for MARKET order", order.instrument_key);
            return;
          }

          ltp = ltpObj.last_price;
          this.latestPriceMap.set(order.instrument_key, ltp);
        } catch (err) {
          console.error("LTP fetch failed", err);
          return;
        }
      }

      await this._executeOrder(order, ltp);
      return;
    }

    if (order.order_type === "LIMIT") {
      let ltp = this.latestPriceMap.get(order.instrument_key);

      // Attempt to grab live price if not cached
      if (!ltp) {
        try {
          const prices = await getLatestPrices([order.instrument_key], process.env.UPSTOX_ACCESS_TOKEN);
          const ltpObj = prices?.[order.instrument_key];
          if (ltpObj && typeof ltpObj.last_price === "number") {
            ltp = ltpObj.last_price;
            this.latestPriceMap.set(order.instrument_key, ltp);
          }
        } catch (err) {
          console.error("LTP fetch failed for LIMIT", err);
        }
      }

      // Immediate execution check if LTP is known
      if (ltp) {
        const shouldExecute =
          (order.side === "BUY" && ltp <= order.limit_price) ||
          (order.side === "SELL" && ltp >= order.limit_price);

        if (shouldExecute) {
          await this._executeOrder(order, ltp);
          return;
        }
      }

      this._registerLimitOrder(order);
    }
  }

  /* ================================
     PRICE TICK ENTRY POINT
     ================================ */

  async onPriceTick(instrument_key, ltp) {

    console.log("Tick received:", instrument_key, ltp);

    // Update cached price
    this.latestPriceMap.set(instrument_key, ltp);

    const orderIds = this.limitOrderMap.get(instrument_key);

    if (!orderIds || orderIds.size === 0) return;

    for (const orderId of Array.from(orderIds)) {
      const order = await Order.findById(orderId);
      if (!order || order.status !== "OPEN") {
        orderIds.delete(orderId);
        continue;
      }

      const shouldExecute =
        (order.side === "BUY" && ltp <= order.limit_price) ||
        (order.side === "SELL" && ltp >= order.limit_price);

      if (shouldExecute) {
        await this._executeOrder(order, ltp);
        orderIds.delete(orderId);
      }
    }

    if (orderIds.size === 0) {
      this.limitOrderMap.delete(instrument_key);
    }
  }

  /* ================================
     INTERNAL HELPERS
     ===============================  qw
      = */

  removeLimitOrder(order) {
    const set = this.limitOrderMap.get(order.instrument_key);
    if (!set) return;

    set.delete(order._id.toString());

    if (set.size === 0) {
      this.limitOrderMap.delete(order.instrument_key);
    }
  }

  async _executeOrder(order, executionPrice) {
    await Order.updateOne(
      { _id: order._id },
      {
        status: "EXECUTED",
        executed_price: executionPrice
      }
    );

    order.status = "EXECUTED";
    order.executed_price = executionPrice;

    await PositionService.applyExecution(order, executionPrice);

    console.log(
      `[ExecutionEngine] EXECUTED ${order.side} ${order.instrument_key} @ ${executionPrice}`
    );
  }

  _registerLimitOrder(order) {
    if (!this.limitOrderMap.has(order.instrument_key)) {
      this.limitOrderMap.set(order.instrument_key, new Set());
    }

    this.limitOrderMap
      .get(order.instrument_key)
      .add(order._id.toString());
  }
}

module.exports = new OrderExecutionEngine();
