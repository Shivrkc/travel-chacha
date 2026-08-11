import { Request, Response } from "express";
import { Destination } from "../models/Destination.js";
import { getAllDestinations, getDestinationById, buildAIContext } from "../utils/datasetLoader.js";

/**
 * List all destinations.
 * First tries the dataset (JSON), falls back to MongoDB.
 */
export async function listDestinations(_req: Request, res: Response) {
  try {
    const datasetDests = getAllDestinations();
    if (datasetDests.length > 0) {
      return res.json(datasetDests);
    }
    // Fallback to MongoDB
    const destinations = await Destination.find();
    res.json(destinations);
  } catch (err) {
    const destinations = await Destination.find();
    res.json(destinations);
  }
}

/**
 * Get a single destination with full enriched dataset context.
 * Returns destination + hotels, restaurants, attractions, activities,
 * weather, hidden gems, packing, shopping, local food, festivals, FAQs.
 */
export async function getDestination(req: Request, res: Response) {
  try {
    const id = req.params.id;
    const datasetDest = getDestinationById(id);

    if (datasetDest) {
      // Return enriched context from dataset
      const context = buildAIContext(id);
      return res.json({ ...datasetDest, _enriched: context });
    }

    // Fallback to MongoDB
    const destination = await Destination.findOne({ slug: id });
    if (!destination) return res.status(404).json({ error: "Destination not found" });
    res.json(destination);
  } catch (err) {
    const destination = await Destination.findOne({ slug: req.params.id });
    if (!destination) return res.status(404).json({ error: "Destination not found" });
    res.json(destination);
  }
}

/**
 * Get just the enriched dataset context for a destination
 * (used internally by AI trip planner).
 */
export async function getDestinationContext(req: Request, res: Response) {
  const { id } = req.params;
  const { from } = req.query as { from?: string };
  const context = buildAIContext(id, from);
  if (!context) return res.status(404).json({ error: "Destination not found in dataset" });
  res.json(context);
}
