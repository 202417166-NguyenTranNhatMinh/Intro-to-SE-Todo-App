import { useEffect, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import "./PersonalPage.css";
import "./ProfilePage.css";

interface MyProfilePageProps {
  user: AuthUser;
  onSignOut: () => void;
}

function getUserInitial(user: AuthUser): string {
  const source = user.displayName.trim() || user.email.trim() || "U";
  return source.charAt(0).toUpperCase();
}

function ProfileOverview({ user }: { user: AuthUser }) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user.avatarUrl]);

  return (
    <section className="profile-overview" aria-labelledby="profile-overview-title">
      <div className="profile-overview__identity">
        <div className="profile-overview__avatar">
          {user.avatarUrl && !avatarFailed ? (
            <img
              src={user.avatarUrl}
              alt={`${user.displayName || user.email}'s profile`}
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <span aria-hidden="true">{getUserInitial(user)}</span>
          )}
        </div>
        <div className="profile-overview__copy">
          <div className="profile-overview__name-row">
            <h2 id="profile-overview-title">
              {user.displayName || user.email || "Your profile"}
            </h2>
            <span className="profile-overview__badge">Personal account</span>
          </div>
          <p>{user.email || "Email not provided"}</p>
          <span className="profile-overview__username">
            {user.username ? `@${user.username}` : "Username not set"}
          </span>
        </div>
      </div>
      <div className="profile-overview__status" role="status">
        <span aria-hidden="true" />
        Signed in
      </div>
    </section>
  );
}

function BasicInformationSection({ user }: { user: AuthUser }) {
  const fields = [
    { label: "Display name", value: user.displayName || "Not provided" },
    { label: "Email address", value: user.email || "Not provided" },
    {
      label: "Username",
      value: user.username ? `@${user.username}` : "Not set",
    },
  ];

  return (
    <section
      className="profile-card"
      id="general-profile"
      aria-labelledby="profile-info-title"
    >
      <header className="profile-card__header">
        <div className="profile-card__icon" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
          </svg>
        </div>
        <div>
          <h2 id="profile-info-title">Basic Information</h2>
          <p>Account details associated with your PulseFlow sign-in.</p>
        </div>
      </header>

      <dl className="profile-field-grid">
        {fields.map((field) => (
          <div className="profile-field" key={field.label}>
            <dt>{field.label}</dt>
            <dd>{field.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ChangeUsernameCard({ user }: { user: AuthUser }) {
  return (
    <section
      className="profile-card profile-username-card"
      aria-labelledby="change-username-title"
    >
      <header className="profile-card__header">
        <div className="profile-card__icon" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="9" cy="8" r="4" />
            <path d="M2.5 21v-2a6.5 6.5 0 0 1 11-4.7" />
            <text
              x="14"
              y="19"
              fill="currentColor"
              stroke="none"
              fontSize="11"
              fontWeight="700"
            >
              @
            </text>
          </svg>
        </div>
        <div>
          <h2 id="change-username-title">Change Username</h2>
          <p>Update your username to personalize your PulseFlow account.</p>
        </div>
      </header>

      <div className="profile-username-form">
        <label className="profile-username-field">
          <span>Current Username</span>
          <input
            type="text"
            value={user.username ? `@${user.username}` : "Username not set"}
            readOnly
            aria-readonly="true"
          />
        </label>

        <label className="profile-username-field">
          <span>New Username</span>
          <input
            type="text"
            placeholder="Username changes unavailable"
            disabled
            aria-describedby="username-change-help username-change-status"
          />
        </label>

        <p className="profile-username-help" id="username-change-help">
          Usernames must be unique and contain 3–30 letters, numbers, or
          underscores. They are stored in lowercase.
        </p>

        <p
          className="profile-username-status"
          id="username-change-status"
          role="status"
        >
          Username changes are unavailable after initial selection. The current
          API only allows choosing a username once.
        </p>

        <button className="profile-username-submit" type="button" disabled>
          Change Username
        </button>
      </div>
    </section>
  );
}

export function MyProfilePage({ user, onSignOut }: MyProfilePageProps) {
  return (
    <AppShell user={user} onSignOut={onSignOut} showPrimaryAction={false}>
      <main className="profile-page">
        <header className="profile-page__header">
          <div className="profile-page__breadcrumb">
            <span>Personal Workspace</span>
            <span aria-hidden="true">/</span>
            <span>Account</span>
          </div>
          <h1>My Profile</h1>
          <p>View your account details and sign-in information.</p>
        </header>

        <ProfileOverview user={user} />

        <nav className="profile-tabs" aria-label="Profile sections">
          <a
            className="profile-tabs__link profile-tabs__link--active"
            href="#general-profile"
            aria-current="location"
          >
            <span className="profile-tabs__icon" aria-hidden="true">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
              </svg>
            </span>
            General Profile
          </a>
        </nav>

        <div className="profile-content-grid">
          <BasicInformationSection user={user} />
          <ChangeUsernameCard user={user} />
        </div>
      </main>
    </AppShell>
  );
}
