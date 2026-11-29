import { useCallback, useEffect, useState } from "react";
import "./DailyChallenges.css";

type Challenge = { id:string; challenge_key:string; game_key:string; title:string; description:string; period:string; metric_key:string; progress:number; target:number; complete:boolean; reward_amount:number; claimed:boolean };
export default function DailyChallenges({onReward,onPlay}:{onReward?:(wallet:{ct_balance:number;sethis_balance:number},amount:number)=>void;onPlay:(game:"runner"|"mystery"|"choose")=>void}){
 const [items,setItems]=useState<Challenge[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [claiming,setClaiming]=useState<string|null>(null);
 const [notice,setNotice]=useState("");
 const load=useCallback(async()=>{
  const initData=window.Telegram?.WebApp?.initData;
  if(!initData){setLoading(false);return;}
  try{setError("");const response=await fetch("/api/retention/challenges",{headers:{"x-telegram-init-data":initData},cache:"no-store"});const data=await response.json();if(!response.ok||!Array.isArray(data?.challenges)||data.challenges.length!==3)throw new Error(data?.error||"Your daily challenges are not available yet.");setItems(data.challenges.map((item:Challenge)=>({...item,progress:Math.max(0,Number(item.progress)||0),target:Math.max(1,Number(item.target)||1),complete:Boolean(item.complete),reward_amount:Math.max(1000,Number(item.reward_amount)||1000),claimed:Boolean(item.claimed)})));}
  catch(e){setError(e instanceof Error?e.message:"Challenges are temporarily unavailable.");}
  finally{setLoading(false);}
 },[]);
 const claim=async(item:Challenge)=>{const initData=window.Telegram?.WebApp?.initData;if(!initData||claiming)return;setClaiming(item.id);setNotice("");try{const response=await fetch("/api/retention/challenges/"+encodeURIComponent(item.id)+"/claim",{method:"POST",headers:{"x-telegram-init-data":initData}});const data=await response.json();if(!response.ok)throw new Error(data?.error||"The challenge reward could not be claimed.");setItems(current=>current.map(x=>x.id===item.id?{...x,claimed:true}:x));setNotice("+"+Number(data.reward?.amount||item.reward_amount).toLocaleString()+" SETHIS added to your wallet.");if(data.wallet)onReward?.(data.wallet,Number(data.reward?.amount)||item.reward_amount);}catch(e){setNotice(e instanceof Error?e.message:"The reward could not be claimed.");}finally{setClaiming(null);}};
 useEffect(()=>{
  void load();
  const onVisible=()=>{if(document.visibilityState==="visible")void load();};
  const onGameActivity=()=>{if(document.visibilityState==="visible")void load();};
  const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void load();},15000);
  document.addEventListener("visibilitychange",onVisible);
  window.addEventListener("sethis:game-activity-updated",onGameActivity);
  return()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",onVisible);window.removeEventListener("sethis:game-activity-updated",onGameActivity);};
 },[load]);
 if(!window.Telegram?.WebApp?.initData)return null;
 return <section className="daily-challenges task-retention-card" aria-label="Daily and weekly challenges">
  <header className="daily-challenges-heading"><div><span>PLAY · COMPLETE · EARN</span><h2>Challenges</h2><p>Take on today's goals and earn SETHIS.</p></div><div className="daily-challenges-live"><i/> NEW DAILY GOALS</div></header>
  {notice&&<div className="daily-challenges-notice" role="status">{notice}</div>}
  {loading?<div className="daily-challenges-loading"><span/><span/><span/></div>:error?<div className="daily-challenges-error" role="status"><p>{error}</p><button type="button" onClick={()=>{setLoading(true);void load();}}>RETRY</button></div>:items.length===0?<p className="daily-challenges-error">No active challenges are available right now.</p>:<div className="daily-challenges-list">{items.map(item=>{const percent=Math.min(100,Math.round(100*item.progress/item.target));const unit=item.metric_key.includes("distance")?"m":item.metric_key.includes("footballs")?"football(s)":item.metric_key.includes("points")?"points":item.metric_key.includes("correct")?"correct answers":item.metric_key.includes("wins")?"wins":"games";const game=item.game_key==="football_runner"?"runner":item.game_key==="mystery_footballer"?"mystery":"choose";const gameName=game==="runner"?"FOOTBALL RUNNER":game==="mystery"?"MYSTERY FOOTBALLER":"BOTH GAMES";return <article className={"daily-challenge-item"+(item.complete?" is-complete":"")} key={item.id}>
   <div className="daily-challenge-card-top"><div className="daily-challenge-game"><span className="daily-challenge-icon">{game==="runner"?"⚽":game==="mystery"?"🧠":"🏆"}</span><span>{item.period==="weekly"?"WEEKLY CHALLENGE":"DAILY CHALLENGE"} <small>{gameName}</small></span></div><div className="daily-challenge-reward"><small>REWARD</small><strong>+{item.reward_amount.toLocaleString()}</strong><b>SETHIS</b></div></div>
   <div className="daily-challenge-main"><div className="daily-challenge-copy"><h3>{item.title}</h3><p>{item.description}</p></div><div className="daily-challenge-progress-row"><div className="daily-challenge-progress"><i style={{width:percent+"%"}}/></div><strong>{item.progress.toLocaleString()}<span> / {item.target.toLocaleString()} {unit}</span></strong></div></div>
   <div className="daily-challenge-footer">{item.complete?<span className="daily-challenge-done">GOAL COMPLETE</span>:<span className="daily-challenge-status">{percent}% COMPLETE</span>}{item.complete?<button className="daily-challenge-claim" type="button" disabled={item.claimed||claiming===item.id} onClick={()=>void claim(item)}>{item.claimed?"REWARD CLAIMED":claiming===item.id?"CREDITING…":"CLAIM REWARD"}</button>:<button className="gamelib-play daily-challenge-play" type="button" aria-label="Play now" onClick={()=>onPlay(game)}><span className="gamelib-play-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.8c0-.8.9-1.3 1.6-.9l9.2 5.3a1 1 0 0 1 0 1.7l-9.2 5.3c-.7.4-1.6-.1-1.6-.9V5.8Z" fill="currentColor"/></svg></span><span>PLAY NOW</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></button>}</div>
  </article>;})}</div>}
 </section>;
}
