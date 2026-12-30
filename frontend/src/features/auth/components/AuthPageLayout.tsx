import { WarningIcon } from "../../../components/icons/LoginFormIcons";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { LandingBrandIcon } from "../../../components/icons/LandingPageIcons";
import "./auth.css";

type AuthPageLayoutProps = {
  alignBrandLeft?: boolean;
  icon?: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthPageLayout({
  alignBrandLeft,
  icon,
  title,
  description,
  children,
}: AuthPageLayoutProps) {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className={alignBrandLeft ? "auth-brand auth-brand--left" : "auth-brand"} to="/" aria-label="PulseFlow home">
          <span className="auth-brand__mark" aria-hidden="true">
            <LandingBrandIcon />
          </span>
          <span>PulseFlow</span>
        </Link>
        <header className="auth-card__header">
          {icon}
          <h1 id="auth-title">{title}</h1>
          <p>{description}</p>
        </header>
        {children}
      </section>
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
        {tone === "error" ? <WarningIcon /> : "✓"}
      </span>
      <div>{children}</div>
    </div>
  );
}
