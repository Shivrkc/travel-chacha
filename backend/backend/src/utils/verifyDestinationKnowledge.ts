import "dotenv/config";
import mongoose from "mongoose";
import { DestinationKnowledge } from "../models/DestinationKnowledge.js";

const destination = (process.argv[2] || "goa").trim().toLowerCase();

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing");

  await mongoose.connect(uri);
  const count = await DestinationKnowledge.countDocuments({
    destination,
    status: "active",
  });

  console.log(`[KnowledgeCheck] ${destination}: ${count} active knowledge documents`);
  if (count === 0) {
    console.error(`[KnowledgeCheck] No active verified knowledge found for ${destination}. Run: npm run seed:knowledge`);
    process.exitCode = 1;
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("[KnowledgeCheck] Failed:", err);
  try { await mongoose.disconnect(); } catch {}
  process.exitCode = 1;
});
