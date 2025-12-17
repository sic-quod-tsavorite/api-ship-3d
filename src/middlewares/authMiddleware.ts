// Imports
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Extend the Request interface to include a user property
declare module "express-serve-static-core" {
  interface Request {
    user?: {
      id: string;
      name: string;
      email: string;
      role: string;
      sessionStart: number;
    };
  }
}

/**
 * Middleware logic to verify the client jwt token
 * @param req
 * @param res
 * @param next
 */
export function verifyToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = req.cookies["auth-token"] as string;

  if (!token) {
    res.status(401).json({ error: "Access denied" });
    return;
  }

  try {
    const payload = jwt.verify(token, process.env.TOKEN_SECRET as string);

    if (typeof payload === "object") {
      req.user = {
        id: String(payload.id ?? ""),
        name: String(payload.name ?? ""),
        email: String(payload.email ?? ""),
        role: String(payload.role ?? "admin"),
        sessionStart: Number(payload.sessionStart ?? Date.now()),
      };
      next();
      return;
    }

    res.status(400).json({ error: "Invalid token payload" });
  } catch (err) {
    res
      .status(400)
      .json({ error: "Invalid token. Error: " + (err as Error).message });
  }
}

/**
 * Middleware to verify if user has super role
 * @param req
 * @param res
 * @param next
 */
export function verifySuper(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized: User not authenticated" });
    return;
  }

  if (req.user.role !== "super") {
    res
      .status(403)
      .json({ error: "Forbidden: Higher admin privileges required" });
    return;
  }

  next();
}

const ABSOLUTE_TIMEOUT = 8 * 60 * 60 * 1000; // 8 hours in ms

/**
 * Middleware to check if session has exceeded absolute timeout (8 hours)
 * @param req
 * @param res
 * @param next
 */
export function checkAbsoluteExpiry(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.sessionStart) {
    const sessionAge = Date.now() - req.user.sessionStart;
    if (sessionAge > ABSOLUTE_TIMEOUT) {
      res.clearCookie("auth-token");
      res.status(401).json({
        error: "Session expired",
        reason: "absolute_timeout",
      });
      return;
    }
  }
  next();
}

/**
 * Middleware to refresh JWT token (sliding window expiration)
 * @param req
 * @param res
 * @param next
 */
export function refreshToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.user) {
    const NODE_ENV = process.env.NODE_ENV;
    const newToken = jwt.sign(
      {
        name: req.user.name,
        email: req.user.email,
        id: req.user.id,
        role: req.user.role,
        sessionStart: req.user.sessionStart,
      },
      process.env.TOKEN_SECRET as string,
      { expiresIn: "15m" }
    );
    res.cookie("auth-token", newToken, {
      httpOnly: true,
      secure: NODE_ENV !== "development" && NODE_ENV !== "test",
      sameSite:
        NODE_ENV === "development" || NODE_ENV === "test" ? "lax" : "strict",
    });
  }
  next();
}
