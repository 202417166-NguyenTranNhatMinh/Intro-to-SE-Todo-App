import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../features/auth/api";
import {
  AuthAlert,
  AuthPageLayout,
} from "../features/auth/components/AuthPageLayout";
import {
  AuthPasswordField,
  AuthTextField,
} from "../features/auth/components/AuthFormFields";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validatePassword,
} from "../features/auth/validation";

type RegisterErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmation?: string;
  terms?: string;
};

export function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [requestError, setRequestError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  function focusFirstError(nextErrors: RegisterErrors) {
    const fieldOrder: Array<[keyof RegisterErrors, string]> = [
      ["fullName", "register-full-name"],
      ["email", "register-email"],
      ["password", "register-password"],
      ["confirmation", "register-confirmation"],
      ["terms", "register-terms"],
    ];
    const first = fieldOrder.find(([key]) => Boolean(nextErrors[key]));
    if (first) {
      window.requestAnimationFrame(() =>
        document.getElementById(first[1])?.focus(),
      );
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: RegisterErrors = {
      fullName: fullName.trim()
        ? fullName.trim().length < 2
          ? "Enter at least 2 characters."
          : undefined
        : "Enter your full name.",
      email: validateEmail(email),
      password: validatePassword(password),
      confirmation: !confirmation
        ? "Confirm your password."
        : confirmation !== password
          ? "Passwords do not match."
          : undefined,
      terms: acceptedTerms
        ? undefined
        : "Accept the Terms of Service and Privacy Policy.",
    };
    setErrors(nextErrors);
    setRequestError("");
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      setRegistered(true);
      setAuthenticated(result.authenticated);
      setPassword("");
      setConfirmation("");
      if (result.authenticated) {
        navigate("/personal", { replace: true });
      }
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Could not create your account. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (registered) {
    return (
      <AuthPageLayout
        title="Account created"
        description={
          authenticated
            ? "Your account is ready. Opening your workspace."
            : "Your account was created. Sign in to continue."
        }
      >
        <div className="auth-form-content">
          <AuthAlert tone="success">
            <strong>Registration confirmed</strong>
            <p>
              {authenticated
                ? "Your session is ready."
                : "Use your email and password to sign in."}
            </p>
          </AuthAlert>
          {!authenticated && (
            <Link
              className="auth-button auth-button--primary auth-button--link"
              to="/login"
            >
              Continue to login
            </Link>
          )}
        </div>
      </AuthPageLayout>
    );
  }

  return (
    <AuthPageLayout
      title="Create your account"
      description="Start managing your tasks in just a few minutes."
    >
      <div className="auth-form-content">
        <form
          className="auth-form"
          onSubmit={(event) => void submit(event)}
          noValidate
        >
          <AuthTextField
            id="register-full-name"
            label="Full name"
            type="text"
            inputMode="text"
            autoComplete="name"
            placeholder="e.g. John Smith"
            value={fullName}
            onChange={(value) => {
              setFullName(value);
              setErrors((current) => ({ ...current, fullName: undefined }));
            }}
            error={errors.fullName}
          />
          <AuthTextField
            id="register-email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={(value) => {
              setEmail(value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
            error={errors.email}
          />
          <AuthPasswordField
            id="register-password"
            label="Password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            descriptionId="register-password-hint"
            value={password}
            onChange={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            error={errors.password}
          />
          <AuthPasswordField
            id="register-confirmation"
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            descriptionId="register-password-hint"
            value={confirmation}
            onChange={(value) => {
              setConfirmation(value);
              setErrors((current) => ({
                ...current,
                confirmation: undefined,
              }));
            }}
            error={errors.confirmation}
          />
          <p className="auth-password-hint" id="register-password-hint">
            Use {PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} characters.
          </p>

          <div className="auth-terms">
            <input
              id="register-terms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => {
                setAcceptedTerms(event.target.checked);
                setErrors((current) => ({ ...current, terms: undefined }));
              }}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? "register-terms-error" : undefined}
            />
            <label htmlFor="register-terms">
              I agree to the{" "}
              <Link to="/terms">Terms of Service</Link> and{" "}
              <Link to="/privacy">Privacy Policy</Link>.
            </label>
          </div>
          {errors.terms && (
            <p
              className="auth-field__error auth-terms__error"
              id="register-terms-error"
              aria-live="polite"
            >
              {errors.terms}
            </p>
          )}

          {requestError && <AuthAlert tone="error">{requestError}</AuthAlert>}

          <button
            className="auth-button auth-button--primary"
            type="submit"
            disabled={submitting}
          >
            {submitting && <span className="auth-spinner" aria-hidden="true" />}
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>
        <p className="auth-legal auth-login-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </AuthPageLayout>
  );
}
