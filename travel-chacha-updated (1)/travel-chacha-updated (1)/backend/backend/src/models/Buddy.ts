import mongoose, { Schema, Document } from "mongoose";

export interface IBuddy extends Document {
  name: string;
  avatar: string;
  bio: string;
  homeCity: string;
  currentLocation?: string;
  isLocal: boolean;
  interests: string[];
  visitingDates?: string;
  status: "online" | "offline";
}

const BuddySchema = new Schema<IBuddy>({
  name: { type: String, required: true },
  avatar: String,
  bio: String,
  homeCity: String,
  currentLocation: String,
  isLocal: { type: Boolean, default: false },
  interests: [String],
  visitingDates: String,
  status: { type: String, enum: ["online", "offline"], default: "offline" },
});

BuddySchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Buddy = mongoose.model<IBuddy>("Buddy", BuddySchema);
