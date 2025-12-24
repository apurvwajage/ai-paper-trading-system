const mongoose = require("mongoose");

const equitySchema = mongoose.Schema({
    name: { type: String, required: true },
    instrument_key: { type: String, required: true },
    trading_symbol: { type: String, required: true },
    short_name: { type: String, required: true },
    freeze_quantity: { type: Number, required: true },
    tick_size: { type: Number, required: true }
})

module.exports = mongoose.model("Equity", equitySchema);