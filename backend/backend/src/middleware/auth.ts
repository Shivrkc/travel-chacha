import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt.js";
import { User } from "../models/User.js";

export interface AuthedRequest extends Request {
  userId?: string;
}

const ADMIN_EMAIL = "onlycoders143@gmail.com";

// Requires a valid Bearer token. Rejects the request if missing/invalid.
export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const payload = verifyToken(token);
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// Reads the token if present but doesn't reject the request if it's missing.
// Useful for routes like community posts that work for guests but personalize for logged-in users.
export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (token) {
    try {
      req.userId = verifyToken(token).sub;
    } catch {
      // ignore invalid token, treat as guest
    }
  }
  next();
}

// Requires the authenticated user to be the admin (verified by email in DB).
// Always checks the DB — never trusts a frontend flag.
export async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.sub).select("email");
    if (!user || user.email.toLowerCase() !== ADMIN_EMAIL) {
      return res.status(403).json({ error: "Forbidden: Admin access only" });
    }
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(403).json({ error: "Forbidden: Admin access only" });
  }
}
