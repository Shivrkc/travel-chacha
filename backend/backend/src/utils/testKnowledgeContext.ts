import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { DestinationKnowledgeService } from "../services/DestinationKnowledgeService.js";

async function test() {
  try {
    await connectDB();

    const context =
      await DestinationKnowledgeService.getAIContext("goa");

    console.log("======================================");
    console.log("GOA AI KNOWLEDGE CONTEXT");
    console.log("======================================");

    console.log("Destination:", context.destination);
    console.log("Sources:", context.sources.length);
    console.log("Destinations:", context.destinations.length);
    console.log("Itineraries:", context.itineraries.length);
    console.log("Expenses:", context.expenses.length);
    console.log(
      "Practical Information:",
      context.practicalInformation.length
    );
    console.log("Claims:", context.claims.length);

    console.log("\nSample itinerary:");
    console.log(
      JSON.stringify(
        context.itineraries[0],
        null,
        2
      )
    );

    console.log("\nSample expense:");
    console.log(
      JSON.stringify(
        context.expenses[0],
        null,
        2
      )
    );

    await mongoose.disconnect();
  } catch (error) {
    console.error(error);

    try {
      await mongoose.disconnect();
    } catch {}

    process.exit(1);
  }
}

test();