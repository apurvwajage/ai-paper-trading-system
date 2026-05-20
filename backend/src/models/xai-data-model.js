const mongoose = require("mongoose");
const { Schema } = mongoose;

const xaiAnalysisSchema = new mongoose.Schema({
    trade_journal: { type: Schema.Types.ObjectId, ref: "Trade Journal", required: true },
    summary: { type: String, required: true },
    rating: { type: String, enum: ["EXCELLENT", "GOOD", "AVERAGE", "POOR"], required: true },
    created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("XaiAnalysis", xaiAnalysisSchema);