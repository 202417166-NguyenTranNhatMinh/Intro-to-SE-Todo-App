import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { sessionClaimsSchema } from "../contracts/auth";
import { AppError } from "../utils/AppError";

export type AuthenticatedRequest = Request & {
  userId?: string;
};

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const token = req.cookies.session;

  if (!token) {
    return next(AppError.unauthorized());
  }

  try {
    const payload = sessionClaimsSchema.parse(jwt.verify(token, env.jwtSecret));
    req.userId = payload.sub ?? payload.userId;
    next();
  } catch {
    return next(AppError.unauthorized("Invalid or expired session"));
  }
}
