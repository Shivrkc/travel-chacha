import { Response } from "express";
import crypto from "crypto";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { sendResetPasswordEmail } from "../utils/mailer.js";
import { AuthedRequest } from "../middleware/auth.js";

export async function signup(req: AuthedRequest, res: Response) {
  const { email, password, name, travelStyle, budgetLevel, gender, phone } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }

  const user = await User.create({
    email,
    password,
    name: name || email.split("@")[0],
    gender: gender || "prefer-not-to-say",
    phone: phone || "",
    preferences: {
      travelStyle: travelStyle || "Backpacker",
      budgetLevel: budgetLevel || "Mid",
      interests: [],
    },
  });

  const token = signToken(user.id);
  res.status(201).json({ token, user });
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

  const token = signToken(user.id);
  res.json({ token, user });
}

export async function getProfile(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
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

// Called periodically by the frontend while a logged-in user browses the
// site (using their already-granted browser geolocation) so other users
// planning trips to the same destination can see "who's here right now"
// on the Community page.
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

// Step 1 of password reset: generate a one-time token, email a link containing
// it. We only ever store a hash of the token in the DB (never the raw value),
// same principle as password storage - if the DB ever leaked, the tokens
// inside it would be useless without the raw value that only the email holds.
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
    // Deliberately vague - don't reveal whether an email is registered
    return res.json(genericResponse);
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save();

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const resetUrl = `${frontendUrl}/reset-password/${rawToken}`;

  try {
    await sendResetPasswordEmail(user.email, resetUrl);
  } catch (err) {
    console.error("Failed to send password reset email:", err);
    // Still respond success-shaped to the client; the error is already logged
    // server-side for debugging. Don't leak email delivery failures to the
    // requester, since that itself can reveal account existence.
  }

  res.json(genericResponse);
}

// Step 2 of password reset: validate the raw token from the link against the
// stored hash + expiry, then set the new password.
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
    return res.status(400).json({ error: "This reset link is invalid or has expired. Please request a new one." });
  }

  user.password = password; // re-hashed automatically by the pre-save hook
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ message: "Password reset successful. You can now log in with your new password." });
}