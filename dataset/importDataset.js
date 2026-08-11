/**
 * Travel Chacha — importDataset.js
 * ─────────────────────────────────
 * Reads every file in /dataset and upserts records into MongoDB.
 *
 * Usage:
 *   node importDataset.js
 *
 * Requirements:
 *   npm install mongoose csv-parser dotenv
 *   MONGODB_URI set in .env (or environment)
 *
 * Safe to re-run at any time — uses upsert so no duplicates are created.
 */

require("dotenv").config({ path: "../.env" });
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

// ── MongoDB connection ───────────────────────────────────────
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/travel-chacha";

// ── Helpers ──────────────────────────────────────────────────
const DATASET_DIR = __dirname;

function readJSON(filename) {
  const filePath = path.join(DATASET_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.warn(`⚠  ${filename} not found — skipping`);
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    console.error(`✗  Failed to parse ${filename}: ${e.message}`);
    return [];
  }
}

function readCSV(filename) {
  return new Promise((resolve, reject) => {
    const filePath = path.join(DATASET_DIR, filename);
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠  ${filename} not found — skipping`);
      return resolve([]);
    }
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => results.push(row))
      .on("end", () => resolve(results))
      .on("error", reject);
  });
}

// ── Schemas (minimal — extend as needed) ────────────────────
const anySchema = new mongoose.Schema({}, { strict: false, timestamps: true });

function model(name) {
  return mongoose.models[name] || mongoose.model(name, anySchema, name);
}

// ── Upsert helpers ───────────────────────────────────────────
async function upsertMany(Model, records, idField) {
  if (!records || records.length === 0) return 0;
  const ops = records.map((rec) => ({
    updateOne: {
      filter: { [idField]: rec[idField] },
      update: { $set: { ...rec, importedAt: new Date() } },
      upsert: true,
    },
  }));
  const result = await Model.bulkWrite(ops, { ordered: false });
  return result.upsertedCount + result.modifiedCount;
}

// ── Main import ──────────────────────────────────────────────
async function main() {
  console.log("🔌 Connecting to MongoDB…");
  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log("✅ Connected:", MONGODB_URI.replace(/:\/\/.*@/, "://***@"));

  const results = {};

  // 1. Destinations
  const destinations = readJSON("destinations.json");
  const Destination = model("destinations");
  results.destinations = await upsertMany(Destination, destinations, "id");
  console.log(`✅ destinations       → ${results.destinations} records`);

  // 2. Route Costs
  const routes = readJSON("route_costs.json");
  const Route = model("route_costs");
  results.route_costs = await upsertMany(Route, routes, "id");
  console.log(`✅ route_costs        → ${results.route_costs} records`);

  // 3. Weather
  const weather = readJSON("weather.json");
  const Weather = model("weather");
  results.weather = await upsertMany(Weather, weather, "destination_id");
  console.log(`✅ weather            → ${results.weather} records`);

  // 4. Hidden Gems
  const gems = readJSON("hidden_gems.json");
  const HiddenGem = model("hidden_gems");
  results.hidden_gems = await upsertMany(HiddenGem, gems, "destination_id");
  console.log(`✅ hidden_gems        → ${results.hidden_gems} records`);

  // 5. Packing Guides
  const packing = readJSON("packing_guides.json");
  const PackingGuide = model("packing_guides");
  results.packing_guides = await upsertMany(PackingGuide, packing, "destination_id");
  console.log(`✅ packing_guides     → ${results.packing_guides} records`);

  // 6. Shopping
  const shopping = readJSON("shopping.json");
  const Shopping = model("shopping");
  results.shopping = await upsertMany(Shopping, shopping, "destination_id");
  console.log(`✅ shopping           → ${results.shopping} records`);

  // 7. Local Food
  const food = readJSON("local_food.json");
  const LocalFood = model("local_food");
  results.local_food = await upsertMany(LocalFood, food, "destination_id");
  console.log(`✅ local_food         → ${results.local_food} records`);

  // 8. Festivals
  const festivals = readJSON("festivals.json");
  const Festival = model("festivals");
  results.festivals = await upsertMany(Festival, festivals, "destination_id");
  console.log(`✅ festivals          → ${results.festivals} records`);

  // 9. FAQs
  const faqs = readJSON("faqs.json");
  const FAQ = model("faqs");
  results.faqs = await upsertMany(FAQ, faqs, "destination_id");
  console.log(`✅ faqs               → ${results.faqs} records`);

  // 10. Hotels (CSV)
  const hotels = await readCSV("hotels.csv");
  const Hotel = model("hotels");
  results.hotels = await upsertMany(Hotel, hotels, "id");
  console.log(`✅ hotels             → ${results.hotels} records`);

  // 11. Restaurants (CSV)
  const restaurants = await readCSV("restaurants.csv");
  const Restaurant = model("restaurants");
  results.restaurants = await upsertMany(Restaurant, restaurants, "id");
  console.log(`✅ restaurants        → ${results.restaurants} records`);

  // 12. Attractions (CSV)
  const attractions = await readCSV("attractions.csv");
  const Attraction = model("attractions");
  results.attractions = await upsertMany(Attraction, attractions, "id");
  console.log(`✅ attractions        → ${results.attractions} records`);

  // 13. Activities (CSV)
  const activities = await readCSV("activities.csv");
  const Activity = model("activities");
  results.activities = await upsertMany(Activity, activities, "id");
  console.log(`✅ activities         → ${results.activities} records`);

  // ── Index creation ────────────────────────────────────────
  console.log("\n📑 Creating indexes…");
  await Destination.collection.createIndex({ id: 1 }, { unique: true });
  await Destination.collection.createIndex({ state: 1 });
  await Destination.collection.createIndex({ tags: 1 });
  await Destination.collection.createIndex({ latitude: 1, longitude: 1 });
  await Hotel.collection.createIndex({ destination_id: 1 });
  await Hotel.collection.createIndex({ category: 1 });
  await Hotel.collection.createIndex({ rating: -1 });
  await Restaurant.collection.createIndex({ destination_id: 1 });
  await Restaurant.collection.createIndex({ rating: -1 });
  await Attraction.collection.createIndex({ destination_id: 1 });
  await Attraction.collection.createIndex({ rating: -1 });
  await Activity.collection.createIndex({ destination_id: 1 });
  await Activity.collection.createIndex({ category: 1 });
  await Route.collection.createIndex({ from_city: 1, to_city: 1 });
  await Weather.collection.createIndex({ destination_id: 1 });
  await Festival.collection.createIndex({ destination_id: 1 });
  await FAQ.collection.createIndex({ destination_id: 1 });
  console.log("✅ Indexes created");

  // ── Summary ───────────────────────────────────────────────
  const total = Object.values(results).reduce((a, b) => a + b, 0);
  console.log(`\n🎉 Import complete — ${total} total records upserted`);
  console.table(results);

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Import failed:", err.message);
  process.exit(1);
});
