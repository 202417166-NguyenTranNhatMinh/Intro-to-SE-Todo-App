import { Navigate } from "react-router-dom";
import { LoginForm } from "../features/auth/components/LoginForm";
import { useAuth } from "../features/auth/hooks/useAuth";

export function LoginPage() {
  const auth = useAuth();

  return (
    <main className="login-page">
      {auth.status === "loading" && (
        <section className="login-card login-card--message" aria-live="polite">
          <p>Loading your account...</p>
        </section>
      )}

      {auth.status === "unauthenticated" && <LoginForm />}

      {auth.status === "error" && (
        <section className="login-card login-card--message" role="alert">
          <h1>Could not load your account</h1>
          <p>{auth.message}</p>
          <button
            className="google-button"
            type="button"
            onClick={() => void auth.refresh()}
          >
            Try again
          </button>
        </section>
      )}

      {auth.status === "authenticated" && <Navigate to="/personal" replace />}
    </main>
  );
}
