import { SignInArrowIcon } from "../components/icons/LoginFormIcons";
import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { requestPasswordReset } from "../features/auth/api";
import {
  AuthAlert,
  AuthPageLayout,
} from "../features/auth/components/AuthPageLayout";
import { AuthTextField } from "../features/auth/components/AuthFormFields";
import { validateEmail } from "../features/auth/validation";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [requestError, setRequestError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateEmail(email);
    setEmailError(validationError);
    setRequestError("");
    setSubmitted(false);
    if (validationError) return;

    setSubmitting(true);
    try {
      await requestPasswordReset({ email: email.trim() });
      setSubmitted(true);
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Could not submit the request. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPageLayout alignBrandLeft
      title="Reset your password"
      description={submitted ? "Follow the steps for your sign-in method." : "Enter your account email to request a reset link."}
    >
      {submitted ? (
        <div className="auth-form-content">
          <AuthAlert tone="success">
            <strong>Request accepted</strong>
            <p>If this email is registered, check your inbox for instructions.</p>
          </AuthAlert>
          <Link className="auth-button auth-button--primary auth-button--link" to="/login">
            <SignInArrowIcon /> Back to sign in
          </Link>
        </div>
      ) : (
        <div className="auth-form-content">
          <form
            className="auth-form"
            onSubmit={(event) => void submit(event)}
            noValidate
          >
            <AuthTextField
              id="forgot-email"
              label="Email address"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(value) => {
                setEmail(value);
                setEmailError(undefined);
                setRequestError("");
              }}
              error={emailError}
            />
            {requestError && <AuthAlert tone="error">{requestError}</AuthAlert>}
            <button
              className="auth-button auth-button--primary"
              type="submit"
              disabled={submitting}
            >
              {submitting && <span className="auth-spinner" aria-hidden="true" />}
              {submitting ? "Sending request..." : "Send reset link"}
            </button>
          </form>
          <Link className="auth-back-link" to="/login">
            <SignInArrowIcon /> Back to sign in
          </Link>
        </div>
      )}
    </AuthPageLayout>
  );
}
