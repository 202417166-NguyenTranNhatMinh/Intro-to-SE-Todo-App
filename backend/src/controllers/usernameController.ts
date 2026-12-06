import { Response } from "express";
import {
  usernameAvailabilityResponseSchema,
  chooseUsernameResponseSchema,
} from "../contracts/auth";
import { AuthenticatedRequest } from "../middlewares/requireAuth";
import { checkUsername, chooseUsername } from "../services/usernameService";
import { sendSuccess } from "../utils/response";

export async function getUsernameAvailability(
  req: AuthenticatedRequest,
  res: Response,
) {
  return sendSuccess(
    res,
    await checkUsername(req.query),
    "Success",
    200,
    usernameAvailabilityResponseSchema,
  );
}

export async function confirmUsername(
  req: AuthenticatedRequest,
  res: Response,
) {
  return sendSuccess(
    res,
    await chooseUsername(req.userId!, req.body),
    "Username selected",
    200,
    chooseUsernameResponseSchema,
  );
}
