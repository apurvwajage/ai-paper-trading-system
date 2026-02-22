const mongoose = require("mongoose");
const { Schema } = mongoose;

const xaiAnalysisSchema = new mongoose.Schema({
    trade_journal: { type: Schema.Types.ObjectId, ref: "TradeJournal", required: true },
    summary: { type: String, required: true },
    reasons: [ String ],
    risk_level: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], required: true },
    created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("XaiAnalysis", xaiAnalysisSchema);