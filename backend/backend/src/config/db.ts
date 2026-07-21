import dns from "node:dns";
import mongoose from "mongoose";

// Fix for a common Windows/Node issue where Node's own DNS resolver (c-ares)
// gets refused by certain local/VPN/router DNS servers when looking up the
// mongodb+srv:// SRV record, even though the OS's own resolver (nslookup)
// succeeds fine. Pointing Node explicitly at public DNS servers works around it.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to your .env file.");
  }

  mongoose.set("strictQuery", true);

  await mongoose.connect(uri);
  console.log("MongoDB connected:", mongoose.connection.name);

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err);
  });
}