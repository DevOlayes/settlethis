import { useCallback, useEffect, useRef, useState } from "react";
import "./DailyCheckin.css";

type CheckinState = {
  today: string;
  days: Array<{ date: string; checked_in: boolean }>;
  streak: number;
  total_checkins: number;
  checked_in_today: boolean;
  reward_schedule: number[];
  today_reward: number;
  today_streak_day: number;
  reward_credited?: boolean;
  reward_new?: boolean;
  wallet?: {ct_balance:number;sethis_balance:number};
};

export default function DailyCheckin({ onReward }: { onReward?: (wallet:{ct_balance:number;sethis_balance:number},amount:number)=>void }) {
  const [state, setState] = useState<CheckinState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onRewardRef = useRef(onReward);
  useEffect(() => { onRewardRef.current = onReward; }, [onReward]);

  const load = useCallback(async () => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData) { setLoading(false); return; }
    try {
      setError("");
      const response = await fetch("/api/checkin/status", { headers: { "x-telegram-init-data": initData }, cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data?.days) || typeof data?.today !== "string") throw new Error(data?.error || "Your check-in could not be loaded.");
      setState(data as CheckinState);
      if(data.reward_new && data.wallet) onRewardRef.current?.(data.wallet,Number(data.today_reward)||0);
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
      if(data.reward_new && data.wallet) onRewardRef.current?.(data.wallet,Number(data.today_reward)||0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-in could not be recorded.");
    } finally {
      setBusy(false);
    }
  };

  if (!window.Telegram?.WebApp?.initData) return null;
  const rewards = state?.reward_schedule?.length === 7 ? state.reward_schedule : [60,100,150,200,250,300,500];
  const activeDay = state?.checked_in_today
    ? (state.today_reward > 0 ? (state.today_streak_day || ((Math.max(0,state.streak-1)%7)+1)) : ((Math.max(0,state.streak-1)%7)+1))
    : ((state?.streak || 0)%7)+1;
  const claimedThrough = state?.checked_in_today && state.today_reward > 0 ? (state.today_streak_day || activeDay) : activeDay-1;
  const todayReward = state?.today_reward || rewards[Math.max(0,Math.min(6,activeDay-1))];


  return <section className="daily-checkin" aria-label="Daily check-in">
    <div className="daily-checkin-topline"><span><i/> DAILY CHECK-IN · YOUR STREAK</span><span className="daily-checkin-period">7-DAY REWARD</span></div>
    <div className="daily-checkin-hero">
      <div className="daily-checkin-copy">
        <span className="daily-checkin-kicker">SHOW UP. KEEP YOUR RUN GOING.</span>
        <h2>{state?.checked_in_today && state.today_reward > 0 ? "Today's reward is yours." : "Build your daily streak."}</h2>
        <p>{state?.checked_in_today && state.today_reward > 0 ? "You've collected today's SETHIS. Come back tomorrow for the next reward." : "Check in every day, grow your streak and unlock bigger SETHIS rewards."}</p>
      </div>
      <div className="daily-checkin-art" aria-hidden="true">
        <span className="daily-checkin-orbit"/>
        <svg viewBox="0 0 64 64" role="presentation"><path d="M8 50h48" /><path d="M13 45V35h7v10M25 45V27h7v18M37 45V19h7v26M49 45V10h5v35"/><path d="m11 25 13-9 10 3 15-12"/><path d="M42 7h7v7"/></svg>
      </div>
    </div>
    <div className="daily-checkin-streakline">
      <div className="daily-checkin-streak-number"><strong>{loading ? "—" : state?.streak ?? 0}</strong><span>DAY STREAK</span></div>
      <div className="daily-checkin-streak-note"><b>{state?.checked_in_today && state.today_reward > 0 ? "+"+state.today_reward.toLocaleString()+" SETHIS collected" : "+"+todayReward.toLocaleString()+" SETHIS waiting today"}</b><small>{loading ? "Loading your activity…" : state?.checked_in_today && state.today_reward > 0 ? "Your next reward unlocks tomorrow." : "Day "+activeDay+" of 7 · Day 7 pays 500 SETHIS."}</small></div>
    </div>
    <div className="daily-checkin-calendar" aria-label="Seven-day SETHIS reward ladder">
      {rewards.map((amount,index)=>{const day=index+1,claimed=!loading&&day<=claimedThrough,isCurrent=!loading&&day===activeDay&&!(state?.checked_in_today&&state.today_reward>0);return <div className={"daily-checkin-date"+(claimed?" is-done":"")+(isCurrent?" is-today":"")+(day===7?" is-grand-prize":"")+(loading?" is-loading":"")} key={day}>
        <span>{day===7?"BONUS":"DAY "+day}</span><b>{day===7?"★":day}</b><small>+{amount}</small><em>SETHIS</em>
      </div>;})}
    </div>
    <button className="daily-checkin-action" type="button" onClick={checkIn} disabled={loading || busy || !state || (state.checked_in_today && state.today_reward>0)}>
      <span>{loading ? "LOADING YOUR STREAK…" : busy ? "CREDITING YOUR REWARD…" : state?.checked_in_today && state.today_reward>0 ? "TODAY'S REWARD CLAIMED · +"+state.today_reward.toLocaleString()+" SETHIS" : state?.checked_in_today ? "CLAIM TODAY'S +"+todayReward.toLocaleString()+" SETHIS" : "CHECK IN & CLAIM +"+todayReward.toLocaleString()+" SETHIS"}</span>
      <b aria-hidden="true">{state?.checked_in_today && state.today_reward>0 ? "✓" : "↗"}</b>
    </button>
    {error && <div className="daily-checkin-error" role="status"><span>{error}</span><button type="button" onClick={()=>{setLoading(true);void load();}}>RETRY</button></div>}
  </section>;
}
