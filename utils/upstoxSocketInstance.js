require("dotenv").config();
const UpstoxSocket = require("./upstoxSocket");

const accessToken = process.env.UPSTOX_ACCESS_TOKEN;

// create one global instance
const upstoxSocketInstance = new UpstoxSocket(accessToken);

// store LTPs in a map inside the instance
upstoxSocketInstance.ltpData = {};  

upstoxSocketInstance.marketData = {};


// initialize protobuf & connect once
(async () => {
    try{
  await upstoxSocketInstance.initProtobuf();
  await upstoxSocketInstance.connect();

  // default subscriptions
  await upstoxSocketInstance.subscribe(["NSE_INDEX|Nifty Bank", "NSE_INDEX|Nifty 50"]);

  // listen for live feed updates
  upstoxSocketInstance.on("liveFeed", (tick) => {
    const { instrumentKey, lastTradedPrice, closingPrice } = tick;
    upstoxSocketInstance.ltpData[instrumentKey] = {lastTradedPrice, closingPrice};

    // console.log("Updated LTP:", instrumentKey, lastTradedPrice, " | ", closingPrice);
  });

  // Handle Market Data (OHLC, volume, depth)
  upstoxSocketInstance.on("marketFeed", (tick) => {
    const { instrumentKey, ohlc, volume, depth } = tick;
    upstoxSocketInstance.marketData[instrumentKey] = { ohlc, volume, depth };

    // console.log("Updated Market Data:", instrumentKey, ohlc, volume, depth);
  });
  }catch(err){
            console.log("Error: ",err.message);
        }
})();

module.exports = upstoxSocketInstance;