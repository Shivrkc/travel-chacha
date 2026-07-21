import mongoose, { Schema, Document } from "mongoose";

export interface IExpense extends Document {
  tripId: mongoose.Types.ObjectId;
  amount: number;
  category: "Hotel" | "Transport" | "Food" | "Shopping" | "Emergency" | "Other";
  description: string;
  date: string;
}

const ExpenseSchema = new Schema<IExpense>({
  tripId: { type: Schema.Types.ObjectId, ref: "Trip", required: true, index: true },
  amount: { type: Number, required: true },
  category: { type: String, enum: ["Hotel", "Transport", "Food", "Shopping", "Emergency", "Other"], required: true },
  description: String,
  date: String,
});

ExpenseSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret._id.toString();
    ret.tripId = ret.tripId?.toString?.() ?? ret.tripId;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Expense = mongoose.model<IExpense>("Expense", ExpenseSchema);
