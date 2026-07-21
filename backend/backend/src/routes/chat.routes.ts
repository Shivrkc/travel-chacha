import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { listMessages, sendMessage } from "../controllers/chat.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/:chatId/messages", asyncHandler(listMessages));
router.post("/:chatId/messages", asyncHandler(sendMessage));

export default router;
