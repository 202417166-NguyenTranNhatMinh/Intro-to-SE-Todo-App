import { LandingBrandIcon, LandingArrowIcon, LandingSparkleIcon, LandingFooterLogoIcon } from "../components/icons/LandingPageIcons";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

function PulseFlowMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <LandingBrandIcon />
    </span>
  );
}

function ArrowIcon() {
  return (
    <LandingArrowIcon />
  );
}

function SparkleIcon() {
  return (
    <LandingSparkleIcon />
  );
}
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
      const flightDuration = 5000;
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
      const wavePhase = flightProgress * Math.PI * 5;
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
          <LandingFooterLogoIcon />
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
    </main>
  );
}
