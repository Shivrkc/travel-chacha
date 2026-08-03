import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getFollowers, getFollowing, getFollowCounts } from "../controllers/follow.controller.js";

const router = Router();

router.get("/followers/:userId", asyncHandler(getFollowers));
router.get("/following/:userId", asyncHandler(getFollowing));
router.get("/follow/counts/:userId", asyncHandler(getFollowCounts));

export default router;
