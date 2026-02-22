const mongoose = require("mongoose");

const stockSchema = new mongoose.Schema({
    symbol: {type: String, required: true, unique: true},
    name: {type: String, required: true, unique: true},
    instrument_key: { type: String, required: true, unique: true },
})

module.exports = mongoose.model("Stock", stockSchema);