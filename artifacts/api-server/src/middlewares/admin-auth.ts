import type { Request, Response, NextFunction } from "express";
import crypto from "crypto";

/**
 * Derives the expected admin bearer token from the configured ADMIN_PASSWORD,
 * keyed by SESSION_SECRET. Returns null when no admin password is configured,
 * in which case admin auth is effectively disabled (open access).
 */
export function getExpectedAdminToken(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.SESSION_SECRET ?? "fallback-secret";
  if (!password) return null;
  return crypto.createHmac("sha256", secret).update(password).digest("hex");
}

/**
 * Express middleware that rejects requests lacking a valid admin bearer token.
 * When ADMIN_PASSWORD is not configured the middleware is a no-op so local
 * development without secrets keeps working.
 */
export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const expectedToken = getExpectedAdminToken();
  if (!expectedToken) {
    next();
    return;
  }
  const auth = req.headers.authorization;
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token || token !== expectedToken) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
