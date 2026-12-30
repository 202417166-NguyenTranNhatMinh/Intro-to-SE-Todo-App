import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../features/auth/hooks/useAuth";
import {
  clearPendingInvitation,
  savePendingInvitation,
} from "../features/invitations/pending";

type Result = {
  groupId: string;
  groupName: string;
  status: "ACCEPTED" | "REJECTED";
};

export function InvitationResponsePage() {
  const { token } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const action = new URLSearchParams(location.search).get("action");
  const path = `/invitations/${token}?action=${action}`;
  const valid =
    !!token &&
    /^[a-f0-9]{64}$/.test(token) &&
    (action === "accept" || action === "reject");
  const authStatus = auth.status;
  const username = auth.status === "authenticated" ? auth.user.username : null;

  useEffect(() => {
    if (!valid) {
      setError("Invalid invitation link.");
      return;
    }
    if (authStatus === "loading" || authStatus === "error") return;
    if (authStatus === "unauthenticated" || !username) {
      savePendingInvitation(path);
      navigate(
        authStatus === "unauthenticated" ? "/login" : "/choose-username",
        { replace: true },
      );
      return;
    }
    const controller = new AbortController();
    void fetch(`/api/invitations/${token}/respond`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = (await response.json()) as {
          message: string;
          data: Result | null;
        };
        if (!response.ok || !body.data)
          throw new Error(body.message || "Unable to process invitation.");
        if (!controller.signal.aborted) {
          clearPendingInvitation();
          setResult(body.data);
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to process invitation.",
          );
      });
    return () => controller.abort();
  }, [valid, authStatus, username, path, navigate, token, action]);

  return (
    <main className="login-page">
      <section className="login-card login-card--message" aria-live="polite">
        {auth.status === "error" ? (
          <>
            <h1>Unable to load your account</h1>
            <p>{auth.message}</p>
            <button type="button" onClick={() => void auth.refresh()}>
              Try again
            </button>
          </>
        ) : error ? (
          <>
            <h1>Unable to process invitation</h1>
            <p role="alert">{error}</p>
            <p>
              If you’re using a different account, sign out and sign in with
              the account that received the invitation.
            </p>
            <div className="invitation-actions">
              <button className="invitation-logout"
                type="button"
                onClick={() => {
                  savePendingInvitation(path);
                  void auth
                    .signOut()
                    .then(() => navigate("/login", { replace: true }));
                }}
              >
                Sign out
              </button>
              <Link className="invitation-home" to="/personal" onClick={clearPendingInvitation}>
                Back to My Tasks
              </Link>
            </div>
          </>
        ) : result ? (
          <>
            <p className="invitation-status">
              {result.status === "ACCEPTED" ? "You joined the team" : "Invitation declined"}
            </p>
            <h1 className="invitation-group-name">{result.groupName}</h1>
            <Link className="invitation-home" to="/personal">Back to My Tasks</Link>
          </>
        ) : (
          <p>Processing invitation...</p>
        )}
      </section>
    </main>
  );
}
