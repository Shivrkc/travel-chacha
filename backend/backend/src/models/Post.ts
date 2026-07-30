import mongoose, { Schema, Document } from "mongoose";

export interface IPost extends Document {
  destinationId: string;
  destinationName: string;
  userId: mongoose.Types.ObjectId;
  userName: string;
  userUsername?: string;
  userAvatar?: string;
  userBadge?: string;
  title: string;
  content: string;
  likes: number;
  likedBy: mongoose.Types.ObjectId[];
  upvotes: number;
  commentsCount: number;
  tags: string[];
  isHidden: boolean;
}

const PostSchema = new Schema<IPost>(
  {
    destinationId: { type: String, default: "general" },
    destinationName: { type: String, default: "General" },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userName: String,
    userUsername: { type: String, default: null },
    userAvatar: { type: String, default: "" },
    userBadge: String,
    title: { type: String, required: true },
    content: { type: String, required: true },
    likes: { type: Number, default: 0 },
    likedBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
    upvotes: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    tags: { type: [String], default: [] },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

PostSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret._id.toString();
    ret.userId = ret.userId?.toString?.() ?? ret.userId;
    delete ret._id;
    delete ret.__v;
    delete ret.likedBy;
    return ret;
  },
});

export const Post = mongoose.model<IPost>("Post", PostSchema);
