import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcryptjs";

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  avatar?: string;
  bio?: string;
  gender?: string;
  phone?: string;
  visitedCount: number;
  badges: string[];
  preferences: {
    travelStyle: string;
    budgetLevel: string;
    interests: string[];
  };
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  lastActiveLocation?: {
    lat: number;
    lng: number;
    city?: string;
  };
  lastActiveAt?: Date;
  // "I'm traveling here now" manual check-in - the ONLY way live location is
  // ever shared. We deliberately never store or expose precise GPS
  // coordinates here - just a destination and an optional rough place name
  // the user typed themselves (e.g. "Baga Beach"), so nobody's exact
  // location is ever revealed.
  checkedInDestinationId?: string;
  checkedInPlaceName?: string;
  checkedInAt?: Date;
  // Users this account has blocked - excluded from both directions of the
  // travelers list and can't send connect requests either way.
  blockedUserIds?: string[];
  comparePassword(candidate: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    name: { type: String, required: true },
    avatar: { type: String, default: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80" },
    bio: { type: String, default: "Passionate adventurer ready to explore." },
    gender: { type: String, enum: ["male", "female", "other", "prefer-not-to-say"], default: "prefer-not-to-say" },
    phone: { type: String, default: "" },
    visitedCount: { type: Number, default: 0 },
    badges: { type: [String], default: ["Explorer"] },
    preferences: {
      travelStyle: { type: String, default: "Backpacker" },
      budgetLevel: { type: String, default: "Mid" },
      interests: { type: [String], default: [] },
    },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    lastActiveLocation: {
      lat: Number,
      lng: Number,
      city: String,
    },
    lastActiveAt: Date,
    checkedInDestinationId: String,
    checkedInPlaceName: String,
    checkedInAt: Date,
    blockedUserIds: { type: [String], default: [] },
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