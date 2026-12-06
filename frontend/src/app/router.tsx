import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { ProtectedRoute } from "./ProtectedRoute";
import { ChooseUsernamePage } from "../pages/ChooseUsernamePage";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/choose-username" element={<ChooseUsernamePage />} />
        <Route path="/personal" element={<ProtectedRoute />} />
      </Routes>
    </BrowserRouter>
  );
}
