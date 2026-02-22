const express = require("express");
const router = express.Router();

const { getDashboard } = require("../controllers/dashboardController");
const {
    getOrdersData,
    getHoldingsData,
    getPositionsData,
    getFundsData,
    getTradeJournalData,
    getWatchlists,
    getSingleWatchlist
} = require("../controllers/apiController");
const { placeOrder, cancelOrder } = require("../controllers/ordersController");
const { addFunds, withdrawFunds } = require("../controllers/fundsController");
const { searchStocks } = require("../controllers/userController");
const { addStock, removeStock, createWatchlist } = require("../controllers/watchlistController");

// The getDashboard from dashboardController already returns JSON, so we can mount it here directly
router.get("/dashboard", getDashboard);

router.get("/orders", getOrdersData);
router.post("/orders", placeOrder);
router.delete("/orders/:orderId", cancelOrder);

router.get("/holdings", getHoldingsData);
router.get("/positions", getPositionsData);

router.get("/funds", getFundsData);
router.post("/funds/add", addFunds);
router.post("/funds/withdraw", withdrawFunds);

router.get("/trade-journal", getTradeJournalData);
router.get("/watchlists", getWatchlists);
router.post("/watchlists/create", createWatchlist);
router.get("/watchlists/:id", getSingleWatchlist);
router.get("/watchlists/:watchlist/add/:symbol/:instrument_key", addStock);
router.get("/watchlists/:watchlist/remove/:symbol", removeStock);

router.post("/search", searchStocks);

module.exports = router;
