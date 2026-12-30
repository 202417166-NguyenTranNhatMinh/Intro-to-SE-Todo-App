import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { verifyEmail } from "../features/auth/api";
import { AuthPageLayout } from "../features/auth/components/AuthPageLayout";
import { CheckIcon } from "../components/icons/PersonalPageIcons";
import { ClockIcon } from "../components/icons/TaskMetaIcons";
import { MailIcon, WarningIcon } from "../components/icons/LoginFormIcons";

export function VerifyEmailPage() {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("token") ?? "";
  return <VerificationResult key={token} token={token} />;
}

function VerificationResult({ token }: { token: string }) {
  const validToken = /^[a-f0-9]{64}$/.test(token);
  const [status, setStatus] = useState<"loading" | "success" | "expired" | "error">(
    validToken ? "loading" : "expired",
  );
  const request = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    if (!validToken) return;
    let active = true;
    // Reuse the same request during StrictMode's effect replay.
    request.current ??= verifyEmail(token);
    request.current.then(
      (verified) => { if (active) setStatus(verified ? "success" : "expired"); },
      () => { if (active) setStatus("error"); },
    );
    return () => { active = false; };
  }, [token, validToken]);

  const success = status === "success";
  const expired = status === "expired";
  const loading = status === "loading";

  return (
    <AuthPageLayout
      icon={
        <span className={`auth-verification-icon auth-verification-icon--${success ? "success" : expired ? "expired" : status === "error" ? "error" : "mail"}`} aria-hidden="true">
          {success ? <CheckIcon /> : expired ? <ClockIcon /> : status === "error" ? <WarningIcon /> : <MailIcon />}
        </span>
      }
      title={success ? "Email verified!" : expired ? "Link expired or invalid" : loading ? "Verifying your email..." : "Could not verify email"}
      description={success ? "Your account is ready." : expired ? "Please register again to verify your email." : loading ? "Please wait a moment." : "Try opening the same link again."}
    >
      <div className="auth-form-content" role="status" aria-live="polite">
        {loading ? (
          <span className="auth-spinner auth-verification-spinner" aria-label="Verifying email" />
        ) : (
          <Link className="auth-button auth-button--primary auth-button--link" to={expired ? "/register" : "/login"}>
            {success ? "Continue to login" : expired ? "Register again" : "Back to sign in"}
          </Link>
        )}
      </div>
    </AuthPageLayout>
  );
}
