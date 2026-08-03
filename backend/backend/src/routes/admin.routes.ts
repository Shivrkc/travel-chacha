import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getStats,
  getUsers,
  getUserById,
  updateUser,
  toggleUserStatus,
  deleteUser,
  getTrips,
  deleteTrip,
  getPosts,
  updatePost,
  togglePostHidden,
  deletePost,
  getComments,
  toggleCommentHidden,
  deleteComment,
} from "../controllers/admin.controller.js";
import {
  adminGetFollows,
  adminRemoveFollow,
  adminApproveFollow,
  adminRejectFollow,
} from "../controllers/follow.controller.js";

const router = Router();

// Every route is protected by requireAdmin which hits the DB to verify the caller.
router.get("/stats", requireAdmin, asyncHandler(getStats));

// Users
router.get("/users", requireAdmin, asyncHandler(getUsers));
router.get("/users/:id", requireAdmin, asyncHandler(getUserById));
router.put("/users/:id", requireAdmin, asyncHandler(updateUser));
router.patch("/users/:id/toggle-status", requireAdmin, asyncHandler(toggleUserStatus));
router.delete("/users/:id", requireAdmin, asyncHandler(deleteUser));

// Trips
router.get("/trips", requireAdmin, asyncHandler(getTrips));
router.delete("/trips/:id", requireAdmin, asyncHandler(deleteTrip));

// Posts
router.get("/posts", requireAdmin, asyncHandler(getPosts));
router.put("/posts/:id", requireAdmin, asyncHandler(updatePost));
router.patch("/posts/:id/toggle-hidden", requireAdmin, asyncHandler(togglePostHidden));
router.delete("/posts/:id", requireAdmin, asyncHandler(deletePost));

// Comments
router.get("/comments", requireAdmin, asyncHandler(getComments));
router.patch("/comments/:id/toggle-hidden", requireAdmin, asyncHandler(toggleCommentHidden));
router.delete("/comments/:id", requireAdmin, asyncHandler(deleteComment));

// Follow Management
router.get("/follows", requireAdmin, asyncHandler(adminGetFollows));
router.delete("/follows/:id", requireAdmin, asyncHandler(adminRemoveFollow));
router.patch("/follows/:id/approve", requireAdmin, asyncHandler(adminApproveFollow));
router.patch("/follows/:id/reject", requireAdmin, asyncHandler(adminRejectFollow));

export default router;
