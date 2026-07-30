import mongoose, { Schema, Document } from "mongoose";

export interface IComment extends Document {
  postId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  userName: string;
  userUsername?: string;
  userAvatar?: string;
  content: string;
  isHidden: boolean;
}

const CommentSchema = new Schema<IComment>(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userName: String,
    userUsername: { type: String, default: null },
    userAvatar: { type: String, default: "" },
    content: { type: String, required: true },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

CommentSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret._id.toString();
    ret.postId = ret.postId?.toString?.() ?? ret.postId;
    ret.userId = ret.userId?.toString?.() ?? ret.userId;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Comment = mongoose.model<IComment>("Comment", CommentSchema);
