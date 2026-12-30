import { emailRequest, resetRequest, loginRequest, registerRequest, verifyEmailRequest } from "../contracts/auth";
import { validate } from "../utils/validate";
import { forgotPassword, resetPassword, loginAccount, registerAccount, verifyEmail } from "../services/auth/authService";
import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { env } from "../config/env";
import { currentUserResponseSchema } from "../contracts/auth";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/response";
import {
  createGoogleAuthorizationUrl,
  signInWithGoogleCode,
} from "../services/auth/authService";
import { findUserById } from "../repo/userRepo";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax" as const,
};

export function startGoogleLogin(req: Request, res: Response) {
  const state = crypto.randomBytes(32).toString("hex");

  res.cookie("oauth_state", state, {
    ...COOKIE_OPTIONS,
    maxAge: 10 * 60 * 1000,
    path: "/api/auth/google/callback",
  });

  res.redirect(createGoogleAuthorizationUrl(state));
}

export async function googleCallback(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const code = typeof req.query.code === "string" ? req.query.code : null;
    const state = typeof req.query.state === "string" ? req.query.state : null;

    if (!code || !state || state !== req.cookies.oauth_state) {
      return res.redirect(`${env.frontendUrl}/?authError=invalid_state`);
    }

    res.clearCookie("oauth_state", {
      path: "/api/auth/google/callback",
    });

    const { sessionToken } = await signInWithGoogleCode(code);

    res.cookie("session", sessionToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    return res.redirect(`${env.frontendUrl}/personal`);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "23505") {
      return res.redirect(env.frontendUrl + "/login?authError=password");
    }
    next(error);
  }
}

export async function getCurrentUser(
  req: Request & { userId?: string },
  res: Response,
  next: NextFunction,
) {
  try {
    const user = await findUserById(req.userId!);

    if (!user) {
      throw AppError.unauthorized("User no longer exists");
    }

    return sendSuccess(
      res,
      { user },
      "Success",
      200,
      currentUserResponseSchema,
    );
  } catch (error) {
    next(error);
  }
}

export function logout(req: Request, res: Response) {
  res.clearCookie("session", { path: "/" });
  res.status(204).send();
}

export async function register(req: Request, res: Response) {
  const { email, fullName, password } = validate(registerRequest, req.body);
  await registerAccount(email, fullName, password);
  return sendSuccess(res, { registered: true, authenticated: false }, "Verification email sent", 201);
}

export async function confirmEmail(req: Request, res: Response) {
  const { token } = validate(verifyEmailRequest, req.body);
  await verifyEmail(token);
  return sendSuccess(res, { verified: true }, "Email verified");
}

export async function login(req: Request, res: Response) {
  const { email, password } = validate(loginRequest, req.body);
  const { user, sessionToken } = await loginAccount(email, password);
  res.cookie("session", sessionToken, { ...COOKIE_OPTIONS, maxAge: 604800000, path: "/" });
  return sendSuccess(res, { user }, "Success", 200, currentUserResponseSchema);
}

export function requestReset(req: Request, res: Response) {
  const { email } = validate(emailRequest, req.body);
  // Start the lookup only after the same response has been sent for every address.
  res.once("finish", () => {
    void forgotPassword(email).catch(() => {
      console.error("Password recovery failed. Check the database and email service.");
    });
  });
  return sendSuccess(res, { accepted: true }, "Request accepted", 202);
}

export async function confirmReset(req: Request, res: Response) {
  const { token, password } = validate(resetRequest, req.body);
  await resetPassword(token, password);
  res.clearCookie("session", { path: "/" });
  return sendSuccess(res, { reset: true });
}
