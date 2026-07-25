import cron from "node-cron";
import TravelerLive from "../models/TravelerLive.js";

cron.schedule("*/5 * * * *", async () => {
  await TravelerLive.updateMany(
    { expiresAt: { $lt: new Date() } },
    { isActive: false }
  );

  console.log("Expired travelers cleaned");
});