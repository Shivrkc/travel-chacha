import mongoose, { Schema, Document } from "mongoose";

export interface IMessage extends Document {
  chatId: string; // the buddy's id being chatted with
  senderId: string;
  senderName: string;
  content: string;
}

const MessageSchema = new Schema<IMessage>(
  {
    chatId: { type: String, required: true, index: true },
    senderId: { type: String, required: true },
    senderName: String,
    content: { type: String, required: true },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

MessageSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret._id.toString();
    ret.timestamp = new Date(ret.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Message = mongoose.model<IMessage>("Message", MessageSchema);
