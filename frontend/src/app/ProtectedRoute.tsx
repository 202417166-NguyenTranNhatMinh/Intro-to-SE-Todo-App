import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../features/auth/hooks/useAuth";
import { PersonalPage } from "../pages/PersonalPage";

type ProtectedRouteProps = {
  children?: ReactNode;
};

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const auth = useAuth();

  if (auth.status === "loading") return <p>Loading your account...</p>;

  if (auth.status === "error") {
    return (
      <p role="alert">
        {auth.message}{" "}
        <button onClick={() => void auth.refresh()}>Try again</button>
      </p>
    );
  }

  if (auth.status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return children ?? <PersonalPage onSignOut={() => void auth.signOut()} />;
}