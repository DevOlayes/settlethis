import { useCallback, useEffect, useState } from "react";
import "./DailyChallenges.css";

type Challenge = { id:string; title:string; description:string; period:string; progress:number; target:number; complete:boolean };
export default function DailyChallenges(){
 const [items,setItems]=useState<Challenge[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const load=useCallback(async()=>{
  const initData=window.Telegram?.WebApp?.initData;
  if(!initData){setLoading(false);return;}
  try{const response=await fetch("/api/retention/challenges",{headers:{"x-telegram-init-data":initData},cache:"no-store"});const data=await response.json();if(!response.ok||!Array.isArray(data?.challenges))throw new Error(data?.error||"Challenges are temporarily unavailable.");setItems(data.challenges);}
  catch(e){setError(e instanceof Error?e.message:"Challenges are temporarily unavailable.");}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{void load();const onVisible=()=>{if(document.visibilityState==="visible")void load();};document.addEventListener("visibilitychange",onVisible);return()=>document.removeEventListener("visibilitychange",onVisible);},[load]);
 if(!window.Telegram?.WebApp?.initData)return null;
 return <section className="daily-challenges" aria-label="Daily and weekly challenges">
  <header className="daily-challenges-heading"><div><span>PLAY WITH PURPOSE</span><h2>Challenges</h2><p>Small goals. Big match-day energy.</p></div><div className="daily-challenges-live"><i/> ROTATES DAILY</div></header>
  {loading?<div className="daily-challenges-loading"><span/><span/><span/></div>:error?<p className="daily-challenges-error">{error}</p>:<div className="daily-challenges-list">{items.map((item,index)=>{const percent=Math.min(100,Math.round(100*item.progress/item.target));return <article className={"daily-challenge-item"+(item.complete?" is-complete":"")} key={item.id}>
   <div className="daily-challenge-icon">{item.id==="runner_daily"?"⚽":item.id==="mystery_daily"?"🧠":"🏆"}</div>
   <div className="daily-challenge-copy"><div className="daily-challenge-meta"><span>{item.period}</span>{item.complete&&<b>COMPLETED ✓</b>}</div><h3>{item.title}</h3><p>{item.description}</p><div className="daily-challenge-progress"><i style={{width:percent+"%"}}/></div><small>{item.progress}/{item.target} completed</small></div>
   <div className="daily-challenge-percent">{percent}%</div>
  </article>;})}</div>}
 </section>;
}
