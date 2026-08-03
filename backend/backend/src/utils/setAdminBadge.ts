// One-off script: removes the "Explorer" badge and adds "Admin" to it for
// specific usernames, so their public/own profile shows an Admin badge.
// Run with: npx tsx src/utils/setAdminBadge.ts
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../models/User.js";

const USERNAMES = ["sahilsingh6262_", "shivam_hacker"];

async function run() {
  await connectDB();

  for (const username of USERNAMES) {
    const user = await User.findOne({ username: username.toLowerCase() });

    if (!user) {
      console.log(`Skipped: no user found with username "${username}"`);
      continue;
    }

    const badges = new Set(user.badges || []);
    badges.delete("Explorer");
    badges.add("Admin");
    user.badges = Array.from(badges);

    await user.save();
    console.log(`Updated ${username}: badges = [${user.badges.join(", ")}]`);
  }

  await mongoose.disconnect();
  console.log("Done.");
}

run().catch((err) => {
  console.error("Failed to update badges:", err);
  process.exit(1);
});
