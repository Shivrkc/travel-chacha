import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { signup, login, getProfile, updateProfile } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/signup", asyncHandler(signup));
router.post("/login", asyncHandler(login));
router.get("/profile", requireAuth, asyncHandler(getProfile));
router.put("/profile", requireAuth, asyncHandler(updateProfile));

export default router;
