import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogoIcon } from "../../../components/icons/LoginFormIcons";
import { AuthAlert } from "./AuthPageLayout";
import { AuthPasswordField, AuthTextField } from "./AuthFormFields";
import { useLogin } from "../hooks/useLogin";
import { validateEmail, validatePassword } from "../validation";

type LoginErrors = {
  email?: string;
  password?: string;
};

export function LoginForm() {
  const { loginWithGoogle, loginWithPassword } = useLogin();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const [requestError, setRequestError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(nextErrors);
    setRequestError("");
    if (nextErrors.email || nextErrors.password) return;

    setSubmitting(true);
    try {
      await loginWithPassword({ email: email.trim(), password });
      navigate("/personal", { replace: true });
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Could not sign in. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function updateEmail(value: string) {
    setEmail(value);
    setErrors((current) => ({ ...current, email: undefined }));
    setRequestError("");
  }

  function updatePassword(value: string) {
    setPassword(value);
    setErrors((current) => ({ ...current, password: undefined }));
    setRequestError("");
  }

  return (
    <div className="auth-form-content">
      <form className="auth-form" onSubmit={(event) => void submit(event)} noValidate>
        <AuthTextField
          id="login-email"
          label="Email address"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={updateEmail}
          error={errors.email}
        />
        <AuthPasswordField
          id="login-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={updatePassword}
          error={errors.password}
        />
        <div className="auth-form__meta">
          <Link to="/forgot-password">Forgot password?</Link>
        </div>

        {requestError && <AuthAlert tone="error">{requestError}</AuthAlert>}

        <button
          className="auth-button auth-button--primary"
          type="submit"
          disabled={submitting}
        >
          {submitting && <span className="auth-spinner" aria-hidden="true" />}
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="auth-divider"><span>or continue with</span></div>

      <button
        className="auth-button auth-button--secondary"
        type="button"
        onClick={loginWithGoogle}
      >
        <GoogleLogoIcon />
        <span>Continue with Google</span>
      </button>

      <p className="auth-legal">
        By continuing, you agree to PulseFlow&apos;s{" "}
        <Link to="/terms">Terms of Service</Link> and{" "}
        <Link to="/privacy">Privacy Policy</Link>.
      </p>
      <p className="auth-legal auth-login-footer">
        New to PulseFlow? <Link to="/register">Create an account</Link>
      </p>
    </div>
  );
}
