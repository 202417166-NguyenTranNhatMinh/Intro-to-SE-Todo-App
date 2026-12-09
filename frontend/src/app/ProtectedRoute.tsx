import { Navigate, Outlet, useOutletContext } from "react-router-dom";
import type { AuthUser } from "../features/auth/types";
import { useAuth } from "../features/auth/hooks/useAuth";
import { getPendingInvitation } from "../features/invitations/pending";
import { TasksProvider } from "../features/tasks/TasksContext";

export interface ProtectedOutletContext {
  user: AuthUser;
  onSignOut: () => void;
  onUserUpdated: (user: AuthUser) => void;
}

export function useProtectedAuth() {
  return useOutletContext<ProtectedOutletContext>();
}

export function ProtectedRoute() {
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

  if (!auth.user.username) return <Navigate to="/choose-username" replace />;
  const pending = getPendingInvitation();
  if (pending) return <Navigate to={pending} replace />;

  return (
    <TasksProvider key={auth.user.id}>
      <Outlet
        context={{
          user: auth.user,
          onSignOut: () => void auth.signOut(),
          onUserUpdated: auth.updateUser,
        }}
      />
    </TasksProvider>
  );
}
