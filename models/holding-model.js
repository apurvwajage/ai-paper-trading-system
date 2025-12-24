const mongoose = require("mongoose");
const { Schema } = mongoose;

const holdingSchema = new mongoose.Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    symbol: { type: String, required: true },
    instrument_key: {type: String, required: true},
    quantity: {type: Number, required: true },
    avg_price: { type: Number, required: true },
    holding_type: { type: String, enum: ["POSITION", "PORTFOLIO"], required: true, default: "POSITION" },
    updated_at: {type: Date, default: Date.now }
});

module.exports = mongoose.model("Holding", holdingSchema);