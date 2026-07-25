import mongoose, { Schema, Document } from "mongoose";

// City/airport name -> resolved Sky Scrapper skyId/entityId. This data is
// static (an airport's codes don't change), so entries never expire - this
// cache is meant to eliminate repeat searchAirport calls entirely after the
// first time any given query is resolved.
export interface AirportCacheDoc extends Document {
  query: string; // normalized (lowercased, trimmed) search term, e.g. "mumbai"
  skyId: string;
  entityId: string;
  name?: string;
  createdAt: Date;
}

const AirportCacheSchema = new Schema<AirportCacheDoc>({
  query: { type: String, required: true, unique: true, index: true },
  skyId: { type: String, required: true },
  entityId: { type: String, required: true },
  name: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export const AirportCache = mongoose.model<AirportCacheDoc>("AirportCache", AirportCacheSchema);