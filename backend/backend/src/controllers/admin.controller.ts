import { Response } from "express";
import { User } from "../models/User.js";
import { Trip } from "../models/Trip.js";
import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { AuthedRequest } from "../middleware/auth.js";

// GET /api/admin/stats
// Returns counts and latest records for the admin dashboard.
export async function getStats(_req: AuthedRequest, res: Response) {
  const [totalUsers, totalTrips, totalPosts, totalComments] = await Promise.all([
    User.countDocuments(),
    Trip.countDocuments(),
    Post.countDocuments(),
    Comment.countDocuments(),
  ]);

  const [latestUsers, latestTrips, latestPosts] = await Promise.all([
    User.find().sort({ createdAt: -1 }).limit(10).select("name email avatar createdAt badges"),
    Trip.find().sort({ createdAt: -1 }).limit(10).populate("userId", "name email").select("destinationName status startDate endDate budget userId createdAt"),
    Post.find().sort({ createdAt: -1 }).limit(10).select("title userName destinationName likes commentsCount createdAt userId"),
  ]);

  res.json({
    stats: { totalUsers, totalTrips, totalPosts, totalComments },
    latestUsers,
    latestTrips,
    latestPosts,
  });
}

// GET /api/admin/users
// Returns all users (paginated).
export async function getUsers(req: AuthedRequest, res: Response) {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(),
  ]);

  res.json({ users, total, page, pages: Math.ceil(total / limit) });
}

// GET /api/admin/users/:id
export async function getUserById(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
}

// PUT /api/admin/users/:id
// Edit any user field (name, email, bio, avatar, badges, etc.)
export async function updateUser(req: AuthedRequest, res: Response) {
  const allowedFields = ["name", "email", "bio", "avatar", "gender", "phone", "badges", "visitedCount", "preferences"];
  const updates: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (field in req.body) updates[field] = req.body[field];
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
}

// DELETE /api/admin/users/:id
// Delete a user and cascade-delete their trips, posts, comments.
export async function deleteUser(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });

  await Promise.all([
    Trip.deleteMany({ userId: req.params.id }),
    Post.deleteMany({ userId: req.params.id }),
    Comment.deleteMany({ userId: req.params.id }),
    User.findByIdAndDelete(req.params.id),
  ]);

  res.json({ message: "User and all related data deleted successfully" });
}

// GET /api/admin/trips
export async function getTrips(req: AuthedRequest, res: Response) {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
  const skip = (page - 1) * limit;

  const [trips, total] = await Promise.all([
    Trip.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate("userId", "name email avatar"),
    Trip.countDocuments(),
  ]);

  res.json({ trips, total, page, pages: Math.ceil(total / limit) });
}

// DELETE /api/admin/trips/:id
export async function deleteTrip(req: AuthedRequest, res: Response) {
  const trip = await Trip.findByIdAndDelete(req.params.id);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  res.json({ message: "Trip deleted successfully" });
}

// GET /api/admin/posts
export async function getPosts(req: AuthedRequest, res: Response) {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
  const skip = (page - 1) * limit;

  const [posts, total] = await Promise.all([
    Post.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    Post.countDocuments(),
  ]);

  res.json({ posts, total, page, pages: Math.ceil(total / limit) });
}

// DELETE /api/admin/posts/:id
export async function deletePost(req: AuthedRequest, res: Response) {
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  await Comment.deleteMany({ postId: req.params.id });
  res.json({ message: "Post and its comments deleted successfully" });
}
