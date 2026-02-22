const express = require("express");
const router = express.Router();
const { searchStocks, unsubscribeAll, showStockDetails, unsubscribeStockDetails } = require("../controllers/userController");
const { getFundsPage, addFunds, withdrawFunds } = require("../controllers/fundsController");
const { getOrderPage, placeOrder, cancelOrder } = require("../controllers/ordersController");
const { getHoldingsPage } = require("../controllers/holdingsController");
const { getPositionsPage } = require("../controllers/positionsController");
const { getDashboard } = require("../controllers/dashboardController");
const { renderWatchlist, addStock, removeStock, createWatchlist } = require("../controllers/watchlistController");
const axios = require("axios");
const qs = require("qs");
const fs = require("fs");


router.get("/dashboard", getDashboard);

router.get("/orders", getOrderPage)

router.get("/holdings", getHoldingsPage)

router.get("/funds", getFundsPage);

router.get("/positions", getPositionsPage)

router.get("/trade-journal", (req, res) => {
  res.render("user/trade-journal");
})

router.post("/funds/add", addFunds);

router.post("/funds/withdraw", withdrawFunds);

router.post("/user/orders", placeOrder)

router.post("/search", searchStocks);

router.post("/unsubscribeAll", unsubscribeAll);

router.get("/createWatchlist", createWatchlist);

router.get("/unsubscribeStock/:instrument_key", unsubscribeStockDetails);

router.get("/user/watchlist/:id", renderWatchlist);

router.post("/user/showStock", showStockDetails);

router.get("/user/add/:symbol/:instrument_key/:watchlist", addStock);

router.get("/user/remove/:symbol/:watchlist", removeStock);


//Upstox auth function
router.get("/auth/callback", async (req, res) => {
  console.log("well inside calback");
  const { code } = req.query;

  console.log("code retrieved brooo  - ", code);

  if (!code) {
    return res.status(400).send("❌ No authorization code found!");
  }
  const CLIENT_ID = process.env.UPSTOX_API_KEY;
  const CLIENT_SECRET = process.env.UPSTOX_API_SECRET;
  const REDIRECT_URI = process.env.UPSTOX_REDIRECT_URI;
  console.log("API key: ", CLIENT_ID);
  console.log("API secret: ", CLIENT_SECRET);
  console.log("REdirect uri: ", REDIRECT_URI);

  try {
    const response = await axios.post(
      "https://api.upstox.com/v2/login/authorization/token",
      qs.stringify({
        code: code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code"
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        }
      }
    );
    ACCESS_TOKEN = response.data.access_token;
    REFRESH_TOKEN = response.data.refresh_token;

    console.log("Access Token: ", ACCESS_TOKEN);
    console.log("Refresh Token: ", REFRESH_TOKEN);



    // Save to .env file
    let envData = fs.readFileSync(".env", "utf-8");
    if (!envData.match(/UPSTOX_ACCESS_TOKEN=/)) {
      envData += `\nUPSTOX_ACCESS_TOKEN=${ACCESS_TOKEN}`;
    } else {
      envData = envData.replace(/UPSTOX_ACCESS_TOKEN=.*/g, `UPSTOX_ACCESS_TOKEN=${ACCESS_TOKEN}`);
    }

    if (!envData.match(/UPSTOX_REFRESH_TOKEN=/)) {
      envData += `\nUPSTOX_REFRESH_TOKEN=${REFRESH_TOKEN}`;
    } else {
      envData = envData.replace(/UPSTOX_REFRESH_TOKEN=.*/g, `UPSTOX_REFRESH_TOKEN=${REFRESH_TOKEN}`);
    }

    fs.writeFileSync(".env", envData);
    console.log("We have reached the end. redirecting to dashboard.");
    res.redirect(process.env.FRONTEND_URL || "http://localhost:5173/dashboard");
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).send("❌ Failed to get access token");
  }
})


module.exports = router;


