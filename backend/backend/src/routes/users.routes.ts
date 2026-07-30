import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { searchUsers, getPublicProfile } from "../controllers/users.controller.js";

const router = Router();

// Order matters: /search must come before /:username to avoid catching "search" as a username
router.get("/search", asyncHandler(searchUsers));
router.get("/:username", asyncHandler(getPublicProfile));

export default router;
