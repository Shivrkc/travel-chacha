import "dotenv/config";
import dotenv from "dotenv";
import "./utils/cron.js";
dotenv.config();

import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { DatasetService } from "./services/dataset/DatasetService.js";
import { GoaDatasetService } from "./services/dataset/GoaDatasetService.js";
import { loadKnowledgeDataset } from "./utils/KnowledgeDatasetLoader.js";

const PORT = process.env.PORT || 4000;

async function start() {
  // 1. Load and cache the existing travel dataset.
  //    No HTTP request will trigger file I/O.
  await DatasetService.load();

  // 2. Load the existing Goa YouTube dataset service.
  await GoaDatasetService.load();

  // 3. Connect to MongoDB (used for dynamic app data and verified
  //    destination knowledge).
  await connectDB();

  // 4. Upsert all destination video-knowledge JSON files (including
  //    Manali) so trip generation/search can retrieve them by destination.
  await loadKnowledgeDataset();

  // 5. Start the Express server.
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Travel Chacha backend running on http://localhost:${PORT}`);
  });
}
start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
