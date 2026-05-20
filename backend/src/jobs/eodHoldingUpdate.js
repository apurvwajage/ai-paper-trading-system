const Holding = require("../models/holding-model");

/**
 * Convert all open intraday positions into holdings at EOD
 */
async function convertPositionsToHoldings() {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const result = await Holding.updateMany(
      {
        holding_type: "POSITION",
        created_at: { $lt: startOfToday }
      },
      {
        $set: {
          holding_type: "PORTFOLIO",
          updated_at: new Date()
        }
      }
    );

    console.log(
      `[STARTUP] Converted ${result.modifiedCount} previous-day positions into holdings`
    );
  } catch (err) {
    console.error("[STARTUP] Error converting positions:", err);
  }
}

module.exports = convertPositionsToHoldings;
