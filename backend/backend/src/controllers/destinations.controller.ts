import { Request, Response } from "express";
import { Destination } from "../models/Destination.js";

export async function listDestinations(_req: Request, res: Response) {
  const destinations = await Destination.find();
  res.json(destinations);
}

export async function getDestination(req: Request, res: Response) {
  const destination = await Destination.findOne({ slug: req.params.id });
  if (!destination) return res.status(404).json({ error: "Destination not found" });
  res.json(destination);
}
