import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { generateTrip, askChacha } from "../controllers/ai.controller.js";

const router = Router();

// Both are open (no login required) - generating a preview and chatting with
// Chacha don't touch personal data. Saving a generated trip does require auth
// (see POST /api/trips).
router.post("/trips/generate", asyncHandler(generateTrip));
router.post("/chat/ask", asyncHandler(askChacha));

export default router;
