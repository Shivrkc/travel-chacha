import mongoose from "mongoose";
import dotenv from "dotenv";
import { PriceCache } from "./models/PriceCache.js";

dotenv.config();

async function main() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  const result = await PriceCache.deleteMany({});
  console.log(`Deleted ${result.deletedCount} cached price entries.`);
  await mongoose.disconnect();
}

main();