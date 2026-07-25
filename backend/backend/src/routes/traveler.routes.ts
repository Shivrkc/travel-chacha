import express from "express";
import {
  goLive,
  goOffline,
  getLiveTravelers
} from "../controllers/traveler.controller.js";

const router = express.Router();

router.post("/live", goLive);
router.post("/offline", goOffline);
router.get("/live", getLiveTravelers);

export default router;