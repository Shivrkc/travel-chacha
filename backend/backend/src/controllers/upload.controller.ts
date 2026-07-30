import { Response } from "express";
import { AuthedRequest } from "../middleware/auth.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";
import { User } from "../models/User.js";

export async function uploadAvatar(req: AuthedRequest, res: Response) {
  if (!req.file) {
    return res.status(400).json({ error: "No image file provided" });
  }

  const url = await uploadToCloudinary(req.file.buffer, "travel-chacha/avatars");

  // Persist immediately so the URL is stored even if the client doesn't call PUT /profile
  await User.findByIdAndUpdate(req.userId, { avatar: url });

  res.json({ url });
}
