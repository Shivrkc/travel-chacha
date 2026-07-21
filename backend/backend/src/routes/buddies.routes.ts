import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { listBuddies } from "../controllers/buddies.controller.js";

const router = Router();

router.get("/", asyncHandler(listBuddies));

export default router;
