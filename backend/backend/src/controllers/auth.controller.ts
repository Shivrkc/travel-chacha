import { Response } from "express";
import crypto from "crypto";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { sendResetPasswordEmail, sendVerificationEmail } from "../utils/mailer.js";
import { AuthedRequest } from "../middleware/auth.js";

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds

function generateOTP(): string {
  // Cryptographically secure 6-digit numeric OTP
  const bytes = crypto.randomBytes(4);
  const num = bytes.readUInt32BE(0) % 1_000_000;
  return num.toString().padStart(6, "0");
}

function hashOTP(otp: string): string {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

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

  // Generate and store hashed OTP for email verification
  const otp = generateOTP();
  user.emailVerificationOTP = hashOTP(otp);
  user.emailVerificationOTPExpires = new Date(Date.now() + OTP_EXPIRY_MS);
  user.emailVerificationAttempts = 0;
  await user.save();

  try {
    await sendVerificationEmail(user.email, otp);
  } catch (err) {
    console.error("Failed to send verification email:", err);
    // Still return success so user can use resend
  }

  res.status(201).json({
    requiresVerification: true,
    email: user.email,
    message: "Account created. Please verify your email to continue.",
  });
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

  // Block login until email is verified (existing users without the field are treated as verified)
  if (user.emailVerified === false) {
    return res.status(403).json({
      error: "Please verify your email before logging in.",
      requiresVerification: true,
      email: user.email,
    });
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
  const allowedFields = ["name", "bio", "avatar", "preferences", "gender", "phone", "isPrivate"];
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

export async function verifyEmail(req: AuthedRequest, res: Response) {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ error: "Email and OTP are required" });
  }

  const user = await User.findOne({ email: String(email).toLowerCase() }).select(
    "+emailVerificationOTP +emailVerificationOTPExpires +emailVerificationAttempts"
  );

  if (!user) {
    return res.status(404).json({ error: "No account found with this email" });
  }

  if (user.emailVerified) {
    return res.status(400).json({ error: "Your email is already verified." });
  }

  if (!user.emailVerificationOTP || !user.emailVerificationOTPExpires) {
    return res.status(400).json({ error: "No verification code found. Please request a new one." });
  }

  const attempts = user.emailVerificationAttempts ?? 0;
  if (attempts >= OTP_MAX_ATTEMPTS) {
    return res.status(429).json({
      error: "Too many incorrect attempts. Please request a new verification code.",
    });
  }

  if (new Date() > user.emailVerificationOTPExpires) {
    return res.status(400).json({ error: "Verification code expired. Please request a new one." });
  }

  if (hashOTP(String(otp)) !== user.emailVerificationOTP) {
    user.emailVerificationAttempts = attempts + 1;
    await user.save();
    const remaining = OTP_MAX_ATTEMPTS - (attempts + 1);
    if (remaining <= 0) {
      return res.status(429).json({
        error: "Too many incorrect attempts. Please request a new verification code.",
      });
    }
    return res.status(400).json({ error: "Incorrect verification code." });
  }

  // OTP is valid — mark as verified and clear OTP fields
  user.emailVerified = true;
  user.emailVerificationOTP = undefined;
  user.emailVerificationOTPExpires = undefined;
  user.emailVerificationAttempts = 0;
  await user.save();

  const token = signToken(user.id);
  // Re-fetch to get clean user object (no sensitive select fields)
  const cleanUser = await User.findById(user.id);
  res.json({ token, user: cleanUser, isAdmin: isAdminEmail(user.email) });
}

export async function resendVerification(req: AuthedRequest, res: Response) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const user = await User.findOne({ email: String(email).toLowerCase() }).select(
    "+emailVerificationOTP +emailVerificationOTPExpires +emailVerificationAttempts"
  );

  if (!user) {
    return res.status(404).json({ error: "No account found with this email" });
  }

  if (user.emailVerified) {
    return res.status(400).json({ error: "Your email is already verified." });
  }

  // Enforce 60-second cooldown
  if (
    user.emailVerificationOTPExpires &&
    user.emailVerificationOTPExpires.getTime() - OTP_EXPIRY_MS + RESEND_COOLDOWN_MS > Date.now()
  ) {
    return res.status(429).json({ error: "Please wait before requesting a new code." });
  }

  const otp = generateOTP();
  user.emailVerificationOTP = hashOTP(otp);
  user.emailVerificationOTPExpires = new Date(Date.now() + OTP_EXPIRY_MS);
  user.emailVerificationAttempts = 0;
  await user.save();

  try {
    await sendVerificationEmail(user.email, otp);
  } catch (err) {
    console.error("Failed to resend verification email:", err);
    return res.status(500).json({ error: "Failed to send email. Please try again." });
  }

  res.json({ message: "A new verification code has been sent to your email." });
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
