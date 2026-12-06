import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "./requireAuth";
import { findUserById } from "../repo/userRepo";
import { AppError } from "../utils/AppError";

export async function requireUsername(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const user = await findUserById(req.userId!);
    if (!user) throw AppError.unauthorized("User no longer exists");
    if (!user.username)
      throw AppError.forbidden(
        "Choose a username before using the application",
      );
    next();
  } catch (error) {
    next(error);
  }
}
