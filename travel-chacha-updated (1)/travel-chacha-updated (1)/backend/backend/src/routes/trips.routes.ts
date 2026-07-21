import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { listTrips, createTrip, updateTrip, deleteTrip, addChecklistItem } from "../controllers/trips.controller.js";
import { listExpenses, addExpense } from "../controllers/expenses.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", asyncHandler(listTrips));
router.post("/", asyncHandler(createTrip));
router.put("/:id", asyncHandler(updateTrip));
router.delete("/:id", asyncHandler(deleteTrip));
router.post("/:id/checklist", asyncHandler(addChecklistItem));

// Nested under trips to match the frontend's /api/trips/:tripId/expenses calls
router.get("/:tripId/expenses", asyncHandler(listExpenses));
router.post("/:tripId/expenses", asyncHandler(addExpense));

export default router;
