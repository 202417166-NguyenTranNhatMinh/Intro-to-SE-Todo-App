import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CalendarPage } from "../pages/CalendarPage";
import { ChooseUsernamePage } from "../pages/ChooseUsernamePage";
import { InvitationResponsePage } from "../pages/InvitationResponsePage";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { PersonalPage } from "../pages/PersonalPage";
import { MyProfilePage } from "../pages/ProfilePage";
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

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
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
          <Route path="/profile" element={<ProfileRoute />} />
        </Route>
        <Route path="*" element={<NotFoundPage mode="not-found" />} />
      </Routes>
    </BrowserRouter>
  );
}
