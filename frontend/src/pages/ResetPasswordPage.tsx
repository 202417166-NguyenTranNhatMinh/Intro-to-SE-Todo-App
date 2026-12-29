import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../features/auth/api";
import {
  AuthAlert,
  AuthPageLayout,
} from "../features/auth/components/AuthPageLayout";
import { AuthPasswordField } from "../features/auth/components/AuthFormFields";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validatePassword,
} from "../features/auth/validation";

type ResetErrors = {
  password?: string;
  confirmation?: string;
};

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token")?.trim() ?? "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<ResetErrors>({});
  const [requestError, setRequestError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: ResetErrors = {
      password: validatePassword(password),
      confirmation: !confirmation
        ? "Confirm your new password."
        : confirmation !== password
          ? "Passwords do not match."
          : undefined,
    };
    setErrors(nextErrors);
    setRequestError("");
    if (!token) {
      setRequestError("This reset link is missing its token. Request a new link.");
      return;
    }
    if (nextErrors.password || nextErrors.confirmation) return;

    setSubmitting(true);
    try {
      await resetPassword({ token, password });
      setPassword("");
      setConfirmation("");
      setCompleted(true);
      navigate("/reset-password", { replace: true });
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Could not reset your password. Request a new link.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPageLayout
      title={completed ? "Password updated" : "Choose a new password"}
      description={
        completed
          ? "Your password has been changed. Sign in with your new password."
          : "Create a strong password you haven’t used for this account."
      }
    >
      {completed ? (
        <div className="auth-form-content">
          <AuthAlert tone="success">
            <strong>Password changed</strong>
            <p>Your new password is ready to use.</p>
          </AuthAlert>
          <Link className="auth-button auth-button--primary auth-button--link" to="/login">
            Back to sign in
          </Link>
        </div>
      ) : !token ? (
        <div className="auth-form-content">
          <AuthAlert tone="error">
            <strong>This reset link is incomplete</strong>
            <p>Request a new link to continue.</p>
          </AuthAlert>
          <Link className="auth-button auth-button--primary auth-button--link" to="/forgot-password">
            Request a new link
          </Link>
          <Link className="auth-back-link" to="/login">Back to sign in</Link>
        </div>
      ) : (
        <div className="auth-form-content">
          <form
            className="auth-form"
            onSubmit={(event) => void submit(event)}
            noValidate
          >
            <AuthPasswordField
              id="new-password"
              label="New password"
              autoComplete="new-password"
              descriptionId="password-requirements"
              placeholder="Create a new password"
              value={password}
              onChange={(value) => {
                setPassword(value);
                setErrors((current) => ({ ...current, password: undefined }));
                setRequestError("");
              }}
              error={errors.password}
            />
            <AuthPasswordField
              id="confirm-password"
              label="Confirm new password"
              autoComplete="new-password"
              descriptionId="password-requirements"
              placeholder="Enter your new password again"
              value={confirmation}
              onChange={(value) => {
                setConfirmation(value);
                setErrors((current) => ({
                  ...current,
                  confirmation: undefined,
                }));
                setRequestError("");
              }}
              error={errors.confirmation}
            />
            <p className="auth-password-hint" id="password-requirements">
              Use {PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} characters.
              Avoid reusing a password from another account.
            </p>
            {requestError && <AuthAlert tone="error">{requestError}</AuthAlert>}
            <button
              className="auth-button auth-button--primary"
              type="submit"
              disabled={submitting}
            >
              {submitting && <span className="auth-spinner" aria-hidden="true" />}
              {submitting ? "Updating password..." : "Update password"}
            </button>
          </form>
          <Link className="auth-back-link" to="/login">
            <span aria-hidden="true">←</span> Back to sign in
          </Link>
        </div>
      )}
    </AuthPageLayout>
  );
}
