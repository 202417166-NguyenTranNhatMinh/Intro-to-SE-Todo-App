import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { AppError } from "../../utils/AppError";
import { issueReset, consumeReset, findCredentials, findUserById } from "../../repo/userRepo";
import { createPendingRegistration, removePendingRegistration, confirmPendingRegistration, findPendingPassword } from "../../repo/registrationRepo";
import { requireVerificationEmailService, sendVerificationEmail } from "./verificationEmail";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { upsertGoogleUser } from "../../repo/userRepo";

const googleClient = new OAuth2Client(
  env.googleClientId,
  env.googleClientSecret,
  env.googleCallbackUrl,
);

export function createGoogleAuthorizationUrl(state: string): string {
  return googleClient.generateAuthUrl({
    access_type: "online",
    scope: ["openid", "email", "profile"],
    state,
    prompt: "select_account",
  });
}

export async function signInWithGoogleCode(code: string) {
  const { tokens } = await googleClient.getToken(code);

  if (!tokens.id_token) {
    throw new Error("Google did not return an ID token");
  }

  const ticket = await googleClient.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.googleClientId,
  });

  const payload = ticket.getPayload();

  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new Error("Google account has no verified email");
  }

  const user = await upsertGoogleUser({
    googleId: payload.sub,
    email: payload.email,
    displayName: payload.name ?? payload.email,
    avatarUrl: payload.picture ?? null,
  });

  return { user, sessionToken: createSession(user.id) };
}

function createSession(id: string) {
  return jwt.sign({}, env.jwtSecret, {
    subject: id,
    expiresIn: "7d",
  });
}

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt);
  return "scrypt-v1$" + salt + "$" + key.toString("hex");
}

export async function registerAccount(email: string, fullName: string, password: string) {
  requireVerificationEmailService();
  const token = randomBytes(32).toString("hex");
  const verificationDigest = digest(token);
  const created = await createPendingRegistration(email, fullName, await hashPassword(password), verificationDigest);
  if (!created) throw AppError.conflict("This email already has an account or a pending registration.");
  try {
    await sendVerificationEmail(email, token);
  } catch (error) {
    // Allow a fresh registration if the email could not be sent.
    await removePendingRegistration(verificationDigest);
    throw error;
  }
}

export async function verifyEmail(token: string) {
  if (!(await confirmPendingRegistration(digest(token)))) {
    throw AppError.badRequest("Invalid or expired verification link.");
  }
}

export async function loginAccount(email: string, password: string) {
  const account = await findCredentials(email);
  const pendingHash = account ? undefined : await findPendingPassword(email);
  const [, salt, hash] = (account?.password_hash ?? pendingHash)?.split("$") ?? [];
  const key = await derive(password, salt ?? randomBytes(16).toString("hex"));
  if (!account && pendingHash && hash && timingSafeEqual(key, Buffer.from(hash, "hex"))) {
    throw AppError.forbidden("Verify your email before signing in.");
  }
  if (!account || !hash || !timingSafeEqual(key, Buffer.from(hash, "hex"))) {
    throw AppError.unauthorized("Incorrect email or password.");
  }
  const user = await findUserById(account.id);
  if (!user) throw AppError.unauthorized();
  return { user, sessionToken: createSession(user.id) };
}

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function forgotPassword(email: string) {
  if (!env.resendApiKey || !env.resendFrom) throw AppError.serviceUnavailable("Email service is unavailable.");
  const account = await findCredentials(email);
  if (!account) return;
  const google = account.password_hash === null;
  const url = new URL("/login", env.frontendUrl);
  if (!google) {
    const token = randomBytes(32).toString("hex");
    if (!(await issueReset(email, digest(token)))) return;
    url.pathname = "/reset-password";
    url.searchParams.set("token", token);
  }
  const link = url.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  const title = google ? "You signed up with Google" : "Reset your password";
  const message = google
    ? "Your PulseFlow account uses Google sign-in. There’s no PulseFlow password to reset. Select Continue with Google on the sign-in page."
    : "We received a request to reset your PulseFlow password. Choose a new password below.";
  const action = google ? "Back to sign in" : "Reset password";
  const html = `<div style="background:#eef2f7;padding:32px 12px;font-family:Inter,Arial,sans-serif;text-align:center">
    <div style="max-width:480px;margin:auto;background:white;border:1px solid #e2e8f0;border-radius:16px;padding:32px 20px;color:#0f172a">
      <table role="presentation" cellpadding="0" cellspacing="0" style="float:none;margin:0 auto 0 0">
        <tr>
          <td align="center" width="26" height="26" style="background:#2563eb;border-radius:8px;color:white;font:bold 18px/26px Arial,sans-serif">&#10003;</td>
          <td style="padding-left:10px;font-size:15px;font-weight:700;letter-spacing:-0.25px">PulseFlow</td>
        </tr>
      </table>
      <h1 style="font-size:27px;line-height:1.25;letter-spacing:-0.8px;margin:28px 0 9px">${title}</h1>
      <p style="font-size:14px;line-height:22px;color:#475569;margin:0 auto 24px;max-width:400px">${message}</p>
      <a href="${link}" style="display:inline-block;background:#2563eb;color:white;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none">${action}</a>
    </div></div>`;
  const response = await fetch("https://api.resend.com/emails", {
    signal: AbortSignal.timeout(10000), method: "POST",
    headers: { Authorization: "Bearer " + env.resendApiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.resendFrom, to: [email], subject: google ? "Sign in to PulseFlow with Google" : "Reset your PulseFlow password",
      text: message + "\n" + action + ": " + url.href, html }),
  }).catch(() => { throw AppError.serviceUnavailable("Email delivery failed."); });
  if (!response.ok) throw AppError.serviceUnavailable("Email delivery failed.");
}

export async function resetPassword(token: string, password: string) {
  if (!(await consumeReset(digest(token), await hashPassword(password)))) {
    throw AppError.badRequest("Invalid or expired reset link.");
  }
}
