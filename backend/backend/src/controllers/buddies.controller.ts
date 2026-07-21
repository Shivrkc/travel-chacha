import { Request, Response } from "express";
import { Buddy } from "../models/Buddy.js";

export async function listBuddies(_req: Request, res: Response) {
  const buddies = await Buddy.find();
  res.json(buddies);
}
