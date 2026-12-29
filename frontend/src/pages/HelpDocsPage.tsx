import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useProtectedAuth } from "../app/ProtectedRoute";
import {
  CalendarNavigationIcon,
  GroupTasksNavigationIcon,
  ProfileNavigationIcon,
  SettingsIcon,
  TasksNavigationIcon,
  TeamNavigationIcon,
} from "../components/icons/AppShellIcons";
import { ChevronDownIcon } from "../components/icons/PersonalPageIcons";
import { AppShell } from "../components/layout/AppShell";
import { useSharedTasks } from "../features/tasks/TasksContext";
import {
  HELP_FAQS,
  HELP_GUIDES,
  HELP_TOPICS,
  QUICK_START_STEPS,
  type HelpIconKey,
  type HelpTopicId,
} from "../features/help/helpDocsData";
import "./PersonalPage.css";
import "./HelpDocsPage.css";

function GuideIcon({ icon }: { icon: HelpIconKey }) {
  switch (icon) {
    case "tasks":
      return <TasksNavigationIcon />;
    case "calendar":
      return <CalendarNavigationIcon />;
    case "team":
      return <TeamNavigationIcon />;
    case "group-tasks":
      return <GroupTasksNavigationIcon />;
    case "profile":
      return <ProfileNavigationIcon />;
    case "settings":
      return <SettingsIcon />;
  }
}

/**
 * Interactive Help & Docs user manual for PulseFlow workspaces.
 */
