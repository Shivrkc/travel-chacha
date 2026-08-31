import { Router } from "express";
import { DestinationKnowledgeService } from "../services/DestinationKnowledgeService.js";

const router = Router();

// Get all knowledge for a destination
router.get("/:destination", async (req, res) => {
  try {
    const data = await DestinationKnowledgeService.getByDestination(
      req.params.destination
    );

    res.json({
      success: true,
      destination: req.params.destination,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("[Knowledge API] Error:", error);

    res.status(500).json({
      success: false,
      error: "Failed to retrieve destination knowledge",
    });
  }
});

// Get knowledge by category
router.get("/:destination/:category", async (req, res) => {
  try {
    const data = await DestinationKnowledgeService.getByCategory(
      req.params.destination,
      req.params.category
    );

    res.json({
      success: true,
      destination: req.params.destination,
      category: req.params.category,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("[Knowledge API] Category error:", error);

    res.status(500).json({
      success: false,
      error: "Failed to retrieve category knowledge",
    });
  }
});

export default router;