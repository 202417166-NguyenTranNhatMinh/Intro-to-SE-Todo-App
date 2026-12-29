import { Navigate, useLocation } from "react-router-dom";
import { AuthPageLayout } from "../features/auth/components/AuthPageLayout";
import { LoginForm } from "../features/auth/components/LoginForm";
import { useAuth } from "../features/auth/hooks/useAuth";

export function LoginPage() {
  const auth = useAuth();
  const location = useLocation();

  if (auth.status === "authenticated") {
    return <Navigate to="/personal" replace />;
  }

  return (
    <AuthPageLayout
      title="Welcome back"
      description="Sign in to pick up where you left off."
    >
      {auth.status === "loading" ? (
        <p className="auth-loading" role="status">
          <span className="auth-spinner" aria-hidden="true" />
          Checking your account...
        </p>
      ) : auth.status === "error" ? (
        <div className="auth-form-content">
          <div className="auth-alert auth-alert--error" role="alert">
            <span className="auth-alert__icon" aria-hidden="true">!</span>
            <div>
              <strong>Could not check your account</strong>
              <p>{auth.message}</p>
            </div>
          </div>
          <button
            className="auth-button auth-button--primary"
            type="button"
            onClick={() => void auth.refresh()}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {location.state?.passwordUpdated && <p role="status">Password updated. Sign in with your new password.</p>}
          <LoginForm />
        </>
      )}
    </AuthPageLayout>
  );
}
