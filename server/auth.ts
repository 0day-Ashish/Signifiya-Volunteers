import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "./db";
const JWT_SECRET = process.env.JWT_SECRET || "signifya-attendance-secret-change-in-production";

export interface AuthPayload {
  adminId: string;
  email: string;
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    return decoded;
  } catch {
    return null;
  }
}

declare global {
  namespace Express {
    interface Request {
      admin?: { id: string; email: string; name: string };
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const auth = req.headers.authorization;
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }
  const admin = await prisma.admin.findUnique({ where: { id: payload.adminId } });
  if (!admin) {
    res.status(401).json({ error: "Admin not found" });
    return;
  }
  req.admin = { id: admin.id, email: admin.email, name: admin.name };
  next();
}
