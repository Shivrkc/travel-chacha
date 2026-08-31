import "dotenv/config";
import mongoose from "mongoose";
import { optimizeBudget } from "../services/HardBudgetOptimizer.js";
import { connectDB } from "../config/db.js";
import { BudgetItineraryPlanner } from "../services/BudgetItineraryPlanner.js";

async function main() {

  await connectDB();

  console.log("======================================");
  console.log("TRAVEL CHACHA BUDGET PLANNER TEST");
  console.log("======================================");
  
  const result =
    await BudgetItineraryPlanner.plan({
      destination: "goa",

      budget: 30000,

      totalDays: 5,

      nights: 4,

      startingCity: "Mumbai",

      transport: "Train",

      travelStyle: "Budget",

      groupType: "Friends",
    });

  console.log("\nDestination:");
  console.log(result.destination);

  console.log("\nBudget:");
  console.log(`₹${result.budget}`);

  console.log("\nSources Used:");
  console.log(result.sourcesUsed.length);

  console.log("\nDestinations:");
  console.log(result.data.destinations.length);

  console.log("\nItinerary Ideas:");
  console.log(result.data.itineraryIdeas.length);

  console.log("\nPriced Expenses:");
  console.log(result.data.expenses.length);

  console.log("\n--------------------------------------");
  console.log("FIRST 10 EXPENSES");
  console.log("--------------------------------------");

  console.log("\n--------------------------------------");
console.log("HARD BUDGET TEST");
console.log("--------------------------------------");

const budgetResult = optimizeBudget(
  result.data.expenses,
  30000,
  5,
  4
);

console.log(
  JSON.stringify(
    {
      budget: budgetResult.budget,
      totalCost: budgetResult.totalCost,
      remainingBudget: budgetResult.remainingBudget,
      isWithinBudget: budgetResult.isWithinBudget,
      overBy: budgetResult.overBy,
      utilizationPercent:
        budgetResult.utilizationPercent,
      selectedExpenses:
        budgetResult.selectedExpenses.slice(0, 20),
    },
    null,
    2
  )
);

  console.log("\n--------------------------------------");
  console.log("FIRST 5 ITINERARY IDEAS");
  console.log("--------------------------------------");

  console.log(
    JSON.stringify(
      result.data.itineraryIdeas.slice(0, 5),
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

  console.error("Test failed:", error);

  try {
    await mongoose.disconnect();
  } catch {}

  process.exit(1);
});