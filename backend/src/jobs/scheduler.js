const cron = require("node-cron");
const { convertPositionsToHoldings } = require("./eodHoldingUpdate");
const { getXAIAnalysis } = require("../services/xaiService");
const TradeJournal = require("../models/trade-journal-model");

// 3:30 PM IST, Monday to Friday
cron.schedule("30 15 * * 1-5", async () => {
  console.log("[Scheduler] Running EOD holding conversion...");
  await convertPositionsToHoldings();
});

// Run XAI Summary after market hours (e.g. 4:00 PM IST M-F)
cron.schedule("0 16 * * 1-5", async () => {
  console.log("[EOD XAI] Starting EOD XAI Summary Job...");
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const closedTrades = await TradeJournal.find({
      status: "CLOSED",
      closed_at: { $gte: today }
    });

    if (closedTrades.length === 0) {
      console.log("[EOD XAI] No closed trades today for XAI summary.");
      return;
    }

    console.log(`[EOD XAI] Found ${closedTrades.length} trades to summarize.`);

    for (const trade of closedTrades) {
      const techIndicators = { rsi: 50, ma_50: 100, ma_200: 100, volume_change: 0 };
      const sentiment = { score: 0, label: "NEUTRAL" };

      const analysis = await getXAIAnalysis(trade.symbol, techIndicators, sentiment);

      console.log(`[EOD XAI] Summary for ${trade.symbol}:`, analysis.summary);
    }
  } catch (err) {
    console.error("[EOD XAI] Error in EOD XAI Job:", err);
  }
});
