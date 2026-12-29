import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { LandingBrandIcon } from "../../../components/icons/LandingPageIcons";
import "./auth.css";

type AuthPageLayoutProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthPageLayout({
  title,
  description,
  children,
}: AuthPageLayoutProps) {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="auth-brand" to="/" aria-label="PulseFlow home">
          <span className="auth-brand__mark" aria-hidden="true">
            <LandingBrandIcon />
          </span>
          <span>PulseFlow</span>
        </Link>
        <header className="auth-card__header">
          <h1 id="auth-title">{title}</h1>
          <p>{description}</p>
        </header>
        {children}
      </section>
      <p className="auth-page__note">
        <span aria-hidden="true">●</span> Your account is protected with secure
        sign-in
      </p>
    </main>
  );
}

type AuthAlertProps = {
  tone: "error" | "success";
  children: ReactNode;
};

export function AuthAlert({ tone, children }: AuthAlertProps) {
  return (
    <div
      className={`auth-alert auth-alert--${tone}`}
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
    >
      <span className="auth-alert__icon" aria-hidden="true">
        {tone === "error" ? "!" : "✓"}
      </span>
      <div>{children}</div>
    </div>
  );
}
