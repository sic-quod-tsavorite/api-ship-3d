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
