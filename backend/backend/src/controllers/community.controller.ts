import { Response } from "express";
import { User } from "../models/User.js";
import { Trip } from "../models/Trip.js";
import { ConnectRequest } from "../models/ConnectRequest.js";
import { Report } from "../models/Report.js";
import { AuthedRequest } from "../middleware/auth.js";

// A manual check-in is considered "live" for this long. After this, it's
// treated as stale (user probably isn't there anymore) even if they never
// explicitly checked out. This is the auto-expire mechanism - no cron job
// needed, expiry is just evaluated at read time.
const CHECKIN_TTL_HOURS = 72;

// Computes a simple 0-5 match score between two trips to the same
// destination, so people who are likely to actually get along (similar
// budget, travel style, and interests) surface first in the live list.
function computeMatchScore(mine: any, theirs: any): number {
  if (!mine || !theirs) return 0;
  let score = 0;

  const myInterests: string[] = mine.interests || [];
  const theirInterests: string[] = theirs.interests || [];
  const sharedInterests = myInterests.filter((i) => theirInterests.includes(i));
  score += Math.min(2, sharedInterests.length);

  if (mine.travelStyle && mine.travelStyle === theirs.travelStyle) score += 1;
  if (mine.groupType && mine.groupType === theirs.groupType) score += 1;

  if (mine.budget && theirs.budget) {
    const diffRatio = Math.abs(mine.budget - theirs.budget) / Math.max(mine.budget, theirs.budget);
    if (diffRatio < 0.3) score += 1;
  }

  return score;
}

