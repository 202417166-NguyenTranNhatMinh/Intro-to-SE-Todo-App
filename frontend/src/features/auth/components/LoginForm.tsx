import { GoogleLogoIcon, LoginLockIcon } from "../../../components/icons/LoginFormIcons";
import { useLogin } from "../hooks/useLogin";

function GoogleIcon() {
  return (
    <GoogleLogoIcon />
  );
}

function LockIcon() {
  return (
    <LoginLockIcon />
  );
}

export function LoginForm() {
  const { loginWithGoogle } = useLogin();

  return (
    <section className="login-card" aria-labelledby="login-title">
      <header className="login-card__header">
        <h1 id="login-title">Sign in to PulseFlow</h1>
        <p>
          Choose your preferred sign-in method to continue to{" "}
          <br />
          your workspace.
        </p>
      </header>

      <div className="login-card__body">
        <button
          className="google-button"
          type="button"
          onClick={loginWithGoogle}
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>

        <div className="login-divider" />

        <div className="security-note">
          <LockIcon />
          <span>Enterprise-grade security &amp; SOC 2 compliant</span>
        </div>

        <p className="legal-copy">
          By continuing, you agree to PulseFlow&apos;s{" "}
          <a href="/terms">Terms of Service</a> and{" "}
          <a href="/privacy">Privacy Policy</a>.
        </p>
      </div>
    </section>
  );
}
