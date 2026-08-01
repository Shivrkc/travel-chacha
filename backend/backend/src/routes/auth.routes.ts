import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  signup,
  login,
  getProfile,
  updateProfile,
  updatePresence,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/signup", asyncHandler(signup));
router.post("/login", asyncHandler(login));
router.post("/verify-email", asyncHandler(verifyEmail));
router.post("/resend-verification", asyncHandler(resendVerification));
router.get("/profile", requireAuth, asyncHandler(getProfile));
router.put("/profile", requireAuth, asyncHandler(updateProfile));
router.put("/presence", requireAuth, asyncHandler(updatePresence));
router.post("/forgot-password", asyncHandler(forgotPassword));
router.post("/reset-password/:token", asyncHandler(resetPassword));

export default router;
