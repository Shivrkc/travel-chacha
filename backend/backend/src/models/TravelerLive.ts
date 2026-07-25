import mongoose from "mongoose";

const travelerLiveSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  locationName: String, // Jaipur, Goa (NOT GPS)
  lat: Number,
  lng: Number,
  isActive: { type: Boolean, default: true },
  expiresAt: { type: Date },

  budget: String,
  travelType: String, // solo/group
  interests: [String],
}, { timestamps: true });

export default mongoose.model("TravelerLive", travelerLiveSchema);