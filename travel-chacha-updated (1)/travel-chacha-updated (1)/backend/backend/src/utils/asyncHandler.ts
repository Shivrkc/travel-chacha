import { Request, Response, NextFunction, RequestHandler } from "express";

// Express 4 doesn't forward rejected promises to next() automatically.
// Wrap every async controller with this so errors reach errorHandler
// instead of hanging the request.
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
