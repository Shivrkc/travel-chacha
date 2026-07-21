import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt.js";

export interface AuthedRequest extends Request {
  userId?: string;
}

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
