import { Response } from "express";
import crypto from "crypto";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { sendResetPasswordEmail } from "../utils/mailer.js";
import { AuthedRequest } from "../middleware/auth.js";

const ADMIN_EMAIL = "onlycoders143@gmail.com";

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

function isAdminEmail(email: string): boolean {
  return email.toLowerCase() === ADMIN_EMAIL;
}

export async function signup(req: AuthedRequest, res: Response) {
  const { email, password, name, username, travelStyle, budgetLevel, gender, phone } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  if (!username) {
    return res.status(400).json({ error: "Username is required" });
  }

  const normalizedUsername = String(username).trim().toLowerCase();

  if (!USERNAME_REGEX.test(normalizedUsername)) {
    return res.status(400).json({
      error: "Username must be 3–20 characters and may only contain letters, numbers, and underscores",
    });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }

  const existingUsername = await User.findOne({ username: normalizedUsername });
  if (existingUsername) {
    return res.status(409).json({ error: "Username is already taken" });
  }

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const normalizedGender = (gender || "prefer-not-to-say").toLowerCase();
  const defaultAvatarMap: Record<string, string> = {
    male: `${frontendUrl}/assets/avatars/male-default.png`,
    female: `${frontendUrl}/assets/avatars/female-default.png`,
    other: `${frontendUrl}/assets/avatars/default-user.png`,
  };
  const defaultAvatar = defaultAvatarMap[normalizedGender] ?? `${frontendUrl}/assets/avatars/default-user.png`;

  const user = await User.create({
    email,
    password,
    name: name || email.split("@")[0],
    username: normalizedUsername,
    avatar: defaultAvatar,
    bio: "",
    gender: normalizedGender,
    phone: phone || "",
    preferences: {
      travelStyle: travelStyle || "Backpacker",
      budgetLevel: budgetLevel || "Mid",
      interests: [],
    },
  });

  const token = signToken(user.id);
  res.status(201).json({ token, user, isAdmin: isAdminEmail(user.email) });
}

export async function login(req: AuthedRequest, res: Response) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  // isActive defaults true for existing docs that predate the field
  if (user.isActive === false) {
    return res.status(403).json({ error: "Your account has been deactivated. Please contact support." });
  }

  const token = signToken(user.id);
  res.json({ token, user, isAdmin: isAdminEmail(user.email) });
}

export async function getProfile(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ ...user.toJSON(), isAdmin: isAdminEmail(user.email) });
}

export async function updateProfile(req: AuthedRequest, res: Response) {
  const allowedFields = ["name", "bio", "avatar", "preferences", "gender", "phone"];
  const updates: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (field in req.body) updates[field] = req.body[field];
  }

  const user = await User.findByIdAndUpdate(req.userId, updates, { new: true });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
}

export async function updatePresence(req: AuthedRequest, res: Response) {
  const { lat, lng, city } = req.body;
  if (typeof lat !== "number" || typeof lng !== "number") {
    return res.status(400).json({ error: "lat and lng are required numbers" });
  }

  await User.findByIdAndUpdate(req.userId, {
    lastActiveLocation: { lat, lng, city },
    lastActiveAt: new Date(),
  });

  res.json({ ok: true });
}

export async function forgotPassword(req: AuthedRequest, res: Response) {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const genericResponse = {
    message: "If an account exists for that email, a password reset link has been sent.",
  };

  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user) {
    return res.json(genericResponse);
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const resetUrl = `${frontendUrl}/reset-password/${rawToken}`;

  try {
    await sendResetPasswordEmail(user.email, resetUrl);
  } catch (err) {
    console.error("Failed to send password reset email:", err);
  }

  res.json(genericResponse);
}

export async function resetPassword(req: AuthedRequest, res: Response) {
  const { token } = req.params;
  const { password } = req.body;

  if (!password || password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+resetPasswordToken +resetPasswordExpires");

  if (!user) {
    return res
      .status(400)
      .json({ error: "This reset link is invalid or has expired. Please request a new one." });
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ message: "Password reset successful. You can now log in with your new password." });
}
