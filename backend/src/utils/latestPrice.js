const axios = require("axios");


exports.getLatestPrices = async (instrumentKeys, accessToken) => {
  if (instrumentKeys.length > 0) {
    try {
      // Join keys with comma
      // console.log("here is the probem!!! in latest Prices")
      console.log("Instrument keys are: ", instrumentKeys);
      const keysParam = instrumentKeys.map(k => encodeURIComponent(k)).join(",");

      const url = `https://api.upstox.com/v3/market-quote/ltp?instrument_key=${keysParam}`;

      const response = await axios.get(url, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });

      // Response format: { data: { "NSE_EQ|INE814H01011": { last_traded_price: 125.5 }, ... } }
      console.log("We are fetching ltp prices: ");
      console.log(response.data.data);
      const prices = {};
      for (const [key, value] of Object.entries(response.data.data)) {
        if (value && value.instrument_token) {
          const ltp = value.last_price ?? value.last_traded_price ?? value.cp;
          const cp = value.cp ?? ltp;
          const change = ltp - cp;
          const changePercent = cp > 0 ? (change / cp) * 100 : 0;

          // Instead of indexing by `key` (which might be `NSE_EQ:PARAS`),
          // index explicitly by `instrument_token` (which matches what the frontend asks for).
          prices[value.instrument_token] = {
            last_price: ltp,
            close_price: cp,
            change: change,
            change_percent: changePercent,
            instrument_key: value.instrument_token
          };
        }
      }

      return prices;
    } catch (error) {

      console.error("Error fetching latest prices:", error.response?.data || error.message);
      console.log("instruments wanting to fetch: ", instrumentKeys);
      throw error;
    }
  }
}

exports.getFullMarket = async (instrument_keys, accessToken) => {
  try {
    // Join keys with comma
    const keysParam = instrument_keys.map(k => `instrument_key=${encodeURIComponent(k)}`).join("&");
    const url = `https://api.upstox.com/v2/market-quote/quotes?${keysParam}`;

    console.log("Ready to send the request!!");
    console.log("instrument keys: ", instrument_keys);

    // let config = {
    //   method: "get",
    //   maxBodyLength: Infinity,
    //   url: "https://api.upstox.com/v2/market-quote/quotes",
    //   headers: { 
    //     Accept: "application/json",
    //     Authorization: `Bearer ${accessToken}` // ✅ don’t forget this
    //   },
    //   params: {
    //     instrument_key: instrument_keys,
    //   }
    // };

    // axios(config)
    //   .then((response) => {
    //     console.log(JSON.stringify(response.data, null, 2));
    //     console.log("response received: ", response.data);

    //     let market_data = {};

    //     for (const[key,value] of Object.entries(response.data.data)) {
    //       if(value.status === "success") {
    //         const data = value.data;
    //         market_data[value.data.instrument_token] = {
    //           ohlc: data.ohlc,
    //           depth: data.depth,
    //           symbol: data.symbol,
    //           instrument_key: data.instrument_token,
    //           last_price: data.last_price,
    //           volume: data.volume,
    //           net_change: data.net_change,
    //           lower_circuit_limit:data.lower_circuit_limit,
    //           upper_circuit_limit: data.upper_circuit_limit,

    //         }
    //       }
    //       else {
    //         console.log("Not fetched properly");
    //       }

    //     }

    //     return market_data;
    //   })
    //   .catch((error) => {
    //     console.log(error.response?.data || error.message);
    //   });

    const response = await axios.get(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });
    console.log("response received: ", response.data);

    let market_data = {};

    for (const [key, value] of Object.entries(response.data.data)) {
      if (value && value.instrument_token && value.last_price !== undefined) {
        // Valid market data
        market_data[value.instrument_token] = {
          ohlc: value.ohlc,
          depth: value.depth,
          symbol: value.symbol,
          instrument_key: value.instrument_token,
          last_price: value.last_price,
          volume: value.volume,
          oi: value.oi,
          net_change: value.net_change,
          lower_circuit_limit: value.lower_circuit_limit,
          upper_circuit_limit: value.upper_circuit_limit,
        };
      } else {
        console.log(`Not fetched properly for key: ${key}`, value);
      }
    }
    return market_data;

  }
  catch (err) {
    console.log("Error in getFullMarket function: ", err.message);
  }
}

