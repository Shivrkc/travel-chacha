import { Router } from "express";
import { getRedditDiscussions } from "../controllers/reddit.controller.js";

const router = Router();

router.get("/discussions", getRedditDiscussions);

export default router;