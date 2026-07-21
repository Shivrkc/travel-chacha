import { Response } from "express";
import { Trip } from "../models/Trip.js";
import { AuthedRequest } from "../middleware/auth.js";

// Only the trip's owner may read/edit it
async function findOwnedTrip(id: string, userId?: string) {
  const trip = await Trip.findById(id);
  if (!trip) return { trip: null, forbidden: false };
  if (trip.userId.toString() !== userId) return { trip: null, forbidden: true };
  return { trip, forbidden: false };
}

export async function listTrips(req: AuthedRequest, res: Response) {
  const trips = await Trip.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json(trips);
}

export async function createTrip(req: AuthedRequest, res: Response) {
  const trip = await Trip.create({ ...req.body, userId: req.userId, spent: 0 });
  res.status(201).json(trip);
}

export async function updateTrip(req: AuthedRequest, res: Response) {
  const { trip, forbidden } = await findOwnedTrip(req.params.id, req.userId);
  if (forbidden) return res.status(403).json({ error: "Not your trip" });
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  Object.assign(trip, req.body);
  await trip.save();
  res.json(trip);
}

export async function deleteTrip(req: AuthedRequest, res: Response) {
  const { trip, forbidden } = await findOwnedTrip(req.params.id, req.userId);
  if (forbidden) return res.status(403).json({ error: "Not your trip" });
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  await trip.deleteOne();
  res.json({ success: true });
}

export async function addChecklistItem(req: AuthedRequest, res: Response) {
  const { trip, forbidden } = await findOwnedTrip(req.params.id, req.userId);
  if (forbidden) return res.status(403).json({ error: "Not your trip" });
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  trip.packingChecklist.push({
    id: "pack_" + Date.now(),
    item: req.body.item,
    category: req.body.category || "Packing",
    checked: false,
  });
  await trip.save();
  res.json(trip);
}
