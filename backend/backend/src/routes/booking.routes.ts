import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { searchHotels, searchFlights, quotaStatus } from "../controllers/booking.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// requireAuth on all of these - price-search calls consume real (limited)
// API quota, so we don't want anonymous/bot traffic burning it.
router.get("/hotels", requireAuth, asyncHandler(searchHotels));
router.get("/flights", requireAuth, asyncHandler(searchFlights));
router.get("/quota-status", requireAuth, asyncHandler(quotaStatus));

export default router;