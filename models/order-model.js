const mongoose = require("mongoose");
const { Schema } = mongoose;

const orderSchema = new mongoose.Schema({
    user:{ type: Schema.Types.ObjectId, ref: "User", required: true },
    symbol: { type: String, required: true },
    instrument_key: { type: String, required: true },
    quantity: { type: Number, required: true },
    side: {type: String, enum: ["BUY", "SELL"], required: true},
    order_type: {type: String, enum: ["MARKET", "LIMIT"], required: true},
    limit_price: { type: Number, required: function () { return this.order_type === "LIMIT"; } },
    executed_price: { type: Number, default: null },
    status: { type: String, required: true, enum: ["OPEN", "EXECUTED", "CANCELLED"], default: "OPEN" },
    timestamp: { type: Date, default: Date.now },
    cancel_reason: { type: String, required: false }
});

module.exports = mongoose.model("Orders", orderSchema);