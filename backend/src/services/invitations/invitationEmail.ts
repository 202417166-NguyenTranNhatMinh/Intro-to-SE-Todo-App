import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { invitationIcons } from "./invitationIcons";

type InvitationEmail = {
  recipientEmail: string;
  groupName: string;
  hostUsername: string;
  memberCount: number;
  invitationId: string;
  token: string;
};

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ]!,
  );
}

export async function sendInvitationEmail(
  input: InvitationEmail,
): Promise<void> {
  if (!env.resendApiKey || !env.resendFrom)
    throw AppError.serviceUnavailable(
      "Invitation email service is not configured",
    );
  const base = `${env.frontendUrl.replace(/\/$/, "")}/invitations/${input.token}`;
  const accept = `${base}?action=accept`;
  const reject = `${base}?action=reject`;
  const group = escapeHtml(input.groupName);
  const host = escapeHtml(input.hostUsername);
  const initial = escapeHtml(
    Array.from(input.groupName.trim())[0]?.toUpperCase() || "P",
  );
  const html = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"></head>
  <body style="margin:0;padding:24px 12px;background:#eeeff5;font-family:Arial,sans-serif;color:#172033">
    <table role="presentation" cellpadding="0" cellspacing="0" style="max-width:546px;width:100%;margin:auto;background:#fff;border:1px solid #d9dce5;border-radius:14px">
      <tr>
        <td style="padding:26px 26px 24px">
          <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%">
            <tr>
              <td valign="top" width="60" style="padding-right:0">
                <div style="width:46px;height:46px;line-height:46px;text-align:center;background:#dfe6ff;border:1px solid #cbd6fa;border-radius:13px;color:#1454c7"><img src="cid:invitation-users" width="24" height="24" alt="" style="vertical-align:middle;border:0"></div>
              </td>
              <td valign="top">
                <div style="font-size:20px;line-height:26px;font-weight:bold">Team invitation</div>
                <p style="margin:5px 0 0;color:#515967;font-size:14px;line-height:20px">A teammate invited you to collaborate on PulseFlow.</p>
              </td>
            </tr>
          </table>
          <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin-top:26px;background:#eef2fc;border:1px solid #d6deed;border-radius:12px">
            <tr>
              <td width="62" valign="middle" style="padding:16px 0 16px 16px">
                <div style="width:46px;height:46px;line-height:46px;text-align:center;background:#2861e9;color:#fff;border-radius:9px;font-size:17px;font-weight:bold">${initial}</div>
              </td>
              <td valign="middle" style="padding:14px 12px 14px 0">
                <div style="font-size:16px;line-height:21px;font-weight:bold;overflow-wrap:anywhere">${group}</div>
                <div style="margin-top:4px;color:#596477;font-size:14px;line-height:20px">PulseFlow Workspace &nbsp; <span style="color:#2861e9">&#9679;</span> ${input.memberCount} ${input.memberCount === 1 ? "member" : "members"}</div>
              </td>
            </tr>
          </table>
          <p style="margin:16px 0 0;color:#596477;font-size:13px;line-height:20px"><img src="cid:invitation-user" width="16" height="16" alt="" style="vertical-align:middle;border:0">&nbsp;&nbsp; <strong style="color:#354052">${host}</strong> invited you to join this team</p>
          <p style="margin:9px 0 0;color:#798190;font-size:13px;line-height:20px"><img src="cid:invitation-clock" width="16" height="16" alt="" style="vertical-align:middle;border:0">&nbsp;&nbsp; This invitation expires in 6 days</p>
        </td>
      </tr>
      <tr>
        <td align="right" style="padding:17px 22px;background:#fafafd;border-top:1px solid #e3e5eb;border-radius:0 0 14px 14px">
          <a href="${reject}" style="display:inline-block;margin:2px 5px;color:#263244;text-decoration:none;border:1px solid #cbd0da;background:#fff;padding:9px 16px;border-radius:7px;font-size:13px">Decline</a>
          <a href="${accept}" style="display:inline-block;margin:2px 0 2px 5px;background:#2861e9;color:#fff;text-decoration:none;padding:10px 16px;border-radius:7px;font-size:13px;font-weight:bold">Accept &amp; Join &nbsp; <img src="cid:invitation-arrow" width="16" height="16" alt="" style="vertical-align:middle;border:0"></a>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `group-invitation/${input.invitationId}`,
      },
      body: JSON.stringify({
        from: env.resendFrom,
        to: [input.recipientEmail],
        subject: "You’re invited to join a team on PulseFlow",
        html,
        attachments: Object.entries(invitationIcons).map(([name, content]) => ({
          filename: `${name}.png`,
          content,
          content_type: "image/png",
          content_id: `invitation-${name}`,
        })),
        text: `${input.hostUsername} invited you to join ${input.groupName}. This invitation expires in 6 days. Accept: ${accept}\nDecline: ${reject}`,
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw AppError.serviceUnavailable("Could not send invitation email");
  }
  if (!response.ok)
    throw AppError.serviceUnavailable("Could not send invitation email");
}
