import { Response } from "express";
import mongoose from "mongoose";
import { AuthedRequest } from "../middleware/auth.js";
import { Follow } from "../models/Follow.js";
import { User } from "../models/User.js";

// ─── Helper ───────────────────────────────────────────────────────────────────

function toObjectId(id: string) {
  return new mongoose.Types.ObjectId(id);
}

// ─── POST /api/follow/:userId ─────────────────────────────────────────────────

export async function followUser(req: AuthedRequest, res: Response) {
  const followerId = req.userId!;
  const { userId: followingId } = req.params;

  // Prevent self-follow
  if (followerId === followingId) {
    return res.status(400).json({ error: "You cannot follow yourself" });
  }

  // Verify target user exists
  const targetUser = await User.findById(followingId).select("isPrivate name username");
  if (!targetUser) return res.status(404).json({ error: "User not found" });

  // Check for existing follow record
  const existing = await Follow.findOne({
    followerId: toObjectId(followerId),
    followingId: toObjectId(followingId),
  });

  if (existing) {
    if (existing.status === "accepted") return res.status(400).json({ error: "Already following" });
    if (existing.status === "pending") return res.status(400).json({ error: "Follow request already sent" });
    // If previously rejected, allow re-follow by updating status
    existing.status = targetUser.isPrivate ? "pending" : "accepted";
    await existing.save();
    return res.json({ status: existing.status });
  }

  const status = targetUser.isPrivate ? "pending" : "accepted";
  await Follow.create({
    followerId: toObjectId(followerId),
    followingId: toObjectId(followingId),
    status,
  });

  return res.json({ status });
}

// ─── DELETE /api/follow/:userId ───────────────────────────────────────────────

export async function unfollowUser(req: AuthedRequest, res: Response) {
  const followerId = req.userId!;
  const { userId: followingId } = req.params;

  await Follow.deleteOne({
    followerId: toObjectId(followerId),
    followingId: toObjectId(followingId),
  });

  return res.json({ success: true });
}

// ─── GET /api/follow/status/:userId ──────────────────────────────────────────

export async function getFollowStatus(req: AuthedRequest, res: Response) {
  const followerId = req.userId!;
  const { userId: followingId } = req.params;

  if (followerId === followingId) {
    return res.json({ status: "self" });
  }

  const record = await Follow.findOne({
    followerId: toObjectId(followerId),
    followingId: toObjectId(followingId),
  });

  return res.json({ status: record ? record.status : "none" });
}

// ─── GET /api/followers/:userId ───────────────────────────────────────────────

export async function getFollowers(req: AuthedRequest, res: Response) {
  const { userId } = req.params;

  const records = await Follow.find({
    followingId: toObjectId(userId),
    status: "accepted",
  })
    .populate("followerId", "name username avatar lastActiveLocation")
    .lean();

  const followers = records.map((r: any) => {
    const u = r.followerId;
    return {
      id: u._id.toString(),
      name: u.name,
      username: u.username || null,
      avatar: u.avatar || "",
      city: u.lastActiveLocation?.city || "",
    };
  });

  return res.json(followers);
}

// ─── GET /api/following/:userId ───────────────────────────────────────────────

export async function getFollowing(req: AuthedRequest, res: Response) {
  const { userId } = req.params;

  const records = await Follow.find({
    followerId: toObjectId(userId),
    status: "accepted",
  })
    .populate("followingId", "name username avatar lastActiveLocation")
    .lean();

  const following = records.map((r: any) => {
    const u = r.followingId;
    return {
      id: u._id.toString(),
      name: u.name,
      username: u.username || null,
      avatar: u.avatar || "",
      city: u.lastActiveLocation?.city || "",
    };
  });

  return res.json(following);
}

// ─── PATCH /api/follow/:requestId/accept ─────────────────────────────────────

export async function acceptFollowRequest(req: AuthedRequest, res: Response) {
  const { requestId } = req.params;
  const userId = req.userId!;

  const record = await Follow.findById(requestId);
  if (!record) return res.status(404).json({ error: "Follow request not found" });
  if (record.followingId.toString() !== userId) return res.status(403).json({ error: "Forbidden" });
  if (record.status !== "pending") return res.status(400).json({ error: "Request is not pending" });

  record.status = "accepted";
  await record.save();

  return res.json({ success: true });
}

// ─── PATCH /api/follow/:requestId/reject ─────────────────────────────────────

export async function rejectFollowRequest(req: AuthedRequest, res: Response) {
  const { requestId } = req.params;
  const userId = req.userId!;

  const record = await Follow.findById(requestId);
  if (!record) return res.status(404).json({ error: "Follow request not found" });
  if (record.followingId.toString() !== userId) return res.status(403).json({ error: "Forbidden" });

  record.status = "rejected";
  await record.save();

  return res.json({ success: true });
}

// ─── GET /api/follow/requests (incoming pending requests for logged-in user) ──

export async function getPendingRequests(req: AuthedRequest, res: Response) {
  const userId = req.userId!;

  const records = await Follow.find({
    followingId: toObjectId(userId),
    status: "pending",
  })
    .populate("followerId", "name username avatar lastActiveLocation")
    .lean();

  const requests = records.map((r: any) => {
    const u = r.followerId;
    return {
      requestId: r._id.toString(),
      id: u._id.toString(),
      name: u.name,
      username: u.username || null,
      avatar: u.avatar || "",
      city: u.lastActiveLocation?.city || "",
    };
  });

  return res.json(requests);
}

// ─── GET /api/follow/counts/:userId ──────────────────────────────────────────

export async function getFollowCounts(req: AuthedRequest, res: Response) {
  const { userId } = req.params;

  const [followersCount, followingCount] = await Promise.all([
    Follow.countDocuments({ followingId: toObjectId(userId), status: "accepted" }),
    Follow.countDocuments({ followerId: toObjectId(userId), status: "accepted" }),
  ]);

  return res.json({ followersCount, followingCount });
}

// ─── Admin: GET /api/admin/follows ───────────────────────────────────────────

export async function adminGetFollows(req: AuthedRequest, res: Response) {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
  const skip = (page - 1) * limit;
  const statusFilter = (req.query.status as string) || "all";

  const query: Record<string, any> = {};
  if (statusFilter !== "all") query.status = statusFilter;

  const [records, total] = await Promise.all([
    Follow.find(query)
      .populate("followerId", "name username avatar")
      .populate("followingId", "name username avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Follow.countDocuments(query),
  ]);

  return res.json({ records, total, page, pages: Math.ceil(total / limit) });
}

// ─── Admin: DELETE /api/admin/follows/:id ────────────────────────────────────

export async function adminRemoveFollow(req: AuthedRequest, res: Response) {
  await Follow.findByIdAndDelete(req.params.id);
  return res.json({ success: true });
}

// ─── Admin: PATCH /api/admin/follows/:id/approve ─────────────────────────────

export async function adminApproveFollow(req: AuthedRequest, res: Response) {
  const record = await Follow.findById(req.params.id);
  if (!record) return res.status(404).json({ error: "Not found" });
  record.status = "accepted";
  await record.save();
  return res.json({ success: true });
}

// ─── Admin: PATCH /api/admin/follows/:id/reject ──────────────────────────────

export async function adminRejectFollow(req: AuthedRequest, res: Response) {
  const record = await Follow.findById(req.params.id);
  if (!record) return res.status(404).json({ error: "Not found" });
  record.status = "rejected";
  await record.save();
  return res.json({ success: true });
}
