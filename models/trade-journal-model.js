const mongoose = require("mongoose");

const tradeJournalSchema = new mongoose.Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  symbol: { type: String, required: true },

  //multiple buy logs
  buy_orders: [
        {
            order: { type: Schema.Types.ObjectId, ref: "Order" },
            quantity: { type: Number, required: true },
            price: { type: Number, required: true },
            timestamp: Date
        },
    ],

    //multiple sell logs
    sell_orders: [
    {
        order: { type: Schema.Types.ObjectId, ref: "Order" },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
        timestamp: Date
    }
  ],

  pnl: Number,
  started_at: Date,
  closed_at: Date,
  status: { type: String, enum: ["OPEN", "CLOSED"], default: "OPEN" }
});

module.exports = mongoose.model("Trade Journal", tradeJournalSchema);