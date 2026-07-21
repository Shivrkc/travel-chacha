import mongoose, { Schema, Document } from "mongoose";

export interface IDestination extends Document {
  slug: string;
  name: string;
  tagline: string;
  overview: string;
  bestTime: string;
  budgetRange: string;
  rating: number;
  image: string;
  tags: string[];
  attractions: string[];
  hiddenGems: string[];
  localTips: string[];
  weatherInfo: { temp: string; condition: string };
  food: string[];
  emergencyContacts: { police: string; medical: string };
  lat?: number;
  lng?: number;
}

const DestinationSchema = new Schema<IDestination>({
  slug: { type: String, required: true, unique: true }, // matches frontend "id" e.g. "goa"
  name: { type: String, required: true },
  tagline: String,
  overview: String,
  bestTime: String,
  budgetRange: String,
  rating: Number,
  image: String,
  tags: [String],
  attractions: [String],
  hiddenGems: [String],
  localTips: [String],
  weatherInfo: { temp: String, condition: String },
  food: [String],
  emergencyContacts: { police: String, medical: String },
  lat: Number,
  lng: Number,
});

DestinationSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret.slug;
    delete ret._id;
    delete ret.__v;
    delete ret.slug;
    return ret;
  },
});

export const Destination = mongoose.model<IDestination>("Destination", DestinationSchema);
