import { Link } from "react-router-dom";

interface InfoPageProps {
  mode?: "not-found" | "terms" | "privacy";
}

export function NotFoundPage({ mode = "not-found" }: InfoPageProps) {
  const copy =
    mode === "terms"
      ? {
          title: "Terms of Service",
          description:
            "PulseFlow is an academic personal and group productivity workspace. Do not store sensitive credentials or regulated data. Sessions are scoped to your signed-in Google account.",
        }
      : mode === "privacy"
        ? {
            title: "Privacy Policy",
            description:
              "PulseFlow stores your Google profile identifier, email, display name, tasks, and calendar preferences solely to authenticate your workspace session and display your schedule.",
          }
        : {
            title: "Page not found",
            description:
              "The page you requested does not exist or may have moved in PulseFlow.",
          };

  return (
    <main className="login-page">
      <section className="login-card login-card--message" aria-labelledby="info-page-title">
        <h1 id="info-page-title">{copy.title}</h1>
        <p>{copy.description}</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link className="pf-btn-primary" style={{ textDecoration: "none" }} to="/personal">
            Open Workspace
          </Link>
          <Link className="pf-btn-secondary" style={{ textDecoration: "none" }} to="/login">
            Sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
