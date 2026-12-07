import { getPendingInvitation } from "../features/invitations/pending";
import { Navigate } from "react-router-dom";
import { useAuth } from "../features/auth/hooks/useAuth";
import { PersonalPage } from "../pages/PersonalPage";
export function ProtectedRoute() {
  const auth = useAuth();
  if (auth.status === "loading") return <p>Loading your account...</p>;
  if (auth.status === "error")
    return (
      <p role="alert">
        {auth.message}{" "}
        <button onClick={() => void auth.refresh()}>Try again</button>
      </p>
    );
  if (auth.status === "unauthenticated")
    return <Navigate to="/login" replace />;
  if (!auth.user.username) return <Navigate to="/choose-username" replace />;
  const pending = getPendingInvitation();
  if (pending) return <Navigate to={pending} replace />;
  return <PersonalPage onSignOut={() => void auth.signOut()} />;
}
