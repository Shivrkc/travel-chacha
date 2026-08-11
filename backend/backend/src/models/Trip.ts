import mongoose, { Schema, Document } from "mongoose";

const ScheduleItemSchema = new Schema(
  {
    time: String,
    activity: String,
    type: { type: String, enum: ["sightseeing", "food", "travel", "activity", "rest"] },
    cost: Number,
  },
  { _id: false }
);

const ItineraryDaySchema = new Schema(
  {
    day: Number,
    title: String,
    schedule: [ScheduleItemSchema],
  },
  { _id: false }
);

// Defined as its own explicit schema (rather than an inline object shorthand)
// because this subdocument has a field literally named "type" - Mongoose
// treats an inline { type: String } key as a type declaration for the whole
// object instead of a field named "type", which silently corrupts the schema.
// Wrapping it as { type: { type: String } } here avoids that trap.
const HotelSuggestionSchema = new Schema(
  {
    name: String,
    price: Number,
    type: { type: String },
  },
  { _id: false }
);

export interface ITrip extends Document {
  userId: mongoose.Types.ObjectId;
  destinationId: string;
  destinationName: string;
  startDate: string;
  endDate: string;
  startingCity: string;
  budget: number;
  spent: number;
  travelStyle: string;
  groupType: string;
  interests: string[];
  transport: string;
  itinerary: any[];
  hotelSuggestions: { name: string; price: number; type: string }[];
  foodSuggestions: { name: string; cuisine: string; rating: number }[];
  packingChecklist: { id: string; item: string; category: string; checked: boolean }[];
  saved: boolean;
  status: "upcoming" | "completed" | "draft";
}

const TripSchema = new Schema<ITrip>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    destinationId: String,
    destinationName: String,
    startDate: String,
    endDate: String,
    startingCity: String,
    budget: Number,
    spent: { type: Number, default: 0 },
    travelStyle: String,
    groupType: String,
    interests: [String],
    transport: String,
    itinerary: [ItineraryDaySchema],
    hotelSuggestions: [HotelSuggestionSchema],
    foodSuggestions: [{ name: String, cuisine: String, rating: Number, _id: false }],
    packingChecklist: [
      {
        id: String,
        item: String,
        category: String,
        checked: { type: Boolean, default: false },
        _id: false,
      },
    ],
    saved: { type: Boolean, default: true },
    status: { type: String, enum: ["upcoming", "completed", "draft"], default: "upcoming" },
  },
  { timestamps: true }
);

TripSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret._id.toString();
    ret.userId = ret.userId?.toString?.() ?? ret.userId;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Trip = mongoose.model<ITrip>("Trip", TripSchema);
