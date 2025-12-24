const axios = require("axios");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Equity = require("../models/equities-model");
const Holdings = require("../models/holding-model");
const Watchlist = require("../models/watchlist-model");
const Order = require("../models/order-model");

const upstox = require("../utils/upstoxSocketInstance");
const { getLatestPrices, getFullMarket } = require("../utils/latestPrice");


exports.buyStock = async (req, res) => {
  try{
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;
    
    
    const {price, quantity, tax, instrument_key} = req.body;

    const order = new Order({
      user: userId,
      instrument_key: instrument_key,
      quantity: quantity,
      order_type: "BUY",
      price: price + tax,
      status: "OPEN",
    });

    await order.save();

    upstox.subscribeFullMarket([instrument_key]);
  }catch(err) {
    console.error("Error: ",err.message);
  }
}

exports.searchStocks = async (req, res) => {
  try {
    try {
    const { query, searchInstruments } = req.body;
    // query = query.trim();
    if (!query) return res.json([]);

    //Unsubscribing to the instruments
    upstox.unsubscribe_ltp(searchInstruments);

    // Regex filter for name/symbol
    const regex = new RegExp(query, "i");
    const filter = {
      $or: [
        { name: regex },
        { trading_symbol: regex },
      ],
    };

    // ---- Step 1: Equities (max 4)
    const equities = await Equity.find({
      ...filter,
      instrument_key: { $regex: "^NSE_EQ\\|" } // strictly equities
    })
      .limit(4)
      .lean();

    // ---- Step 2: Futures + Options (max 12 combined)
    const fo = await Equity.find({
      ...filter,
      instrument_key: { $regex: "^NSE_FO\\|" }, // strictly FO segment
      // instrument_type: { $in: ["FUT", "CE", "PE"] } // only futures & options (rt now we dont have this field in database)
    })
      .limit(12)
      .lean();

    // ---- Step 3: Merge results (equities → futures/options)
    let results = [...equities, ...fo];

    // ---- Step 4: Hard cap at 20
    results = results.slice(0, 20);

    // ---- Step 5: Fetch latest prices for all instrument_keys
    const instrumentKeys = results.map(r => r.instrument_key);
    const ltpData = await getLatestPrices(instrumentKeys, process.env.UPSTOX_ACCESS_TOKEN);



    // ---- Step 6: Merge price data into each result
    results = results.map(item => {
      const priceInfo = ltpData[item.instrument_key] || {};
      return {
        ...item,
        last_price: priceInfo.last_price ?? null,
        cp: priceInfo.cp ?? null,
      };
    });

    //-----------Step 7: Add the stocks to the subscriptions list
    upstox.subscribe_ltp(instrumentKeys);

    return res.json(results);
  } catch (err) {
    console.error("Error in getSearchResults:", err);
    return res.status(500).json({ msg: "Server error" });
  }
  } catch (err) {
    console.error("Error in search:", err);
    return res.status(500).json({ msg: "Server error" });
  }

  //Older function
  // try {
  //   const query = req.query.q;
  //   if (!query) return res.json([]);

  //   const results = await Equity.find({
  //     $or: [
  //       { name: { $regex: query, $options: "i" } },
  //       { trading_symbol: { $regex: query, $options: "i" } },
  //     ],
  //   });
  //   return res.json(results);
  // } catch (err) {
  //   console.log(err.message);
  // }
};

exports.getProfile = async (req, res) => {
  try {
    const response = await axios.get("https://api.upstox.com/v2/user/profile", {
      headers: { Authorization: `Bearer ${req.session.accessToken}` },
    });
    console.log(response.data);
    res.json(response.data);
  } catch (err) {
    console.error(
      "Error fetching profile: ",
      err.response?.data || err.message
    );
    res.status(500).send("Failed to fetch profile");
  }
};

exports.unsubscribeAll = async (req, res) => {

  console.log("Inside unsubscribe all function brooooooooooooo!!!!!!!!!!!!");
  try{
    const { currentWatchlist, searchInstruments, currentStockDetails } = req.body;
    const watchlist = await Watchlist.findById(currentWatchlist);

    if (!watchlist) {
      return res.status(404).json({ error: "Watchlist not found" });
    }

    const instrument_key = watchlist.stocks.map(stock => stock.instrument_key);

    const keys = [...searchInstruments,...instrument_key, ...["NSE_INDEX|Nifty Bank", "NSE_INDEX|Nifty 50", "BSE_INDEX|SENSEX"]];

    upstox.unsubscribe_ltp(keys);
    if(currentStockDetails){
      upstox.unsubscribeFullMarket([currentStockDetails]);
    }


  }catch(err) {
    console.log(err.message);
  }
};

exports.showStockDetails = async (req, res) => {

  try{
    console.log("inside here in the show stock details function!!");
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ msg: "Unauthorized" });
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const { instrument_key } = req.body;
    console.log("In showStockDetails func: ",instrument_key);
    
    const market_data = await getFullMarket([instrument_key], process.env.UPSTOX_ACCESS_TOKEN);
    console.log("inside showStockDetails func: ", market_data);

    await upstox.subscribeFullMarket([instrument_key]);

    return res.json(market_data);
  }
  catch(err) {
    console.log("Error in showStockDetails function in controller: ", err.message);
  }


}


exports.unsubscribeStockDetails = async (req, res) => {
  try {
    const instrumentKey = req.params.instrument_key; 

    upstox.unsubscribeFullMarket([instrumentKey]);
    console.log("Unsubscribed to showStockDetails part successfully");
  }
  catch(err) {
    console.log("Error in unsubscribing the stock details instrument: ", err.message);
  }
}