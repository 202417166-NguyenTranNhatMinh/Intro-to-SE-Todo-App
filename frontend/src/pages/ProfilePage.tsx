import { ProfileInfoIcon, ProfileUsernameIcon, ProfileTabIcon } from "../components/icons/ProfileIcons";
import { useEffect, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { ChangeUsernameDialog } from "../features/profile/ChangeUsernameDialog";
import "./PersonalPage.css";
import "./ProfilePage.css";

interface MyProfilePageProps {
  user: AuthUser;
  onSignOut: () => void;
  onUserUpdated: (user: AuthUser) => void;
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
          <ProfileInfoIcon />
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

function ChangeUsernameCard({ user, onOpen }: { user: AuthUser; onOpen: () => void }) {
  return (
    <section
      className="profile-card profile-username-card"
      aria-labelledby="change-username-title"
    >
      <header className="profile-card__header">
        <div className="profile-card__icon" aria-hidden="true">
          <ProfileUsernameIcon />
        </div>
        <div>
          <h2 id="change-username-title">Change Username</h2>
          <p>Update your username to personalize your PulseFlow account.</p>
        </div>
      </header>

      <div className="profile-username-form">
        <div className="profile-username-field">
          <span>Current Username</span>
          <span className="profile-username-badge">
            {user.username ? `@${user.username}` : "Username not set"}
          </span>
        </div>
        <button className="profile-username-submit" type="button" onClick={onOpen}>
          Change Username
        </button>
      </div>
    </section>
  );
}

export function MyProfilePage({ user, onSignOut, onUserUpdated }: MyProfilePageProps) {
  const [changingUsername, setChangingUsername] = useState(false);
  return (
    <>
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
              <ProfileTabIcon />
            </span>
            General Profile
          </a>
        </nav>

        <div className="profile-content-grid">
          <BasicInformationSection user={user} />
          <ChangeUsernameCard user={user} onOpen={() => setChangingUsername(true)} />
        </div>
      </main>
    </AppShell>
    {changingUsername && user.username && (
      <ChangeUsernameDialog currentUsername={user.username} onClose={() => setChangingUsername(false)}
        onSuccess={(updatedUser) => { onUserUpdated(updatedUser); setChangingUsername(false); }} />
    )}
    </>
  );
}