// GET /api/community/travelers?destinationId=goa
// LIVE = users who manually checked in to this destination and it hasn't expired.
// PLANNED = users with a saved, not-yet-completed Trip to this destination.
// Never returns precise coordinates - only destinationId + the rough place
// name the user typed themselves at check-in time (e.g. "Baga Beach").
export async function getTravelers(req: AuthedRequest, res: Response) {
  const { destinationId } = req.query;
  if (!destinationId || typeof destinationId !== "string") {
    return res.status(400).json({ error: "destinationId is required" });
  }

  const me = await User.findById(req.userId).select("blockedUserIds");
  const blockedByMe = new Set(me?.blockedUserIds || []);
  // Also exclude anyone who has blocked ME - fetched via reverse lookup.
  const blockedMe = await User.find({ blockedUserIds: req.userId }).select("_id");
  const excludedIds = new Set([...blockedByMe, ...blockedMe.map((u) => String(u._id)), String(req.userId)]);

  const checkinThreshold = new Date(Date.now() - CHECKIN_TTL_HOURS * 60 * 60 * 1000);
  const today = new Date().toISOString().slice(0, 10);

  const myTrip = await Trip.findOne({ userId: req.userId, destinationId }).sort({ createdAt: -1 }).lean();

  const liveUsersPromise = User.find({
    checkedInDestinationId: destinationId,
    checkedInAt: { $gt: checkinThreshold },
  }).select("name avatar checkedInAt checkedInPlaceName");

  const plannedTripsPromise = Trip.find({
    destinationId,
    status: { $ne: "completed" },
    endDate: { $gte: today },
  })
    .sort({ startDate: 1 })
    .populate("userId", "name avatar")
    .lean();

  const [liveUsersRaw, plannedTripsRaw] = await Promise.all([liveUsersPromise, plannedTripsPromise]);

  const liveUsers = liveUsersRaw.filter((u) => !excludedIds.has(String(u._id)));
  const plannedTrips = plannedTripsRaw.filter((t: any) => {
    const owner = t.userId;
    const ownerId = owner?._id?.toString?.();
    return ownerId && !excludedIds.has(ownerId);
  });

  // Pull existing connect requests between me and everyone in this list, so
  // the frontend can show the right button state (Connect / Request Sent /
  // Accept / Message) without a separate round trip per person.
  const candidateIds = [
    ...liveUsers.map((u) => String(u._id)),
    ...plannedTrips.map((t: any) => t.userId?._id?.toString?.()).filter(Boolean),
  ];
  const requests = await ConnectRequest.find({
    $or: [
      { fromUserId: req.userId, toUserId: { $in: candidateIds } },
      { toUserId: req.userId, fromUserId: { $in: candidateIds } },
    ],
  }).lean();

  const liveMap = new Map<string, any>();
  for (const u of liveUsers) {
    const theirTrip = await Trip.findOne({ userId: u._id, destinationId }).sort({ createdAt: -1 }).lean();
    liveMap.set(String(u._id), {
      userId: String(u._id),
      name: u.name,
      avatar: u.avatar,
      isLiveNow: true,
      placeName: u.checkedInPlaceName || undefined,
      tripDates: undefined,
      lastActiveAt: u.checkedInAt,
      matchScore: computeMatchScore(myTrip, theirTrip),
    });
  }

  const seenPlannedUserIds = new Set<string>();
  const planned: any[] = [];
  for (const trip of plannedTrips as any[]) {
    const owner = trip.userId;
    if (!owner || typeof owner !== "object") continue;
    const ownerId = owner._id?.toString?.();
    if (!ownerId || liveMap.has(ownerId) || seenPlannedUserIds.has(ownerId)) continue;
    seenPlannedUserIds.add(ownerId);

    planned.push({
      userId: ownerId,
      name: owner.name,
      avatar: owner.avatar,
      isLiveNow: false,
      placeName: undefined,
      tripDates: `${trip.startDate} to ${trip.endDate}`,
      lastActiveAt: trip.updatedAt,
      matchScore: computeMatchScore(myTrip, trip),
    });
  }

  const combined = [...liveMap.values(), ...planned];

  // Attach real connect-request state and sort best matches (and live-now
  // people) to the top.
  const result = combined
    .map((t) => {
      const outgoing = requests.find((r) => String(r.fromUserId) === String(req.userId) && String(r.toUserId) === t.userId);
      const incoming = requests.find((r) => String(r.toUserId) === String(req.userId) && String(r.fromUserId) === t.userId);
      let connectStatus: "none" | "pending_sent" | "pending_received" | "connected" = "none";
      let requestId: string | undefined;

      if (outgoing?.status === "accepted" || incoming?.status === "accepted") {
        connectStatus = "connected";
      } else if (outgoing?.status === "pending") {
        connectStatus = "pending_sent";
        requestId = String(outgoing._id);
      } else if (incoming?.status === "pending") {
        connectStatus = "pending_received";
        requestId = String(incoming._id);
      }

      return { ...t, connectStatus, requestId };
    })
    .sort((a, b) => {
      if (a.isLiveNow !== b.isLiveNow) return a.isLiveNow ? -1 : 1;
      return (b.matchScore || 0) - (a.matchScore || 0);
    });

  res.json(result);
}

// POST /api/community/checkin  { destinationId, placeName? }
// User explicitly declares "I'm traveling here now" for a board. placeName
// is optional, free-text, and rough by design (e.g. "Baga Beach") - we never
// ask for or store precise GPS coordinates here.
export async function checkIn(req: AuthedRequest, res: Response) {
  const { destinationId, placeName } = req.body;
  if (!destinationId || typeof destinationId !== "string") {
    return res.status(400).json({ error: "destinationId is required" });
  }

  const user = await User.findByIdAndUpdate(
    req.userId,
    {
      checkedInDestinationId: destinationId,
      checkedInPlaceName: typeof placeName === "string" ? placeName.slice(0, 60) : undefined,
      checkedInAt: new Date(),
    },
    { new: true }
  );
  if (!user) return res.status(404).json({ error: "User not found" });

  res.json({ destinationId: user.checkedInDestinationId, placeName: user.checkedInPlaceName, since: user.checkedInAt });
}

// DELETE /api/community/checkin
export async function checkOut(req: AuthedRequest, res: Response) {
  await User.findByIdAndUpdate(req.userId, {
    $unset: { checkedInDestinationId: "", checkedInAt: "", checkedInPlaceName: "" },
  });
  res.json({ ok: true });
}

