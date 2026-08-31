import "dotenv/config";
import mongoose from "mongoose";

import { connectDB } from "../config/db.js";
import {
  calculateDatasetCost,
} from "../services/DatasetCostCalculator.js";

import {
  buildDatasetItinerary,
} from "../services/DatasetItineraryPlanner.js";

async function main() {

  await connectDB();

  console.log("======================================");
  console.log("DATASET ITINERARY TEST");
  console.log("======================================");

  const plan =
    await buildDatasetItinerary({
      destination: "goa",
      budget: 30000,
      totalDays: 5,
      nights: 4,
    });

  console.log("\nDestination:");
  console.log(plan.destination);

  console.log("\nBudget:");
  console.log(`₹${plan.budget}`);

  console.log("\nDays:");
  console.log(plan.days);

  console.log("\nSources:");
  console.log(plan.sourcesUsed.length);

  console.log("\n======================================");
  console.log("DAY-BY-DAY DATASET ITINERARY");
  console.log("======================================");

  console.log(
    JSON.stringify(
      plan.itinerary,
      null,
      2
    )
  );
console.log("\n======================================");
console.log("DATASET COST TEST");
console.log("======================================");

const cost =
  calculateDatasetCost(
    plan.selectedExpenses,
    plan.budget,
    plan.days,
    plan.nights
  );

console.log(
  JSON.stringify(
    cost,
    null,
    2
  )
);

  await mongoose.disconnect();

  console.log("\n======================================");
  console.log("TEST COMPLETE");
  console.log("======================================");
}

main().catch(async (error) => {

  console.error(
    "Test failed:",
    error
  );

  try {
    await mongoose.disconnect();
  } catch {}

  process.exit(1);
});