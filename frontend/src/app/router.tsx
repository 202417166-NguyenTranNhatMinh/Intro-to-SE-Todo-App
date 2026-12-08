import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { GroupListPage } from "../pages/GroupListPage";
import { ProtectedRoute } from "./ProtectedRoute";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/personal" element={<ProtectedRoute />} />
        <Route
          path="/groups"
          element={
            <ProtectedRoute
              renderPage={(onSignOut) => <GroupListPage onSignOut={onSignOut} />}
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}