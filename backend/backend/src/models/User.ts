import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcryptjs";

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  username?: string;
  avatar: string;
  bio: string;
  gender?: string;
  phone?: string;
  isActive: boolean;
  visitedCount: number;
  badges: string[];
  preferences: {
    travelStyle: string;
    budgetLevel: string;
    interests: string[];
  };
  emailVerified: boolean;
  emailVerificationOTP?: string;
  emailVerificationOTPExpires?: Date;
  emailVerificationAttempts?: number;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  lastActiveLocation?: { lat: number; lng: number; city?: string };
  lastActiveAt?: Date;
  checkedInDestinationId?: string;
  checkedInPlaceName?: string;
  checkedInAt?: Date;
  blockedUserIds?: string[];
  isPrivate?: boolean;
  comparePassword(candidate: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    name: { type: String, required: true },
    username: { type: String, unique: true, sparse: true, trim: true, lowercase: true, minlength: 3, maxlength: 20 },
    avatar: { type: String, default: "" },
    bio: { type: String, default: "" },
    gender: { type: String, enum: ["male", "female", "other", "prefer-not-to-say"], default: "prefer-not-to-say" },
    phone: { type: String, default: "" },
    // isActive defaults true — existing docs without this field are treated as active
    // by the sparse default. Using $or [true, null, undefined] check in login.
    isActive: { type: Boolean, default: true },
    visitedCount: { type: Number, default: 0 },
    badges: { type: [String], default: ["Explorer"] },
    preferences: {
      travelStyle: { type: String, default: "Backpacker" },
      budgetLevel: { type: String, default: "Mid" },
      interests: { type: [String], default: [] },
    },
    emailVerified: { type: Boolean, default: false },
    emailVerificationOTP: { type: String, select: false },
    emailVerificationOTPExpires: { type: Date, select: false },
    emailVerificationAttempts: { type: Number, default: 0, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    lastActiveLocation: { lat: Number, lng: Number, city: String },
    lastActiveAt: Date,
    checkedInDestinationId: String,
    checkedInPlaceName: String,
    checkedInAt: Date,
    blockedUserIds: { type: [String], default: [] },
    isPrivate: { type: Boolean, default: false },
  },
  { timestamps: true }
);

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

UserSchema.methods.comparePassword = function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

UserSchema.set("toJSON", {
  transform: (_doc, ret: any) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpires;
    return ret;
  },
});

export const User = mongoose.model<IUser>("User", UserSchema);
