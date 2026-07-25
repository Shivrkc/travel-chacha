import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getTravelers,
  checkIn,
  checkOut,
  getMyCheckin,
  sendConnectRequest,
  listPendingConnectRequests,
  respondConnectRequest,
  blockUser,
  reportUser,
} from "../controllers/community.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/travelers", requireAuth, asyncHandler(getTravelers));
router.get("/checkin", requireAuth, asyncHandler(getMyCheckin));
router.post("/checkin", requireAuth, asyncHandler(checkIn));
router.delete("/checkin", requireAuth, asyncHandler(checkOut));

router.post("/connect", requireAuth, asyncHandler(sendConnectRequest));
router.get("/connect/pending", requireAuth, asyncHandler(listPendingConnectRequests));
router.post("/connect/:requestId/respond", requireAuth, asyncHandler(respondConnectRequest));

router.post("/block", requireAuth, asyncHandler(blockUser));
router.post("/report", requireAuth, asyncHandler(reportUser));

export default router;