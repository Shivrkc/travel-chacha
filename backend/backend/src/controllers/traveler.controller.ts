import { Request, Response } from "express";
import TravelerLive from "../models/TravelerLive.js";


// 🟢 Go Live
export const goLive = async (req: Request, res: Response) => {
  const { locationName, lat, lng, budget, travelType, interests } = req.body;

  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hrs

  const traveler = await TravelerLive.findOneAndUpdate(
    { userId: req.user.id },
    {
      locationName,
      lat,
      lng,
      budget,
      travelType,
      interests,
      isActive: true,
      expiresAt,
    },
    { upsert: true, new: true }
  );

  res.json(traveler);
};

// 🔴 Go Offline
export const goOffline = async (req: Request, res: Response) => {
  await TravelerLive.findOneAndUpdate(
    { userId: req.user.id },
    { isActive: false }
  );

  res.json({ message: "Offline" });
};

// 🔍 Get Live Travelers
export const getLiveTravelers = async (req: Request, res: Response) => {
  const travelers = await TravelerLive.find({
    isActive: true,
    expiresAt: { $gt: new Date() },
  }).populate("userId", "name");

  res.json(travelers);
};