import { useCallback, useEffect, useState } from "react";
import "./DailyCheckin.css";

type CheckinState = {
  today: string;
  days: Array<{ date: string; checked_in: boolean }>;
  streak: number;
  total_checkins: number;
  checked_in_today: boolean;
};

function dayLabel(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en", { weekday: "short" }).slice(0, 2);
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
      const response = await fetch("/api/checkin/status", { headers: { "x-telegram-init-data": initData } });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data?.days)) throw new Error(data?.error || "Your check-in could not be loaded.");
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
      if (!response.ok || !Array.isArray(data?.days)) throw new Error(data?.error || "Check-in could not be recorded.");
      setState(data as CheckinState);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-in could not be recorded.");
    } finally {
      setBusy(false);
    }
  };

  if (!window.Telegram?.WebApp?.initData) return null;

  return <section className="daily-checkin task-retention-card" aria-label="Daily check-in">
    <div className="daily-checkin-main">
      <div className="daily-checkin-copy">
        <span className="daily-checkin-eyebrow">DAILY CHECK-IN</span>
        <h2>{state?.checked_in_today ? "You're checked in." : "Keep your streak alive."}</h2>
        <p>{state?.checked_in_today ? "Nice work. Come back tomorrow to keep it going." : "A quick daily visit keeps your momentum going."}</p>
      </div>
      <div className="daily-checkin-streak">
        <strong>{loading ? "—" : state?.streak ?? 0}</strong>
        <span>DAY STREAK</span>
      </div>
    </div>
    <div className="daily-checkin-footer">
      <div className="daily-checkin-days" aria-label="Last seven days">{loading && Array.from({length:7},(_,index)=><div className="daily-checkin-day is-loading" key={index}><span>—</span><i>·</i></div>)}
        {(state?.days || []).map((day) => <div className={"daily-checkin-day" + (day.checked_in ? " is-done" : "") + (day.date === state?.today ? " is-today" : "")} key={day.date}>
          <span>{dayLabel(day.date)}</span><i>{day.checked_in ? "✓" : "·"}</i>
        </div>)}
      </div>
      <button type="button" onClick={checkIn} disabled={loading || busy || !state || state.checked_in_today}>
        {loading ? "LOADING…" : busy ? "CHECKING IN…" : state?.checked_in_today ? "CHECKED IN" : "DAILY CHECK-IN"}
      </button>
    </div>
    {error && <div className="daily-checkin-error" role="status"><span>{error}</span><button type="button" onClick={()=>{setLoading(true);void load();}}>RETRY</button></div>}
  </section>;
}
