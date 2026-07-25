import mongoose, { Schema, Document } from "mongoose";

// Persistent (survives restarts/redeploys) cache of live price-search results,
// keyed by a hash of the search params. Avoids burning API quota when many
// users search the same route/destination/dates within the cache window.
export interface IPriceCache extends Document {
  searchKey: string;
  type: "hotel" | "flight";
  results: any;
  createdAt: Date;
  expiresAt: Date;
}

const PriceCacheSchema = new Schema<IPriceCache>({
  searchKey: { type: String, required: true, unique: true, index: true },
  type: { type: String, enum: ["hotel", "flight"], required: true },
  results: { type: Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

// TTL index - MongoDB automatically deletes the document once expiresAt passes.
PriceCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PriceCache = mongoose.model<IPriceCache>("PriceCache", PriceCacheSchema);