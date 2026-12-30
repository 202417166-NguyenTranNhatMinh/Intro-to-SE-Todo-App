import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { MailIcon } from "../components/icons/LoginFormIcons";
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
  PASSWORD_HINT,
  validateEmail,
  validateNewPassword,
} from "../features/auth/validation";

type RegisterErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmation?: string;
};

export function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [requestError, setRequestError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  function focusFirstError(nextErrors: RegisterErrors) {
    const fieldOrder: Array<[keyof RegisterErrors, string]> = [
      ["fullName", "register-full-name"],
      ["email", "register-email"],
      ["password", "register-password"],
      ["confirmation", "register-confirmation"],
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
      password: validateNewPassword(password),
      confirmation: !confirmation
        ? "Confirm your password."
        : confirmation !== password
          ? "Passwords do not match."
          : undefined,
    };
    setErrors(nextErrors);
    setRequestError("");
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      setRegistered(true);
      setPassword("");
      setConfirmation("");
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
        icon={<span className="auth-verification-icon auth-verification-icon--mail" aria-hidden="true"><MailIcon /></span>}
        title="Check your email"
        description="Verification link sent to"
      >
        <div className="auth-form-content auth-verification-content">
          <strong className="auth-verification-address">{email.trim().toLowerCase()}</strong>
          <p className="auth-verification-hint">Please verify your email to activate your account.</p>
          <Link className="auth-back-link" to="/login">Back to sign in</Link>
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
            placeholder="At least 6 characters"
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
            {PASSWORD_HINT}
          </p>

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

        <p className="auth-legal auth-login-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </AuthPageLayout>
  );
}
