const mongoose = require("mongoose");
const { Schema } = mongoose;

const watchlistSchema = new mongoose.Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type:String, required: true, default: "My Watchlist" },
    stocks: [
        {
            symbol: { type: String, required: true },
            instrument_key: {type: String, required: true},
            added_at: { type: Date, default: Date.now }
        }
    ]
});

module.exports = mongoose.model("Watchlist", watchlistSchema);