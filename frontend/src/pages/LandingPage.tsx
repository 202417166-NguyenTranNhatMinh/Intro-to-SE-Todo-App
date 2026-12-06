import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

function PulseFlowMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <rect x="2" y="2" width="28" height="28" rx="9" fill="currentColor" />
        <path
          d="m8.5 16.3 4.7 4.6 10.3-10.1"
          stroke="white"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4 10h11m-4-4 4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z"
        fill="currentColor"
      />
      <path
        d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z"
        fill="currentColor"
      />
    </svg>
  );
}

const features = [
  {
    number: "01",
    icon: "◷",
    title: "A clearer personal day",
    description:
      "Bring your tasks, deadlines, and priorities into one calm, focused view.",
    tone: "blue",
  },
  {
    number: "02",
    icon: "♧",
    title: "Better work, together",
    description:
      "Keep group work organized with shared spaces for teams and projects.",
    tone: "violet",
  },
  {
    number: "03",
    icon: "✦",
    title: "Priorities that make sense",
    description:
      "Use AI-assisted sorting to find a sensible order for the work ahead.",
    tone: "mint",
  },
];

const heroSlides = [
  {
    kicker: "YOUR WORK, IN A BETTER RHYTHM",
    heading: "Make space for the work that",
    accent: "moves you forward.",
    description:
      "Plan your day, keep your team in sync, and find your next priority — all in one thoughtful workspace.",
  },
  {
    kicker: "PERSONAL FOCUS, TEAM MOMENTUM",
    heading: "Bring your team into a",
    accent: "better rhythm.",
    description:
      "Keep personal goals and shared tasks in sync, and make steady progress together — one thoughtful workspace.",
  },
];