export function HelpDocsPage() {
  const { user, onSignOut } = useProtectedAuth();
  const { stats } = useSharedTasks();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [activeTopic, setActiveTopic] = useState<HelpTopicId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({
    "faq-calendar-missing": true,
  });

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
  const isFiltering = activeTopic !== "all" || Boolean(normalizedQuery);

  const visibleGuides = useMemo(() => {
    return HELP_GUIDES.filter((guide) => {
      const matchesTopic = activeTopic === "all" || guide.topics.includes(activeTopic);
      if (!matchesTopic) return false;
      if (!normalizedQuery) return true;
      const badgeText =
        guide.calendarBadges?.map((b) => `${b.label} ${b.meaning}`).join(" ") ?? "";
      const permText =
        guide.permissionRows?.map((r) => r.capability).join(" ") ?? "";
      const haystack = `${guide.title} ${guide.summary} ${guide.keywords} ${badgeText} ${permText} ${guide.steps
        .map((step) => `${step.lead} ${step.detail}`)
        .join(" ")}`.toLocaleLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activeTopic, normalizedQuery]);

  const visibleFaqs = useMemo(() => {
    return HELP_FAQS.filter((faq) => {
      const matchesTopic = activeTopic === "all" || faq.topics.includes(activeTopic);
      if (!matchesTopic) return false;
      if (!normalizedQuery) return true;
      return `${faq.question} ${faq.answer}`.toLocaleLowerCase().includes(normalizedQuery);
    });
  }, [activeTopic, normalizedQuery]);

  const showQuickStart =
    !normalizedQuery && (activeTopic === "all" || activeTopic === "getting-started");
  const hasMatches = visibleGuides.length > 0 || visibleFaqs.length > 0;
  const allVisibleFaqsOpen =
    visibleFaqs.length > 0 && visibleFaqs.every((faq) => Boolean(openFaqIds[faq.id]));

  function toggleFaq(id: string) {
    setOpenFaqIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleAllVisibleFaqs() {
    const nextOpen = !allVisibleFaqsOpen;
    setOpenFaqIds((prev) => {
      const updated = { ...prev };
      for (const faq of visibleFaqs) {
        updated[faq.id] = nextOpen;
      }
      return updated;
    });
  }

  function resetFilters() {
    setActiveTopic("all");
    setSearchQuery("");
  }

  return (
    <AppShell
      user={user}
      onSignOut={onSignOut}
      taskCountBadge={stats.total}
      showPrimaryAction={false}
    >
      <main className="pf-content help-content">
        <header className="help-header">
          <div>
            <span className="help-eyebrow">Support &amp; Documentation</span>
            <h1>Help &amp; Docs</h1>
            <p className="help-header__subtitle">
              User manual for managing personal tasks, schedules, teams, and appearance in PulseFlow.
            </p>
          </div>
        </header>

        <div className="help-controls">
          <div
            className="help-search"
            onClick={(event) => {
              if (!(event.target instanceof HTMLButtonElement)) {
                searchInputRef.current?.focus();
              }
            }}
          >
            <span aria-hidden="true">⌕</span>
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && searchQuery) {
                  setSearchQuery("");
                }
              }}
              placeholder="Search guides, buttons, or questions..."
              aria-label="Search Help and Docs"
            />
            {searchQuery && (
              <button
                type="button"
                className="help-search__clear"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
              >
                ×
              </button>
            )}
          </div>

          <div className="help-topics-row">
            <div className="help-topics" role="group" aria-label="Filter by topic">
              {HELP_TOPICS.map((topic) => {
                const isSelected = activeTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    aria-pressed={isSelected}
                    className={`help-topic-btn ${isSelected ? "help-topic-btn--active" : ""}`}
                    onClick={() => setActiveTopic(topic.id)}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
            {isFiltering && (
              <p className="help-results-status" role="status">
                {visibleGuides.length} {visibleGuides.length === 1 ? "guide" : "guides"} ·{" "}
                {visibleFaqs.length} {visibleFaqs.length === 1 ? "question" : "questions"} matched
              </p>
            )}
          </div>
        </div>

        {showQuickStart && (
          <section className="help-quickstart" aria-labelledby="help-quickstart-heading">
            <div className="help-quickstart__head">
              <h2 id="help-quickstart-heading">Quick Start in 3 Steps</h2>
              <p>Everything you need to start organizing work with PulseFlow.</p>
            </div>
            <div className="help-quickstart__grid">
              {QUICK_START_STEPS.map((item) => (
                <article key={item.step} className="help-step-card">
                  <span className="help-step-card__num" aria-hidden="true">
                    {item.step}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {!hasMatches ? (
          <div className="help-empty" role="status">
            <p>
              {searchQuery.trim()
                ? <>No help guides or questions match &ldquo;{searchQuery.trim()}&rdquo;.</>
                : "No help guides or questions match the selected topic."}
            </p>
            <button type="button" className="pf-btn-secondary" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {visibleGuides.length > 0 && (
              <section aria-labelledby="help-guides-heading">
                <div className="help-section-head">
                  <h2 id="help-guides-heading">Feature Guides</h2>
                  <span>
                    {visibleGuides.length} {visibleGuides.length === 1 ? "guide" : "guides"}
                  </span>
                </div>
                <div
                  className={`help-guides-grid ${
                    visibleGuides.length === 1 ? "help-guides-grid--single" : ""
                  }`}
                >
                  {visibleGuides.map((guide) => (
                    <article key={guide.id} className="help-guide-card">
                      <div className="help-guide-card__top">
                        <span className="help-guide-card__icon" aria-hidden="true">
                          <GuideIcon icon={guide.icon} />
                        </span>
                        <div>
                          <h3>{guide.title}</h3>
                          <p>{guide.summary}</p>
                        </div>
                      </div>
                      <ul className="help-guide-card__list">
                        {guide.steps.map((step) => (
                          <li key={step.lead}>
                            <strong>{step.lead}</strong> {step.detail}
                          </li>
                        ))}
                      </ul>

                      {guide.calendarBadges && (
                        <div className="help-cal-legend" aria-label="Calendar status colors">
                          {guide.calendarBadges.map((badge) => (
                            <div key={badge.label} className="help-cal-legend__item">
                              <span className={`help-cal-pill help-cal-pill--${badge.tone}`}>
                                <span className="help-cal-pill__dot" aria-hidden="true" />
                                {badge.label}
                              </span>
                              <span>{badge.meaning}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {guide.permissionRows && (
                        <div className="help-perm-wrap">
                          <table className="help-perm-table" aria-label="Host and Member permissions">
                            <thead>
                              <tr>
                                <th>Team action</th>
                                <th>Host</th>
                                <th>Member</th>
                              </tr>
                            </thead>
                            <tbody>
                              {guide.permissionRows.map((row) => (
                                <tr key={row.capability}>
                                  <td>{row.capability}</td>
                                  <td>
                                    {row.host ? (
                                      <span className="help-perm-yes" aria-label="Allowed">✓</span>
                                    ) : (
                                      <span className="help-perm-no" aria-label="Not allowed">—</span>
                                    )}
                                  </td>
                                  <td>
                                    {row.member ? (
                                      <span className="help-perm-yes" aria-label="Allowed">✓</span>
                                    ) : (
                                      <span className="help-perm-no" aria-label="Not allowed">—</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <div className="help-guide-card__footer">
                        <Link className="help-guide-card__link" to={guide.ctaTo}>
                          {guide.ctaLabel} →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {visibleFaqs.length > 0 && (
              <section aria-labelledby="help-faq-heading">
                <div className="help-section-head">
                  <h2 id="help-faq-heading">Frequently Asked Questions</h2>
                  <div className="help-section-head__meta">
                    <span>
                      {visibleFaqs.length} {visibleFaqs.length === 1 ? "question" : "questions"}
                    </span>
                    {visibleFaqs.length > 1 && (
                      <button
                        type="button"
                        className="help-faq-toggle-all"
                        onClick={toggleAllVisibleFaqs}
                      >
                        {allVisibleFaqsOpen ? "Collapse all" : "Expand all"}
                      </button>
                    )}
                  </div>
                </div>
                <div className="help-faq-list">
                  {visibleFaqs.map((faq) => {
                    const isOpen = Boolean(openFaqIds[faq.id]);
                    const panelId = `${faq.id}-answer`;
                    return (
                      <article key={faq.id} className="help-faq-item">
                        <button
                          type="button"
                          className="help-faq-item__trigger"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleFaq(faq.id)}
                        >
                          <span>{faq.question}</span>
                          <span
                            className={`help-faq-item__caret ${isOpen ? "help-faq-item__caret--open" : ""}`}
                            aria-hidden="true"
                          >
                            <ChevronDownIcon />
                          </span>
                        </button>
                        {isOpen && (
                          <p id={panelId} className="help-faq-item__answer">
                            {faq.answer}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

        <footer className="help-footer">
          <div>
            <h2>Ready to get back to work?</h2>
            <p>PulseFlow · Personal &amp; Team Productivity Workspace</p>
          </div>
          <Link className="pf-btn-primary help-footer__cta" to="/personal">
            Back to My Tasks →
          </Link>
        </footer>
      </main>
    </AppShell>
  );
}
