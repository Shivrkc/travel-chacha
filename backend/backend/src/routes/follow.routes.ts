import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  followUser,
  unfollowUser,
  getFollowStatus,
  getFollowers,
  getFollowing,
  acceptFollowRequest,
  rejectFollowRequest,
  getPendingRequests,
  getFollowCounts,
} from "../controllers/follow.controller.js";

const router = Router();

// All follow routes require authentication
router.post("/:userId", requireAuth, asyncHandler(followUser));
router.delete("/:userId", requireAuth, asyncHandler(unfollowUser));
router.get("/status/:userId", requireAuth, asyncHandler(getFollowStatus));
router.get("/requests", requireAuth, asyncHandler(getPendingRequests));
router.patch("/:requestId/accept", requireAuth, asyncHandler(acceptFollowRequest));
router.patch("/:requestId/reject", requireAuth, asyncHandler(rejectFollowRequest));

export default router;
