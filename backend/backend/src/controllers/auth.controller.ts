import { Response } from "express";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { AuthedRequest } from "../middleware/auth.js";

export async function signup(req: AuthedRequest, res: Response) {
  const { email, password, name, travelStyle, budgetLevel } = req.body;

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
  const allowedFields = ["name", "bio", "avatar", "preferences"];
  const updates: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (field in req.body) updates[field] = req.body[field];
  }

  const user = await User.findByIdAndUpdate(req.userId, updates, { new: true });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
}
