import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Gift, Xmark } from "iconoir-react";
import "./DeveloperCreditsPopup.css";

const DEVELOPER_HANDLE = "@dondeev";
const TELEGRAM_CONTACT_URL = "https://t.me/dondeev";
const ACTIVE_USE_DELAY_MS = 20_000;
const TICK_MS = 250;

type DeveloperCreditsPopupProps = { blocked?: boolean };

export default function DeveloperCreditsPopup({ blocked = false }: DeveloperCreditsPopupProps) {
  const [open, setOpen] = useState(false);
  const elapsed = useRef(0);
  const lastTick = useRef<number | null>(null);
  const shownThisVisit = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = lastTick.current === null ? 0 : Math.min(now - lastTick.current, TICK_MS * 2);
      lastTick.current = now;
      const anotherDialogIsOpen = Boolean(document.querySelector(".overlay, [role='dialog'], .modal"));
      const canCount = document.visibilityState === "visible" && !blocked && !anotherDialogIsOpen;
      if (!canCount || shownThisVisit.current) return;
      elapsed.current += delta;
      if (elapsed.current >= ACTIVE_USE_DELAY_MS) {
        shownThisVisit.current = true;
        setOpen(true);
      }
    }, TICK_MS);

    const resetTick = () => { lastTick.current = performance.now(); };
    document.addEventListener("visibilitychange", resetTick);
    window.addEventListener("focus", resetTick);
    window.addEventListener("blur", resetTick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resetTick);
      window.removeEventListener("focus", resetTick);
      window.removeEventListener("blur", resetTick);
    };
  }, [blocked]);

  if (!open) return null;
  return (
    <div className="developer-credit-backdrop" onClick={() => setOpen(false)}>
      <section className="developer-credit-card" role="dialog" aria-modal="true"
        aria-labelledby="developer-credit-title" aria-describedby="developer-credit-description"
        onClick={(event) => event.stopPropagation()}>
        <button type="button" className="developer-credit-close" aria-label="Close developer credits"
          onClick={() => setOpen(false)}>
          <Xmark width={18} height={18} />
        </button>
        <div className="developer-credit-icon" aria-hidden="true">
          <Gift width={27} height={27} strokeWidth={1.8} />
        </div>
        <span className="developer-credit-kicker">A LITTLE NOTE FROM THE BUILDER</span>
        <h2 id="developer-credit-title">Built with care.</h2>
        <p id="developer-credit-description">
          Crafted by <strong>{DEVELOPER_HANDLE}</strong>. Need a custom bot, Telegram mini app,
          or source code for your next idea? Let’s talk.
        </p>
        <a className="developer-credit-contact" href={TELEGRAM_CONTACT_URL}
          target="_blank" rel="noopener noreferrer">
          <span>Contact on Telegram</span>
          <ArrowUpRight width={17} height={17} />
        </a>
        <span className="developer-credit-signoff">THANK YOU FOR BEING HERE</span>
      </section>
    </div>
  );
}
