import mongoose, { Schema, Document } from "mongoose";

// Tracks how many external API calls we've made this calendar month, per
// provider, so we can stop calling (and fall back gracefully) before hitting
// a hard quota limit and getting a 429/blocked account.
export interface IApiUsage extends Document {
  apiName: string;
  periodKey: string; // "YYYY-MM"
  count: number;
}

const ApiUsageSchema = new Schema<IApiUsage>({
  apiName: { type: String, required: true },
  periodKey: { type: String, required: true },
  count: { type: Number, default: 0 },
});

ApiUsageSchema.index({ apiName: 1, periodKey: 1 }, { unique: true });

export const ApiUsage = mongoose.model<IApiUsage>("ApiUsage", ApiUsageSchema);