import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { avatarUpload } from "../utils/cloudinary.js";
import { uploadAvatar } from "../controllers/upload.controller.js";

const router = Router();

router.post("/avatar", requireAuth, avatarUpload.single("avatar"), asyncHandler(uploadAvatar));

export default router;
