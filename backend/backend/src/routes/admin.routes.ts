import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getStats,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  getTrips,
  deleteTrip,
  getPosts,
  deletePost,
} from "../controllers/admin.controller.js";

const router = Router();

// Every single admin route is protected by requireAdmin which hits the DB
// to confirm the caller's email is onlycoders143@gmail.com.
router.get("/stats", requireAdmin, asyncHandler(getStats));
router.get("/users", requireAdmin, asyncHandler(getUsers));
router.get("/users/:id", requireAdmin, asyncHandler(getUserById));
router.put("/users/:id", requireAdmin, asyncHandler(updateUser));
router.delete("/users/:id", requireAdmin, asyncHandler(deleteUser));
router.get("/trips", requireAdmin, asyncHandler(getTrips));
router.delete("/trips/:id", requireAdmin, asyncHandler(deleteTrip));
router.get("/posts", requireAdmin, asyncHandler(getPosts));
router.delete("/posts/:id", requireAdmin, asyncHandler(deletePost));

export default router;
