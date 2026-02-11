const cron = require("node-cron");
const Order = require("../models/order-model");

function startEODCancellationJob() {
  cron.schedule(
    "30 15 * * 1-5", // 3:30 PM, Mon–Fri
    async () => {
      try {
        // Get today's date at 00:00 IST
        const now = new Date();

        const istOffset = 5.5 * 60 * 60 * 1000;
        const istNow = new Date(now.getTime() + istOffset);

        const startOfTodayIST = new Date(
          istNow.getFullYear(),
          istNow.getMonth(),
          istNow.getDate()
        );

        const startOfTodayUTC = new Date(
          startOfTodayIST.getTime() - istOffset
        );

        const result = await Order.updateMany(
          {
            status: "PENDING",
            createdAt: { $lt: startOfTodayUTC }
          },
          {
            $set: {
              status: "CANCELLED",
              cancel_reason: "EOD_AUTO_CANCEL"
            }
          }
        );

        console.log(
          `[EOD] Cancelled ${result.modifiedCount} pending orders`
        );
      } catch (err) {
        console.error("[EOD] Cancellation error:", err);
      }
    },
    {
      timezone: "Asia/Kolkata" // 🔥 VERY IMPORTANT
    }
  );

  console.log("🕒 EOD order cancellation job scheduled (3:30 PM IST)");
}

module.exports = startEODCancellationJob;
