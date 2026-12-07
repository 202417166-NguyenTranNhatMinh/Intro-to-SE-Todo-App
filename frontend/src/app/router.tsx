import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { ProtectedRoute } from "./ProtectedRoute";
import { InvitationResponsePage } from "../pages/InvitationResponsePage";
import { ChooseUsernamePage } from "../pages/ChooseUsernamePage";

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
        <Route path="/personal" element={<ProtectedRoute />} />
      </Routes>
    </BrowserRouter>
  );
}
