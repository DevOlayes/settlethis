import { useEffect, useRef, useState } from "react";
import { Gift, Xmark } from "iconoir-react";
import "./DeveloperCreditsPopup.css";

const DEVELOPER_HANDLE = "@dondeev";
const TELEGRAM_CONTACT_URL = "https://t.me/dondeev";
const ACTIVE_USE_DELAY_MS = 20_000;
const TICK_MS = 250;

type DeveloperCreditsPopupProps = { blocked?: boolean };

function hasVisibleBlockingDialog() {
  return Array.from(document.querySelectorAll(".overlay, [role='dialog'], .modal")).some((element) => {
    if (element.closest(".developer-credit-backdrop")) return false;
    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0;
  });
}

export default function DeveloperCreditsPopup({ blocked = false }: DeveloperCreditsPopupProps) {
  const [open, setOpen] = useState(false);
  const elapsed = useRef(0);
  const lastTick = useRef<number | null>(null);
  const shownThisVisit = useRef(false);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    lastTick.current = performance.now();

    const timer = window.setInterval(() => {
      const now = performance.now();
      const previous = lastTick.current;
      lastTick.current = now;

      if (shownThisVisit.current) return;

      const canCount =
        document.visibilityState === "visible" &&
        !blocked &&
        !hasVisibleBlockingDialog();

      if (!canCount || previous === null) return;

      elapsed.current += Math.max(0, now - previous);
      if (elapsed.current >= ACTIVE_USE_DELAY_MS) {
        shownThisVisit.current = true;
        setOpen(true);
      }
    }, TICK_MS);

    const resetClock = () => {
      lastTick.current = performance.now();
    };

    document.addEventListener("visibilitychange", resetClock);
    window.addEventListener("focus", resetClock);
    window.addEventListener("blur", resetClock);
    window.addEventListener("pageshow", resetClock);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resetClock);
      window.removeEventListener("focus", resetClock);
      window.removeEventListener("blur", resetClock);
      window.removeEventListener("pageshow", resetClock);
    };
  }, [blocked]);

  useEffect(() => {
    if (!open) return;

    closeButton.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  if (!open) return null;

  return (
    <div className="developer-credit-backdrop" onClick={() => setOpen(false)}>
      <section
        className="developer-credit-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="developer-credit-title"
        aria-describedby="developer-credit-description"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeButton}
          type="button"
          className="developer-credit-close"
          aria-label="Close developer information"
          onClick={() => setOpen(false)}
        >
          <Xmark width={19} height={19} />
        </button>

        <div className="developer-credit-topline">
          <div className="developer-credit-icon" aria-hidden="true">
            <Gift width={25} height={25} strokeWidth={1.8} />
          </div>
          <span className="developer-credit-kicker">A NOTE FROM THE CREATOR</span>
        </div>

        <h2 id="developer-credit-title">Have an idea? Let’s build it.</h2>
        <p className="developer-credit-intro" id="developer-credit-description">
          Enjoying SETHIS? I also design and build digital products for people with ideas worth bringing to life.
          Here’s what I can help you create:
        </p>

        <div className="developer-credit-services" aria-label="Development services">
          <article className="developer-credit-service">
            <span className="developer-credit-service-number">01</span>
            <div>
              <strong>Telegram bots & Mini Apps</strong>
              <p>Custom bots, Telegram Web Apps, and engaging in-app experiences.</p>
            </div>
          </article>
          <article className="developer-credit-service">
            <span className="developer-credit-service-number">02</span>
            <div>
              <strong>Websites & web applications</strong>
              <p>Modern, responsive websites and full-featured online platforms.</p>
            </div>
          </article>
          <article className="developer-credit-service">
            <span className="developer-credit-service-number">03</span>
            <div>
              <strong>Automation & integrations</strong>
              <p>Connect services, automate workflows, and reduce repetitive work.</p>
            </div>
          </article>
          <article className="developer-credit-service">
            <span className="developer-credit-service-number">04</span>
            <div>
              <strong>Custom development & source code</strong>
              <p>Purpose-built features, project customisation, and source-code solutions.</p>
            </div>
          </article>
        </div>

        <div className="developer-credit-contact-copy">
          <strong>Have a project in mind or need something similar?</strong>
          <span>Message me directly on Telegram. Tell me what you need and let’s discuss your idea.</span>
        </div>

        <a
          className="developer-credit-contact"
          href={TELEGRAM_CONTACT_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Message the creator on Telegram at dondeev"
        >
          <svg className="developer-credit-telegram-logo" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M23.91 3.79 20.3 20.85c-.27 1.2-.98 1.5-1.99.93l-5.5-4.05-2.65 2.55c-.29.29-.53.53-1.08.53l.39-5.59 10.18-9.2c.44-.39-.1-.61-.68-.22L6.39 13.75.93 12.04c-1.19-.37-1.21-1.19.25-1.76L22.52 2.1c.99-.37 1.86.24 1.39 1.69Z" />
          </svg>
          <span>Message me on Telegram</span>
          <span className="developer-credit-contact-handle">{DEVELOPER_HANDLE}</span>
        </a>

        <span className="developer-credit-signoff">THANK YOU FOR PLAYING SETHIS</span>
      </section>
    </div>
  );
}
