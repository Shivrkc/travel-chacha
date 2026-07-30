import { Response } from "express";
import { AuthedRequest } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { Trip } from "../models/Trip.js";
import { Post } from "../models/Post.js";

// GET /api/users/search?query=
export async function searchUsers(req: AuthedRequest, res: Response) {
  const query = (req.query.query as string || "").trim();
  if (!query) return res.json([]);

  const regex = new RegExp(query, "i");
  const users = await User.find({
    $or: [{ username: regex }, { name: regex }],
  })
    .select("username name avatar bio")
    .limit(20)
    .lean();

  res.json(users.map((u: any) => ({
    id: u._id.toString(),
    username: u.username || null,
    name: u.name,
    avatar: u.avatar || "",
    bio: u.bio || "",
  })));
}

// GET /api/users/:username
export async function getPublicProfile(req: AuthedRequest, res: Response) {
  const { username } = req.params;

  const user = await User.findOne({ username: username.toLowerCase() })
    .select("username name avatar bio createdAt badges")
    .lean();

  if (!user) return res.status(404).json({ error: "User not found" });

  const [tripCount, postCount] = await Promise.all([
    Trip.countDocuments({ userId: (user as any)._id }),
    Post.countDocuments({ userId: (user as any)._id }),
  ]);

  res.json({
    id: (user as any)._id.toString(),
    username: (user as any).username,
    name: user.name,
    avatar: user.avatar || "",
    bio: user.bio || "",
    badges: (user as any).badges || [],
    memberSince: (user as any).createdAt,
    totalTrips: tripCount,
    communityPosts: postCount,
  });
}
