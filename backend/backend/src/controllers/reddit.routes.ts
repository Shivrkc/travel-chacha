import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getRedditDiscussions } from "../controllers/reddit.controller.js";

const router = Router();

router.get("/discussions", asyncHandler(getRedditDiscussions));

export default router;