export function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const planeRef = useRef<HTMLSpanElement>(null);
  const revealedBackgroundRef = useRef<HTMLDivElement>(null);
  const baseMessageRef = useRef<HTMLDivElement>(null);
  const revealedMessageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const plane = planeRef.current;
    const revealedBackground = revealedBackgroundRef.current;
    const baseMessage = baseMessageRef.current;
    const revealedMessage = revealedMessageRef.current;

    if (
      !hero ||
      !plane ||
      !revealedBackground ||
      !baseMessage ||
      !revealedMessage ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let frameId = 0;
    let startedAt = 0;
    let width = 0;
    let height = 0;

    const measure = () => {
      width = hero.clientWidth;
      height = hero.clientHeight;
    };

    const animate = (now: number) => {
      if (startedAt === 0) startedAt = now;

      const elapsed = now - startedAt;
      const flightDuration = 7000;
      const turnDuration = 600;
      const cycleDuration = flightDuration * 2 + turnDuration * 2;
      const cycleTime = elapsed % cycleDuration;
      let flightProgress: number;
      let direction: 1 | -1;

      if (cycleTime < flightDuration) {
        const phase = cycleTime / flightDuration;
        flightProgress = (1 - Math.cos(Math.PI * phase)) / 2;
        direction = 1;
      } else if (cycleTime < flightDuration + turnDuration) {
        flightProgress = 1;
        direction = -1;
      } else if (cycleTime < flightDuration * 2 + turnDuration) {
        const phase = (cycleTime - flightDuration - turnDuration) / flightDuration;
        flightProgress = (1 + Math.cos(Math.PI * phase)) / 2;
        direction = -1;
      } else {
        flightProgress = 0;
        direction = 1;
      }

      const progress = flightProgress;
      const x = -24 + flightProgress * (width * 1.2 + 48);
      const waveAmplitude = Math.min(height * 0.12, width * 0.15);
      const wavePhase = flightProgress * Math.PI * 3;
      const y = height / 2 + waveAmplitude * Math.sin(wavePhase);
      const slope =
        (waveAmplitude * Math.PI * 3 * Math.cos(wavePhase)) / (width * 1.2 + 48);
      const rotation =
        (Math.atan(slope) * 180) / Math.PI +
        20 +
        (direction === -1 ? 180 : 0);
      const fade = Math.min(1, Math.max(0, (progress - 0.46) / 0.08));

      plane.style.opacity = "1";
      plane.style.transform = `translate(${x - 24}px, ${y - 24}px) rotate(${rotation}deg)`;
      revealedBackground.style.clipPath = `ellipse(${progress * 120}% 100% at 0% 50%)`;
      baseMessage.style.opacity = String(1 - fade);
      revealedMessage.style.opacity = String(fade);
      hero.classList.toggle("is-revealed", fade === 1);
      frameId = window.requestAnimationFrame(animate);
    };

    measure();
    window.addEventListener("resize", measure);
    frameId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <main className="landing-page">
      <header className="site-header">
        <Link className="site-brand" to="/" aria-label="PulseFlow home">
          <PulseFlowMark />
          <span>PulseFlow</span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="site-header__actions">
          <Link className="sign-in-link" to="/login">
            Sign in
          </Link>
          <Link className="button button--small button--primary" to="/login">
            Get started <ArrowIcon />
          </Link>
        </div>
      </header>

      <section className="landing-hero" ref={heroRef}>
        <div
          className="hero-background-reveal"
          ref={revealedBackgroundRef}
          aria-hidden="true"
        />
        <span className="hero-paper-plane" ref={planeRef} aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path
              d="M27.5 4.5 14 18m13.5-13.5-8 23-5.5-9.5L4.5 13l23-8.5Z"
              fill="white"
              stroke="#168fc9"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="m14 18 5.5 4"
              stroke="#168fc9"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <div className="hero-copy">
          <div className="hero-copy__messages">
            {heroSlides.map((slide, index) => (
              <div
                className={`hero-copy__message${index === 1 ? " hero-copy__message--reveal" : ""}`}
                key={slide.kicker}
                aria-hidden={index === 1}
                ref={index === 0 ? baseMessageRef : revealedMessageRef}
              >
                <div className="hero-kicker">
                  <span className="kicker-sparkle">
                    <SparkleIcon />
                  </span>{" "}
                  {slide.kicker}
                </div>
                <h1>
                  {slide.heading} <span>{slide.accent}</span>
                </h1>
                <p className="hero-description">{slide.description}</p>
              </div>
            ))}
          </div>
          <div className="hero-actions">
            <Link className="button button--primary" to="/login">
              Start with Google <ArrowIcon />
            </Link>
            <a className="text-link" href="#features">
              Explore PulseFlow <span>↓</span>
            </a>
          </div>
          <div className="hero-note">
            <span className="avatar-stack" aria-hidden="true">
              <i>M</i>
              <i>A</i>
              <i>J</i>
            </span>
            <span>A calmer way to get things done.</span>
          </div>
        </div>

        <span
          className="hero-decoration hero-decoration--one"
          aria-hidden="true"
        />
        <span
          className="hero-decoration hero-decoration--two"
          aria-hidden="true"
        />
      </section>

      <section className="trust-strip" aria-label="PulseFlow workspace modes">
        <span>MADE FOR THE WAY YOU WORK</span>
        <div>
          <span className="trust-icon">◷</span> Personal focus
        </div>
        <div>
          <span className="trust-icon">♧</span> Shared workspaces
        </div>
        <div>
          <span className="trust-icon">✦</span> AI-assisted planning
        </div>
      </section>

      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="eyebrow">ONE WORKSPACE, MORE MOMENTUM</span>
          <h2>Everything in its right place.</h2>
          <p>
            From your own to-do list to the work you share, PulseFlow helps you
            keep moving with clarity.
          </p>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <div
                className={`feature-card__icon feature-card__icon--${feature.tone}`}
                aria-hidden="true"
              >
                {feature.icon}
              </div>
              <span className="feature-number">{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <a
                href="#how-it-works"
                aria-label={`Learn about ${feature.title}`}
              >
                <ArrowIcon />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="workflow-section" id="how-it-works">
        <div className="workflow-copy">
          <span className="eyebrow">A LITTLE LESS BUSYWORK</span>
          <h2>Get it out of your head. Get it moving.</h2>
          <p>
            Start with what matters today. Organize work on your own or with
            your group, then let a suggested priority order help you take the
            next step.
          </p>
          <Link className="button button--dark" to="/login">
            Find your flow <ArrowIcon />
          </Link>
        </div>
        <div className="workflow-steps">
          <article>
            <span>1</span>
            <div>
              <h3>Capture what needs doing</h3>
              <p>Keep tasks and plans together in one workspace.</p>
            </div>
          </article>
          <article>
            <span>2</span>
            <div>
              <h3>Bring the right people in</h3>
              <p>Switch between personal focus and group work.</p>
            </div>
          </article>
          <article>
            <span>3</span>
            <div>
              <h3>Choose your next move</h3>
              <p>Review priorities and make progress at your pace.</p>
            </div>
          </article>
        </div>
      </section>

      <footer className="site-footer">
        <Link className="site-brand" to="/">
          <PulseFlowMark />
          <span>PulseFlow</span>
        </Link>
        <span>Make room for meaningful progress.</span>
        <Link to="/login">
          Sign in <ArrowIcon />
        </Link>
      </footer>
    </main>
  );
}
