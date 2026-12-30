import { ResetPasswordPage } from "../pages/ResetPasswordPage";
import { SettingsPage } from "../pages/SettingsPage";
import { HelpDocsPage } from "../pages/HelpDocsPage";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { CalendarPage } from "../pages/CalendarPage";
import { ChooseUsernamePage } from "../pages/ChooseUsernamePage";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage";
import { InvitationResponsePage } from "../pages/InvitationResponsePage";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { MyTeamsPage } from "../pages/MyTeamsPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { PersonalPage } from "../pages/PersonalPage";
import { MyProfilePage } from "../pages/ProfilePage";
import { GroupTasksPage } from "../pages/GroupTasksPage";
import { ReferencedGroupTasksPage } from "../pages/ReferencedGroupTasksPage";
import { RegisterPage } from "../pages/RegisterPage";
import { VerifyEmailPage } from "../pages/VerifyEmailPage";
import { ProtectedRoute, useProtectedAuth } from "./ProtectedRoute";

function PersonalRoute() {
  const { user, onSignOut } = useProtectedAuth();
  return <PersonalPage user={user} onSignOut={onSignOut} />;
}

function CalendarRoute() {
  const { user, onSignOut } = useProtectedAuth();
  return <CalendarPage user={user} onSignOut={onSignOut} />;
}

function ProfileRoute() {
  const { user, onSignOut, onUserUpdated } = useProtectedAuth();
  return <MyProfilePage user={user} onSignOut={onSignOut} onUserUpdated={onUserUpdated} />;
}

function MyTeamsRoute() {
  const { user, onSignOut } = useProtectedAuth();
  return <MyTeamsPage user={user} onSignOut={onSignOut} />;
}

function GroupTasksRoute() {
  const { user, onSignOut } = useProtectedAuth();
  return <GroupTasksPage user={user} onSignOut={onSignOut} />;
}

function ReferencedGroupTasksRoute() {
  const { user, onSignOut } = useProtectedAuth();
  return <ReferencedGroupTasksPage user={user} onSignOut={onSignOut} />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route
          path="/invitations/:token"
          element={<InvitationResponsePage />}
        />
        <Route path="/choose-username" element={<ChooseUsernamePage />} />
        <Route path="/terms" element={<NotFoundPage mode="terms" />} />
        <Route path="/privacy" element={<NotFoundPage mode="privacy" />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/personal" element={<PersonalRoute />} />
          <Route path="/calendar" element={<CalendarRoute />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/help" element={<HelpDocsPage />} />
          <Route path="/profile" element={<ProfileRoute />} />
          <Route
            path="/team"
            element={<Navigate to="/team/tasks" replace />}
          />
          <Route path="/team/tasks" element={<MyTeamsRoute />} />
          <Route path="/group-tasks" element={<ReferencedGroupTasksRoute />} />
          <Route path="/team/groups/:teamId/tasks" element={<GroupTasksRoute />} />
        </Route>
        <Route path="*" element={<NotFoundPage mode="not-found" />} />
      </Routes>
    </BrowserRouter>
  );
}