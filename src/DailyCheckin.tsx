import { useCallback, useEffect, useState } from "react";
import "./DailyCheckin.css";

type CheckinState = {
  today: string;
  days: Array<{ date: string; checked_in: boolean }>;
  streak: number;
  total_checkins: number;
  checked_in_today: boolean;
};

function weekday(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en", { weekday: "short" }).toUpperCase();
}
function dateNumber(date: string) {
  return date.slice(8, 10).replace(/^0/, "");
}

export default function DailyCheckin() {
  const [state, setState] = useState<CheckinState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData) { setLoading(false); return; }
    try {
      setError("");
      const response = await fetch("/api/checkin/status", { headers: { "x-telegram-init-data": initData }, cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data?.days) || typeof data?.today !== "string") throw new Error(data?.error || "Your check-in could not be loaded.");
      setState(data as CheckinState);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your check-in could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const onVisible = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const checkIn = async () => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData || busy || state?.checked_in_today) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/checkin", { method: "POST", headers: { "x-telegram-init-data": initData } });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data?.days) || typeof data?.today !== "string") throw new Error(data?.error || "Check-in could not be recorded.");
      setState(data as CheckinState);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-in could not be recorded.");
    } finally {
      setBusy(false);
    }
  };

  if (!window.Telegram?.WebApp?.initData) return null;
  const days = state?.days || [];

  return <section className="daily-checkin" aria-label="Daily check-in">
    <div className="daily-checkin-topline"><span><i/> DAILY CHECK-IN · YOUR STREAK</span><span className="daily-checkin-period">LAST 7 DAYS</span></div>
    <div className="daily-checkin-hero">
      <div className="daily-checkin-copy">
        <span className="daily-checkin-kicker">SHOW UP. KEEP YOUR RUN GOING.</span>
        <h2>{state?.checked_in_today ? "You're on the board." : "Build your daily streak."}</h2>
        <p>{state?.checked_in_today ? "Today's check-in is complete. Come back tomorrow to keep your streak alive." : "Check in once a day and keep your SETHIS momentum moving."}</p>
      </div>
      <div className="daily-checkin-art" aria-hidden="true">
        <span className="daily-checkin-orbit"/>
        <svg viewBox="0 0 64 64" role="presentation"><rect x="10" y="15" width="44" height="39" rx="9"/><path d="M21 10v11M43 10v11M11 27h42"/><path d="m24 39 6 6 12-13"/></svg>
      </div>
    </div>
    <div className="daily-checkin-streakline">
      <div className="daily-checkin-streak-number"><strong>{loading ? "—" : state?.streak ?? 0}</strong><span>DAY STREAK</span></div>
      <div className="daily-checkin-streak-note"><b>{state?.checked_in_today ? "Streak secured for today" : "One check-in. Every day."}</b><small>{loading ? "Loading your activity…" : state?.checked_in_today ? "Your next check-in is available tomorrow." : "Don't let the run stop here."}</small></div>
    </div>
    <div className="daily-checkin-calendar" aria-label="Your last seven check-in days">
      {loading ? Array.from({length:7},(_,index)=><div className="daily-checkin-date is-loading" key={index}><span>---</span><b>·</b><small> </small></div>) : days.map(day=><div className={"daily-checkin-date"+(day.checked_in?" is-done":"")+(day.date===state?.today?" is-today":"")} key={day.date}>
        <span>{weekday(day.date)}</span><b>{dateNumber(day.date)}</b><small>{day.checked_in?"DONE":day.date===state?.today?"TODAY":"—"}</small>
      </div>)}
    </div>
    <button className="daily-checkin-action" type="button" onClick={checkIn} disabled={loading || busy || !state || state.checked_in_today}>
      <span>{loading ? "LOADING YOUR STREAK…" : busy ? "RECORDING CHECK-IN…" : state?.checked_in_today ? "CHECKED IN FOR TODAY" : "CHECK IN TODAY"}</span>
      <b aria-hidden="true">{state?.checked_in_today ? "✓" : "↗"}</b>
    </button>
    {error && <div className="daily-checkin-error" role="status"><span>{error}</span><button type="button" onClick={()=>{setLoading(true);void load();}}>RETRY</button></div>}
  </section>;
}
