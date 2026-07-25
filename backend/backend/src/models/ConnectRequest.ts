import mongoose, { Schema, Document } from "mongoose";

export interface IConnectRequest extends Document {
  fromUserId: mongoose.Types.ObjectId;
  toUserId: mongoose.Types.ObjectId;
  destinationId: string;
  status: "pending" | "accepted" | "declined";
}

const ConnectRequestSchema = new Schema<IConnectRequest>(
  {
    fromUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    toUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    destinationId: { type: String, required: true },
    status: { type: String, enum: ["pending", "accepted", "declined"], default: "pending" },
  },
  { timestamps: true }
);

ConnectRequestSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const ConnectRequest = mongoose.model<IConnectRequest>("ConnectRequest", ConnectRequestSchema);