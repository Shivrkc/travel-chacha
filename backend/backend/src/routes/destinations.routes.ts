import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  listDestinations,
  getDestination,
  getDestinationContext,
} from "../controllers/destinations.controller.js";

const router = Router();

router.get("/", asyncHandler(listDestinations));
router.get("/:id/context", asyncHandler(getDestinationContext)); // dataset context endpoint
router.get("/:id", asyncHandler(getDestination));

export default router;
