import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";

export function requireVerificationEmailService() {
  if (!env.resendApiKey || !env.resendFrom) {
    throw AppError.serviceUnavailable("Email service is unavailable.");
  }
}

export async function sendVerificationEmail(email: string, token: string) {
  requireVerificationEmailService();
  const url = new URL("/verify-email", env.frontendUrl);
  url.hash = new URLSearchParams({ token }).toString();
  const link = url.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  const html = `<div style="background:#eef2f7;padding:32px 12px;font-family:Arial,sans-serif;text-align:center">
    <div style="max-width:480px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px 24px;color:#0f172a">
      <div style="font-size:15px;font-weight:700;color:#2563eb">PulseFlow</div>
      <h1 style="font-size:27px;margin:24px 0 12px">Verify your email</h1>
      <p style="font-size:14px;line-height:22px;color:#64748b;margin:0 0 24px">Confirm your email to activate your PulseFlow account.</p>
      <a href="${link}" style="display:inline-block;background:#2563eb;color:#fff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none">Verify email</a>
      <p style="font-size:12px;color:#64748b;margin:20px 0 0">This link expires in 30 minutes.</p>
    </div></div>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10000),
    headers: { Authorization: "Bearer " + env.resendApiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.resendFrom, to: [email], subject: "Verify your PulseFlow email", html,
      text: `Confirm your email to activate your PulseFlow account.\nVerify email: ${url.href}\nThis link expires in 30 minutes.`,
    }),
  }).catch(() => { throw AppError.serviceUnavailable("Email delivery failed."); });
  if (!response.ok) throw AppError.serviceUnavailable("Email delivery failed.");
}