// GET /api/community/checkin
// Tells the frontend the current user's own active check-in (if any), so the
// "I'm traveling here now" button can reflect the right state on load.
export async function getMyCheckin(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.userId).select("checkedInDestinationId checkedInAt checkedInPlaceName");
  if (!user) return res.status(404).json({ error: "User not found" });

  const threshold = new Date(Date.now() - CHECKIN_TTL_HOURS * 60 * 60 * 1000);
  const isActive = !!user.checkedInDestinationId && !!user.checkedInAt && user.checkedInAt > threshold;

  res.json(
    isActive
      ? { destinationId: user.checkedInDestinationId, placeName: user.checkedInPlaceName, since: user.checkedInAt }
      : { destinationId: null, placeName: null, since: null }
  );
}

// POST /api/community/connect  { toUserId, destinationId }
// Sends a connect request rather than opening chat directly - the recipient
// has to accept before either side can message the other.
export async function sendConnectRequest(req: AuthedRequest, res: Response) {
  const { toUserId, destinationId } = req.body;
  if (!toUserId || !destinationId) {
    return res.status(400).json({ error: "toUserId and destinationId are required" });
  }
  if (String(toUserId) === String(req.userId)) {
    return res.status(400).json({ error: "You can't connect with yourself" });
  }

  const targetUser = await User.findById(req.userId).select("blockedUserIds");
  if (targetUser?.blockedUserIds?.includes(String(toUserId))) {
    return res.status(403).json({ error: "You've blocked this user" });
  }

  const existing = await ConnectRequest.findOne({
    $or: [
      { fromUserId: req.userId, toUserId },
      { fromUserId: toUserId, toUserId: req.userId },
    ],
  });

  if (existing) {
    // If they already sent us one, accepting it is more useful than a duplicate pending request.
    if (existing.status === "pending" && String(existing.toUserId) === String(req.userId)) {
      existing.status = "accepted";
      await existing.save();
      return res.json(existing);
    }
    return res.json(existing);
  }

  const request = await ConnectRequest.create({ fromUserId: req.userId, toUserId, destinationId, status: "pending" });
  res.status(201).json(request);
}

// GET /api/community/connect/pending
// Incoming pending requests for the current user - powers the notification badge.
export async function listPendingConnectRequests(req: AuthedRequest, res: Response) {
  const requests = await ConnectRequest.find({ toUserId: req.userId, status: "pending" })
    .populate("fromUserId", "name avatar")
    .sort({ createdAt: -1 })
    .lean();

  res.json(
    requests.map((r: any) => ({
      id: String(r._id),
      fromUserId: String(r.fromUserId._id),
      fromUserName: r.fromUserId.name,
      fromUserAvatar: r.fromUserId.avatar,
      destinationId: r.destinationId,
      createdAt: r.createdAt,
    }))
  );
}

// POST /api/community/connect/:requestId/respond  { action: "accept" | "decline" }
export async function respondConnectRequest(req: AuthedRequest, res: Response) {
  const { requestId } = req.params;
  const { action } = req.body;
  if (!["accept", "decline"].includes(action)) {
    return res.status(400).json({ error: "action must be 'accept' or 'decline'" });
  }

  const request = await ConnectRequest.findById(requestId);
  if (!request || String(request.toUserId) !== String(req.userId)) {
    return res.status(404).json({ error: "Request not found" });
  }

  request.status = action === "accept" ? "accepted" : "declined";
  await request.save();
  res.json(request);
}

// POST /api/community/block  { userId }
export async function blockUser(req: AuthedRequest, res: Response) {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: "userId is required" });

  await User.findByIdAndUpdate(req.userId, { $addToSet: { blockedUserIds: userId } });
  res.json({ ok: true });
}

// POST /api/community/report  { userId, reason }
export async function reportUser(req: AuthedRequest, res: Response) {
  const { userId, reason } = req.body;
  if (!userId || !reason) return res.status(400).json({ error: "userId and reason are required" });

  await Report.create({ reporterId: req.userId, reportedUserId: userId, reason: String(reason).slice(0, 500) });
  res.json({ ok: true });
}