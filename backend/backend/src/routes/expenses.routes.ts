import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { deleteExpense } from "../controllers/expenses.controller.js";

const router = Router();

router.use(requireAuth);
router.delete("/:id", asyncHandler(deleteExpense));

export default router;
