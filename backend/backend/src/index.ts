import "dotenv/config";
import dotenv from "dotenv";
import "./utils/cron.js";
dotenv.config();

import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { DatasetService } from "./services/dataset/DatasetService.js";

const PORT = process.env.PORT || 4000;

async function start() {
  // 1. Load and cache the travel dataset before anything else.
  //    No HTTP request will trigger file I/O; all data is served from memory.
  await DatasetService.load();

  // 2. Connect to MongoDB (used only for dynamic app data).
  await connectDB();

  // 3. Start the Express server.
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Travel Chacha backend running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
