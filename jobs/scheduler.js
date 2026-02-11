const cron = require("node-cron");
const { convertPositionsToHoldings } = require("./eodHoldingUpdate");

// 3:30 PM IST, Monday to Friday
cron.schedule("30 15 * * 1-5", async () => {
  console.log("[Scheduler] Running EOD holding conversion...");
  await convertPositionsToHoldings();
});
