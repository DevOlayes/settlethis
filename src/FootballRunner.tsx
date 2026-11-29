import { useEffect, useRef, useState } from "react";
import type createAdHandler from "monetag-tg-sdk";
import type { RewardCelebrationData } from "./RewardCelebration";
import { RunnerEngine } from "./football-runner/RunnerEngine";
import BrandMark from "./BrandMark";
import AvatarDiagnostic from "./AvatarDiagnostic";
import type { TelegramUser } from "./telegram";
import {
  compareRunnerScores,
  createRunnerChallenge,
  createRunnerChallengeUrl,
  decodeRunnerChallenge,
  decodeRunnerChallengeResult,
} from "./football-runner/challenges";
import type { RunnerControls, RunnerHud, RunnerPhase, RunnerRecords, RunnerSummary } from "./football-runner/types";
import "./FootballRunner.css";

type Props = { telegramUser: TelegramUser | null; onBack: () => void; onReward?: (reward: RewardCelebrationData) => void; preview?: boolean; adHandler?: ReturnType<typeof createAdHandler> | null; adZone?:number|null };
const RUNNER_SHARING_ENABLED = false;

async function createRunnerShareCard(summary:RunnerSummary,playerName:string,avatarUrl?:string):Promise<File>{
  const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=675;
  const context=canvas.getContext("2d");if(!context)throw new Error("The challenge card could not be prepared.");
  const ctx=context,background=ctx.createLinearGradient(0,0,1200,675);background.addColorStop(0,"#170b21");background.addColorStop(.58,"#382239");background.addColorStop(1,"#1b1324");ctx.fillStyle=background;ctx.fillRect(0,0,1200,675);
  ctx.strokeStyle="rgba(233,130,114,.22)";ctx.lineWidth=2;for(let x=0;x<=1200;x+=100){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,675);ctx.stroke();}for(let y=0;y<=675;y+=90){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1200,y);ctx.stroke();}
  ctx.strokeStyle="rgba(255,255,255,.16)";ctx.lineWidth=4;ctx.strokeRect(54,54,1092,567);ctx.beginPath();ctx.arc(600,338,180,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(600,60);ctx.lineTo(600,615);ctx.stroke();
  const brandSvg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 460"><path fill="#E98272" d="M27 428L383 429L406 427L428 422L452 413L479 397L495 384L513 364L529 337L536 315L538 283L535 266L522 237L498 208L472 188L431 166L401 158L226 157L225 158L254 175L377 242L410 262L421 275L427 292L426 306L417 324L400 337L381 341L105 341Z"/><path fill="#E98272" d="M64 119L56 136L52 153L52 176L56 192L62 205L75 223L92 239L124 260L166 281L191 289L366 291L335 273L223 217L184 195L170 179L166 166L167 149L173 136L193 117L210 109L230 104L446 105L521 24L521 22L239 21L208 24L165 37L130 54L98 78L77 100Z"/></svg>`;const brandImage=new Image();brandImage.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(brandSvg);try{await brandImage.decode();ctx.drawImage(brandImage,94,72,68,54);}catch{}ctx.fillStyle="#f39a85";ctx.font="900 26px Manrope, Arial";ctx.fillText("SETHIS  ×  FOOTBALL RUNNER",180,116);
  ctx.fillStyle="#fff7f5";ctx.font="900 54px Manrope, Arial";ctx.fillText("RUN COMPLETE.",94,190);
  ctx.fillStyle="#e5c9c6";ctx.font="700 23px Manrope, Arial";ctx.fillText("A NEW SCORE IS ON THE BOARD.",96,231);
  ctx.save();ctx.beginPath();ctx.arc(160,340,62,0,Math.PI*2);ctx.closePath();ctx.clip();
  let avatarLoaded=false;
  if(avatarUrl){try{const avatar=new Image();avatar.crossOrigin="anonymous";const loaded=new Promise<void>(resolve=>{avatar.onload=()=>resolve();avatar.onerror=()=>resolve();avatar.src=avatarUrl;});await Promise.race([loaded,new Promise<void>(resolve=>window.setTimeout(resolve,1300))]);if(avatar.complete&&avatar.naturalWidth>0){ctx.drawImage(avatar,98,278,124,124);avatarLoaded=true;}}catch{}}
  if(!avatarLoaded){ctx.fillStyle="#4a3048";ctx.fillRect(98,278,124,124);ctx.fillStyle="#f39a85";ctx.font="900 58px Manrope, Arial";ctx.textAlign="center";ctx.fillText((playerName.replace(/^@/,"").slice(0,1)||"S").toUpperCase(),160,360);}
  ctx.restore();ctx.textAlign="left";ctx.fillStyle="#f8fafc";ctx.font="900 30px Manrope, Arial";ctx.fillText(playerName.slice(0,28),255,326);ctx.fillStyle="#e5c9c6";ctx.font="700 19px Manrope, Arial";ctx.fillText("IS CHALLENGING YOU TO BEAT THIS RUN",255,362);
  ctx.fillStyle="#f39a85";ctx.font="900 84px Manrope, Arial";ctx.fillText(summary.points.toLocaleString(),94,500);ctx.fillStyle="#f3e4e8";ctx.font="900 22px Manrope, Arial";ctx.fillText("POINTS",98,535);
  ctx.fillStyle="#f8fafc";ctx.font="900 34px Manrope, Arial";ctx.fillText(summary.distance.toLocaleString()+" M",680,490);ctx.fillStyle="#e5c9c6";ctx.font="800 18px Manrope, Arial";ctx.fillText("DISTANCE",684,523);
  ctx.fillStyle="#f8fafc";ctx.font="900 34px Manrope, Arial";ctx.fillText(summary.balls.toLocaleString(),930,490);ctx.fillStyle="#e5c9c6";ctx.font="800 18px Manrope, Arial";ctx.fillText("FOOTBALLS",934,523);
  ctx.fillStyle="#f39a85";ctx.font="900 25px Manrope, Arial";ctx.fillText("CAN YOU BEAT ME?",680,580);
  ctx.fillStyle="#f3e4e8";ctx.font="700 17px Manrope, Arial";ctx.fillText("OPEN THE INVITE AND CHALLENGE LINKS TO JOIN & PLAY",94,586);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("The challenge image could not be generated.")),"image/jpeg",.9));
  return new File([blob],"sethis-football-run-challenge.jpg",{type:"image/jpeg"});
}

const EMPTY_HUD: RunnerHud = { distance: 0, points: 0, balls: 0, speed: 1 };
const EMPTY_RECORDS: RunnerRecords = { bestDistance: 0, bestPoints: 0, totalRuns: 0, recentRuns: [] };


export default function FootballRunner({ telegramUser, onBack, onReward, preview = false, adHandler = null, adZone = null }: Props) {
  const initData = window.Telegram?.WebApp?.initData || "";
  useEffect(() => { if (preview || !telegramUser || !initData) return; const ping = () => { void fetch("/api/game-presence", { method: "POST", headers: { "content-type": "application/json", "x-telegram-init-data": initData }, body: JSON.stringify({ game_key: "football_runner" }), keepalive: true }).catch(() => {}); }; ping(); const timer = window.setInterval(ping, 60000); return () => window.clearInterval(timer); }, [preview, telegramUser, initData]);
  const avatarDiagnostic = window.location.pathname === "/avatar-diagnostic" || new URLSearchParams(window.location.search).get("avatar-test") === "1";
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RunnerControls | null>(null);
  const [phase, setPhase] = useState<RunnerPhase>("ready");
  const phaseRef = useRef<RunnerPhase>("ready");
  phaseRef.current = phase;
  const [summary, setSummary] = useState<RunnerSummary | null>(null);
  const [hud, setHud] = useState<RunnerHud>(EMPTY_HUD);
  const [collectionPulse, setCollectionPulse] = useState(0);
  const [engineError, setEngineError] = useState(false);
  const [engineErrorMessage, setEngineErrorMessage] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [records, setRecords] = useState<RunnerRecords>(EMPTY_RECORDS);
  const [recordsLoading, setRecordsLoading] = useState(!preview);
  const [recordsError, setRecordsError] = useState("");
  const [startBusy, setStartBusy] = useState(false);
  const [savingRun, setSavingRun] = useState(false);
  const [runSaveStatus, setRunSaveStatus] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const runnerAdHandlerRef=useRef<typeof adHandler>(adHandler);
  const runnerAdYmidRef=useRef<Record<string,string>>({});
  const [runnerAdBusy, setRunnerAdBusy] = useState(false);
  const [runnerAdMessage, setRunnerAdMessage] = useState("");
  const [runnerLobbyAdAvailable, setRunnerLobbyAdAvailable] = useState(false);
  const [runnerAdStatusLoaded, setRunnerAdStatusLoaded] = useState(false);
  const [runnerBonusAdsRemaining, setRunnerBonusAdsRemaining] = useState(0);
  const [runnerLobbyCooldownUntil,setRunnerLobbyCooldownUntil]=useState(0);
  const [runnerRunCooldownUntil,setRunnerRunCooldownUntil]=useState(0);
  const [runnerRunAdUsed, setRunnerRunAdUsed] = useState(false);
  const [botUsername,setBotUsername]=useState("");
  const [runnerAccessUnlocked,setRunnerAccessUnlocked]=useState(false);
  const [shareCard,setShareCard] = useState<File|null>(null);
  const [preparedRunnerShare,setPreparedRunnerShare]=useState<{mediaUrl:string;preparedMessageId:string;caption:string;storyCaption:string;challengeUrl:string;expiresAt:number}|null>(null);
  const [sharePreparing,setSharePreparing]=useState(false);
  const [shareDialogOpen,setShareDialogOpen]=useState(false);
  const [tutorialOpen,setTutorialOpen]=useState(false);
  const [tutorialStep,setTutorialStep]=useState(0);
  const [tutorialComplete,setTutorialComplete]=useState(()=>{try{return window.localStorage.getItem("sethis_runner_tutorial_v1")==="complete";}catch{return false;}});
  const tutorialPointer=useRef<{x:number;y:number;id:number}|null>(null);
  const [shareCardBusy,setShareCardBusy] = useState(false);
  useEffect(()=>{
    if(!RUNNER_SHARING_ENABLED||!summary||preview){setShareCard(null);setShareCardBusy(false);return;}
    let cancelled=false;setShareCard(null);setShareCardBusy(true);
    const playerName=telegramUser?.username?"@"+telegramUser.username:telegramUser?.first_name||"A SETHIS player";
    void createRunnerShareCard(summary,playerName,telegramUser?.photo_url).then(file=>{if(!cancelled)setShareCard(file);}).catch(()=>{if(!cancelled)setShareCard(null);}).finally(()=>{if(!cancelled)setShareCardBusy(false);});
    return()=>{cancelled=true;};
  },[summary?.points,summary?.distance,summary?.balls,preview,telegramUser?.username,telegramUser?.first_name,telegramUser?.photo_url]);
  useEffect(()=>{
    if(!RUNNER_SHARING_ENABLED||!summary||preview||!shareCard||!initData){setPreparedRunnerShare(null);setSharePreparing(false);return;}
    let cancelled=false;setPreparedRunnerShare(null);setSharePreparing(true);
    void (async()=>{
      const challenge=createRunnerChallenge({points:summary.points,distance:summary.distance,balls:summary.balls});
      const challengeUrl=createRunnerChallengeUrl(challenge,botUsername);
      const playerName=telegramUser?.username?"@"+telegramUser.username:telegramUser?.first_name||"A SETHIS player";
      let inviteLink="";
      try{const referralResponse=await fetch("/api/referrals",{headers:{"x-telegram-init-data":initData},cache:"no-store"});const referralData=await referralResponse.json();if(referralResponse.ok&&typeof referralData.invite_link==="string")inviteLink=referralData.invite_link;}catch{}
      const caption="🏆 "+playerName.slice(0,28)+" scored "+summary.points.toLocaleString()+" pts in SETHIS Football Runner. Can you beat this run?"+(inviteLink?"\n\nJoin SETHIS with my invite link: "+inviteLink:"");
      const storyBase="🏆 "+playerName+" scored "+summary.points.toLocaleString()+" pts in SETHIS Football Runner. Can you beat this run?";
      const storyCaption=inviteLink&&storyBase.length+inviteLink.length+1<=200?storyBase+" "+inviteLink:storyBase;
      const upload=await fetch("/api/runner/share-card",{method:"POST",headers:{"content-type":"image/jpeg","x-telegram-init-data":initData,"x-share-caption":encodeURIComponent(caption),"x-share-challenge-url":encodeURIComponent(challengeUrl)},body:shareCard,cache:"no-store"});
      const data=await upload.json();
      if(!upload.ok||typeof data.media_url!=="string"||typeof data.prepared_message_id!=="string")throw new Error(data.error||"Your scorecard could not be prepared for Telegram.");
      if(!cancelled)setPreparedRunnerShare({mediaUrl:data.media_url,preparedMessageId:data.prepared_message_id,caption,storyCaption,challengeUrl,expiresAt:Number(data.expires_at)||Math.floor(Date.now()/1000)+600});
    })().catch(error=>{if(!cancelled)setShareStatus(error instanceof Error?error.message:"Your scorecard could not be prepared for sharing.");}).finally(()=>{if(!cancelled)setSharePreparing(false);});
    return()=>{cancelled=true;};
  },[summary?.points,summary?.distance,summary?.balls,shareCard,preview,initData,botUsername,telegramUser?.username,telegramUser?.first_name]);
  const [runAchievement, setRunAchievement] = useState<"first" | "record" | "standard">("standard");
  const activeRunIdRef = useRef<string | null>(null);
  const completedRunIdRef = useRef<string | null>(null);
  const recordsRef = useRef<RunnerRecords>(EMPTY_RECORDS);
  useEffect(() => { setCollectionPulse(hud.balls); }, [hud.balls]);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"restart" | "exit" | null>(null);
  const [incomingChallenge] = useState(() => decodeRunnerChallenge(new URLSearchParams(window.location.search).get("challenge") || telegramUser?.runner_challenge || null));
  const [incomingChallengeResult] = useState(() => decodeRunnerChallengeResult(new URLSearchParams(window.location.search).get("challengeResult")));

  useEffect(() => {
    if (preview || !telegramUser || !initData) { setRecordsLoading(false); return; }
    let active = true;
    fetch("/api/runner/config", { headers: { "x-telegram-init-data": initData }, cache: "no-store" }).then(response=>response.json()).then(data=>{if(active){if(typeof data.bot_username==="string")setBotUsername(data.bot_username);setRunnerAccessUnlocked(Boolean(data.daily_access_unlocked));}}).catch(()=>{});
    fetch("/api/runner/records", { headers: { "x-telegram-init-data": initData }, cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Your Football Runner record is unavailable.");
        return data.records as RunnerRecords;
      })
      .then((saved) => {
        if (!active) return;
        const next: RunnerRecords = {
          bestDistance: Math.max(0, Number(saved.bestDistance) || 0),
          bestPoints: Math.max(0, Number(saved.bestPoints) || 0),
          totalRuns: Math.max(0, Number(saved.totalRuns) || 0),
          recentRuns: Array.isArray(saved.recentRuns) ? saved.recentRuns.slice(0, 20) : [],
        };
        recordsRef.current = next;
        setRecords(next);
        setRecordsError("");
      })
      .catch((error) => {
        if (active) setRecordsError(error instanceof Error ? error.message : "Your record could not be loaded.");
      })
      .finally(() => { if (active) setRecordsLoading(false); });
    return () => { active = false; };
  }, [telegramUser, initData, preview]);

  useEffect(() => {
    if (preview || !telegramUser || !initData) return;
    let active = true;
    fetch("/api/ads/status", { headers: { "x-telegram-init-data": initData }, cache: "no-store" }).then(r => r.ok ? r.json() : null).then(status => {
      if (!active || !status) return;
      setRunnerLobbyAdAvailable(Boolean(status.runner_lobby_available));setRunnerBonusAdsRemaining(Math.max(0,Number(status.runner_run_bonus_remaining)||0));setRunnerLobbyCooldownUntil(Date.now()+Math.max(0,Number(status.runner_lobby_cooldown_seconds)||0)*1000);setRunnerRunCooldownUntil(Date.now()+Math.max(0,Number(status.runner_run_cooldown_seconds)||0)*1000);setRunnerAdStatusLoaded(true);
    }).catch(() => {});
    return () => { active = false; };
  }, [preview, telegramUser, initData]);

  useEffect(()=>{runnerAdHandlerRef.current=adHandler;if(preview||!telegramUser||!adHandler||!adZone)return;const ymid="runner_lobby_"+telegramUser.id+"_"+Date.now()+"_"+crypto.randomUUID().replaceAll("-","");runnerAdYmidRef.current.runner_lobby_gt=ymid;void adHandler({type:"preload",ymid,requestVar:"runner_lobby_gt",timeout:8}).catch(()=>{});},[adHandler,adZone,telegramUser,preview]);

  useEffect(() => {
    if (avatarDiagnostic) return;
    const host = mountRef.current;
    if (!host) return;

    let engine: RunnerEngine;
    try {
      engine = new RunnerEngine(host, {
        onPhase: (nextPhase) => {
          setPhase(nextPhase);
          if (nextPhase === "collision") window.setTimeout(() => engineRef.current?.endCollision(), 0);
        },
        onHud: setHud,
        onEnvironmentStatus: (status) => { if (status === "error") { setEngineError(true); setEngineErrorMessage("The 3D game environment could not be initialized."); } },
        onSummary: (result) => {
          const previousRecords = recordsRef.current;
          setRunAchievement(previousRecords.totalRuns === 0
            ? "first"
            : result.distance > previousRecords.bestDistance || result.points > previousRecords.bestPoints
              ? "record"
              : "standard");
          setRunnerRunAdUsed(false);
          setRunnerAdMessage("");
          setSummary({
            ...result,
            rewardFootball: 0,
            rewardDistance: 0,
            rewardPerformance: 0,
            sethis: 0,
            dailyPreviewEarned: 0,
            dailyPreviewTotal: 0,
            dailyPreviewRemaining: 0,
          });
          if (preview) { setRunSaveStatus("Browser preview only. This run was not saved and earns no GT or SETHIS."); return; }
          const runId = activeRunIdRef.current;
          if (!runId || !initData) {
            setRunSaveStatus("This run could not be linked to your SETHIS account.");
            return;
          }
          setSavingRun(true);
          setRunSaveStatus("Checking and saving your run…");
          fetch("/api/runner/finish", {
            method: "POST",
            headers: { "content-type": "application/json", "x-telegram-init-data": initData },
            body: JSON.stringify({ run_id: runId, distance: result.distance, points: result.points, footballs: result.balls }),
          })
            .then(async (response) => {
              const data = await response.json();
              if (!response.ok) throw new Error(data.error || "Your result could not be saved.");
              return data;
            })
            .then((data) => {
              completedRunIdRef.current = runId;
              activeRunIdRef.current = null;
              window.dispatchEvent(new CustomEvent("sethis:game-activity-updated",{detail:{game:"football_runner"}}));
              if(runnerAdHandlerRef.current&&telegramUser){const bonusYmid="runner_run_"+runId+"_u"+telegramUser.id+"_"+Date.now()+"_"+crypto.randomUUID().replaceAll("-","");runnerAdYmidRef.current.runner_run_sethis=bonusYmid;void runnerAdHandlerRef.current({type:"preload",ymid:bonusYmid,requestVar:"runner_run_sethis",timeout:8}).catch(()=>{});}
              const saved = data.records as RunnerRecords;
              const next: RunnerRecords = {
                bestDistance: Math.max(0, Number(saved.bestDistance) || 0),
                bestPoints: Math.max(0, Number(saved.bestPoints) || 0),
                totalRuns: Math.max(0, Number(saved.totalRuns) || 0),
                recentRuns: Array.isArray(saved.recentRuns) ? saved.recentRuns.slice(0, 20) : [],
              };
              recordsRef.current = next;
              setRecords(next);
              setSummary(current=>current?{...current,sethis:Math.max(0,Number(data.sethis_reward)||0)}:current);
              setRunSaveStatus(Number(data.sethis_reward)>0?"Run saved · "+Number(data.sethis_reward).toLocaleString()+" SETHIS earned.":"Run saved · no SETHIS earned on this run.");
            })
            .catch((error) => {
              activeRunIdRef.current = null;
              setRunSaveStatus(error instanceof Error ? error.message : "Your result could not be saved.");
            })
            .finally(() => setSavingRun(false));
        },
      });
      engine.setSoundEnabled(soundEnabled);
      engineRef.current = engine;
    } catch (error) {
      console.error("Football Runner engine initialization failed.", error);
      setEngineError(true);
      setEngineErrorMessage(error instanceof Error ? error.message : "The 3D game environment could not be initialized.");
      return;
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [preview, initData, avatarDiagnostic]);

  const start = async () => {
    if (startBusy || savingRun) return;
    if (preview) { setStartBusy(true); setConfirmAction(null); setInstructionsOpen(false); setRunSaveStatus(""); engineRef.current?.start(); setStartBusy(false); return; }
    if (!initData || !telegramUser) return;
    setStartBusy(true);
    setConfirmAction(null);
    setInstructionsOpen(false);
    setRunSaveStatus("");
    try {
      const response = await fetch("/api/runner/start", {
        method: "POST",
        headers: { "content-type": "application/json", "x-telegram-init-data": initData },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      if (!response.ok || typeof data.run_id !== "string") throw new Error(data.error || "A new run could not be started.");
      activeRunIdRef.current = data.run_id;
      setRunnerAccessUnlocked(Boolean(data.daily_access_unlocked));
      engineRef.current?.start();
    } catch (error) {
      setRunSaveStatus(error instanceof Error ? error.message : "A new run could not be started.");
    } finally {
      setStartBusy(false);
    }
  };
  const requestStart = () => {
    if (!tutorialComplete) { setTutorialStep(0); setTutorialOpen(true); return; }
    void start();
  };
  const completeTutorialAction = (action:"left"|"right"|"jump"|"slide") => {
    const sequence = ["left","right","jump","slide"] as const;
    if (action !== sequence[tutorialStep]) { setTutorialStep(0); return; }
    const next = tutorialStep + 1;
    setTutorialStep(next);
    if (next === sequence.length) { setTutorialComplete(true); try{window.localStorage.setItem("sethis_runner_tutorial_v1","complete");}catch{} setTutorialOpen(false); void start(); }
  };
  const onTutorialPointerDown = (event:React.PointerEvent<HTMLDivElement>) => {
    tutorialPointer.current = {x:event.clientX,y:event.clientY,id:event.pointerId};
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onTutorialPointerUp = (event:React.PointerEvent<HTMLDivElement>) => {
    const origin=tutorialPointer.current; tutorialPointer.current=null;
    if(!origin||origin.id!==event.pointerId)return;
    const dx=event.clientX-origin.x,dy=event.clientY-origin.y;
    if(Math.max(Math.abs(dx),Math.abs(dy))<28)return;
    if(Math.abs(dx)>Math.abs(dy)*1.15)completeTutorialAction(dx<0?"left":"right");
    else completeTutorialAction(dy<0?"jump":"slide");
  };
  const onTutorialKeyDown = (event:React.KeyboardEvent<HTMLDivElement>) => {
    const actions:Record<string,"left"|"right"|"jump"|"slide">={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"jump",ArrowDown:"slide"};
    const action=actions[event.key];if(action){event.preventDefault();completeTutorialAction(action);}
  };
  const watchRunnerAd = async (placement: "runner_lobby_gt" | "runner_run_sethis") => {
    if (preview || runnerAdBusy || !telegramUser || !initData || !adZone || !runnerAdHandlerRef.current) return;
    if (placement === "runner_run_sethis" && (!summary || savingRun || !completedRunIdRef.current || runnerRunAdUsed)) return;
    setRunnerAdBusy(true);
    if (placement === "runner_run_sethis") setRunnerRunAdUsed(true);
    setRunnerAdMessage("Checking rewarded-ad availability…");
    
    try {
      if(!runnerAdStatusLoaded)throw new Error("Rewarded-ad availability is still being checked. Please try again in a moment.");
      const placementCooldownUntil=placement==="runner_lobby_gt"?runnerLobbyCooldownUntil:runnerRunCooldownUntil;if(Date.now()<placementCooldownUntil)throw new Error("Please wait "+Math.ceil((placementCooldownUntil-Date.now())/60000)+" minute(s) before watching this Runner ad again.");
      if (placement === "runner_lobby_gt" && !runnerLobbyAdAvailable) throw new Error("Your daily lobby ad bonus has already been used.");
      if (placement === "runner_run_sethis" && runnerBonusAdsRemaining <= 0) throw new Error("You have reached today's completed-run ad bonus limit.");
      const ymid = runnerAdYmidRef.current[placement] || (placement === "runner_run_sethis" ? "runner_run_" + completedRunIdRef.current + "_u" + telegramUser.id + "_" + Date.now() + "_" + crypto.randomUUID().replaceAll("-", "") : "runner_lobby_" + telegramUser.id + "_" + Date.now() + "_" + crypto.randomUUID().replaceAll("-", ""));
      const showAd = runnerAdHandlerRef.current;
      if(!showAd)throw new Error("Rewarded ads are not ready yet. Please try again.");
      const result = await showAd({ type: "end", ymid, requestVar: placement }) as { reward_event_type?: string } | undefined;
      
      if(placement==="runner_lobby_gt"){const nextYmid="runner_lobby_"+telegramUser.id+"_"+Date.now()+"_"+crypto.randomUUID().replaceAll("-","");runnerAdYmidRef.current.runner_lobby_gt=nextYmid;void showAd({type:"preload",ymid:nextYmid,requestVar:placement,timeout:8}).catch(()=>{});}
      if (result?.reward_event_type === "non_valued") {
        if(placement==="runner_run_sethis"){const nextYmid="runner_run_"+completedRunIdRef.current+"_u"+telegramUser.id+"_"+Date.now()+"_"+crypto.randomUUID().replaceAll("-","");runnerAdYmidRef.current.runner_run_sethis=nextYmid;void showAd({type:"preload",ymid:nextYmid,requestVar:placement,timeout:8}).catch(()=>{});}
        setRunnerAdMessage(result?.reward_event_type === "non_valued" ? "This ad did not qualify for a reward. No bonus was issued." : "Ad closed. No bonus was issued.");
        if (placement === "runner_run_sethis") setRunnerRunAdUsed(false);
        return;
      }
      setRunnerAdMessage("Ad completed. Verifying your reward…");
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const rr = await fetch("/api/ads/rewards", { headers: { "x-telegram-init-data": initData }, cache: "no-store" });
        if (rr.ok) {
          const data = await rr.json();
          const confirmed = Array.isArray(data.confirmed) ? data.confirmed.find((item: { provider_event_id?: string }) => item.provider_event_id === ymid) : null;
          if (confirmed) {
            const walletResponse=await fetch("/api/wallet",{headers:{"x-telegram-init-data":initData},cache:"no-store"});
            if(walletResponse.ok){const walletData=await walletResponse.json();if(walletData.wallet)window.dispatchEvent(new CustomEvent("sethis:wallet-updated",{detail:walletData.wallet}));}
            const amount=Math.max(0,Number(confirmed.reward_amount)||0);
            onReward?.({amount,token:placement==="runner_run_sethis"?"SETHIS":"GT",source:placement==="runner_run_sethis"?"Football Runner extra run reward":"Football Runner daily ad bonus"});
            if(placement==="runner_run_sethis"){setSummary(current=>current?{...current,sethis:current.sethis+amount}:current);setRunnerAdMessage("Bonus credited: +"+amount.toLocaleString()+" SETHIS. Your wallet has been updated.");}
            else{setRunnerLobbyAdAvailable(false);setRunnerAdMessage("Daily bonus credited: +"+amount.toLocaleString()+" GT. Your wallet has been updated.");}
            const latest=await fetch("/api/ads/status",{headers:{"x-telegram-init-data":initData},cache:"no-store"});if(latest.ok){const v=await latest.json();setRunnerLobbyAdAvailable(Boolean(v.runner_lobby_available));setRunnerBonusAdsRemaining(Math.max(0,Number(v.runner_run_bonus_remaining)||0));setRunnerLobbyCooldownUntil(Date.now()+Math.max(0,Number(v.runner_lobby_cooldown_seconds)||0)*1000);setRunnerRunCooldownUntil(Date.now()+Math.max(0,Number(v.runner_run_cooldown_seconds)||0)*1000);setRunnerAdStatusLoaded(true);}
            return;
          }
          const reward = Array.isArray(data.rewards) ? data.rewards.find((item: { provider_event_id?: string }) => item.provider_event_id === ymid) : null;
          if (reward?.id) {
            const cr = await fetch("/api/ads/rewards/" + encodeURIComponent(reward.id) + "/claim", { method: "POST", headers: { "content-type": "application/json", "x-telegram-init-data": initData }, body: "{}" });
            const claim = await cr.json();
            if (!cr.ok) throw new Error(claim.error || "The ad reward could not be claimed.");
            const amount = Math.max(0, Number(claim.reward?.amount) || 0);
            onReward?.({amount,token:placement==="runner_run_sethis"?"SETHIS":"GT",source:placement==="runner_run_sethis"?"Football Runner extra run reward":"Football Runner daily ad bonus"});
            if (claim.wallet) window.dispatchEvent(new CustomEvent("sethis:wallet-updated", { detail: claim.wallet }));
            if (placement === "runner_run_sethis") {
              setSummary(current => current ? { ...current, sethis: current.sethis + amount } : current);
              setRunnerAdMessage("Bonus claimed: +" + amount.toLocaleString() + " SETHIS. Your wallet has been updated.");
            } else {
              setRunnerLobbyAdAvailable(false);
              setRunnerAdMessage("Daily bonus claimed: +" + amount.toLocaleString() + " GT. Your wallet has been updated.");
            }
            const latest = await fetch("/api/ads/status", { headers: { "x-telegram-init-data": initData }, cache: "no-store" });
            if (latest.ok) { const v = await latest.json(); setRunnerLobbyAdAvailable(Boolean(v.runner_lobby_available)); setRunnerBonusAdsRemaining(Math.max(0, Number(v.runner_run_bonus_remaining) || 0));setRunnerLobbyCooldownUntil(Date.now()+Math.max(0,Number(v.runner_lobby_cooldown_seconds)||0)*1000);setRunnerRunCooldownUntil(Date.now()+Math.max(0,Number(v.runner_run_cooldown_seconds)||0)*1000); setRunnerAdStatusLoaded(true); }
            return;
          }
        }
        await new Promise(resolve => window.setTimeout(resolve, 500));
      }
      setRunnerAdMessage("Your ad was completed. Monetag confirmation is processing. Any verified reward will appear in your pending ad rewards.");
    } catch (error) {
      if(placement==="runner_run_sethis"&&completedRunIdRef.current&&telegramUser){const nextYmid="runner_run_"+completedRunIdRef.current+"_u"+telegramUser.id+"_"+Date.now()+"_"+crypto.randomUUID().replaceAll("-","");runnerAdYmidRef.current.runner_run_sethis=nextYmid;const handler=runnerAdHandlerRef.current;if(handler)void handler({type:"preload",ymid:nextYmid,requestVar:placement,timeout:8}).catch(()=>{});}
      setRunnerAdMessage(error instanceof Error ? error.message : "The rewarded ad could not be completed.");
      if (placement === "runner_run_sethis") setRunnerRunAdUsed(false);
    } finally { setRunnerAdBusy(false); }
  };

  const shareRun = () => {
    if(!summary||preview)return;
    setShareDialogOpen(true);
    if(!preparedRunnerShare&&!sharePreparing)setShareStatus("Preparing your personalised scorecard…");
  };
  const shareScoreToStory=()=>{
    if(!preparedRunnerShare){if(shareCard&&!sharePreparing){void shareScoreFallback();return;}setShareStatus("Your scorecard is still being prepared. Please try again in a moment.");return;}
    const webApp=window.Telegram?.WebApp;
    if(webApp?.shareToStory){
      const params:{text:string;widget_link?:{url:string;name:string}}={text:preparedRunnerShare.storyCaption};
      if(telegramUser?.is_premium)params.widget_link={url:preparedRunnerShare.challengeUrl,name:"Play SETHIS"};
      webApp.shareToStory(preparedRunnerShare.mediaUrl,params);
      setShareDialogOpen(false);setShareStatus("Your scorecard is open in Telegram Stories. Review it and post when ready.");return;
    }
    void shareScoreFallback();
  };
  const shareScoreAsMessage=async()=>{
    let prepared=preparedRunnerShare;
    if(!prepared){if(shareCard&&!sharePreparing){void shareScoreFallback();return;}setShareStatus("Your scorecard is still being prepared. Please try again in a moment.");return;}
    if(prepared.expiresAt<=Math.floor(Date.now()/1000)+20){
      if(!shareCard||!initData){void shareScoreFallback();return;}
      setSharePreparing(true);
      try{
        const refreshed=await fetch("/api/runner/share-card",{method:"POST",headers:{"content-type":"image/jpeg","x-telegram-init-data":initData,"x-share-caption":encodeURIComponent(prepared.caption),"x-share-challenge-url":encodeURIComponent(prepared.challengeUrl)},body:shareCard,cache:"no-store"});
        const data=await refreshed.json();
        if(!refreshed.ok||typeof data.media_url!=="string"||typeof data.prepared_message_id!=="string")throw new Error(data.error||"Your Telegram share link expired and could not be refreshed.");
        prepared={...prepared,mediaUrl:data.media_url,preparedMessageId:data.prepared_message_id,expiresAt:Number(data.expires_at)||Math.floor(Date.now()/1000)+600};
        setPreparedRunnerShare(prepared);
      }catch(error){setShareStatus(error instanceof Error?error.message:"Your Telegram share link could not be refreshed.");return;}
      finally{setSharePreparing(false);}
    }
    const webApp=window.Telegram?.WebApp;
    if(webApp?.shareMessage){
      webApp.shareMessage(prepared.preparedMessageId,(sent)=>{setShareStatus(sent?"Your scorecard was shared successfully.":"The scorecard was not sent.");});
      setShareDialogOpen(false);return;
    }
    void shareScoreFallback();
  };
  const shareScoreFallback=async()=>{
    if(!shareCard)return;
    try{
      const text=preparedRunnerShare?.caption||"My SETHIS Football Runner scorecard. Can you beat my run?";
      if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[shareCard]}))){
        await navigator.share({files:[shareCard],title:"SETHIS Football Runner scorecard",text});
        setShareDialogOpen(false);setShareStatus("Your scorecard is ready to share.");return;
      }
      const objectUrl=URL.createObjectURL(shareCard),anchor=document.createElement("a");anchor.href=objectUrl;anchor.download=shareCard.name;document.body.appendChild(anchor);anchor.click();anchor.remove();window.setTimeout(()=>URL.revokeObjectURL(objectUrl),30000);
      if(navigator.share)await navigator.share({title:"SETHIS Football Runner scorecard",text});
      setShareDialogOpen(false);setShareStatus("Your scorecard image has been downloaded. You can attach it to your message.");
    }catch(error){if(error instanceof Error&&error.name==="AbortError")return;setShareStatus(error instanceof Error?error.message:"The scorecard could not be shared.");}
  };
  const pause = () => engineRef.current?.pause();
  const resume = () => {
    setConfirmAction(null);
    engineRef.current?.resume();
  };
  const requestExit = () => {
    if (phaseRef.current === "running") engineRef.current?.pause();
    setConfirmAction("exit");
  };
  const requestRestart = () => {
    if (phase === "running") engineRef.current?.pause();
    setConfirmAction("restart");
  };
  useEffect(()=>{
    const webApp=window.Telegram?.WebApp;
    if(!webApp)return;
    const backButton=webApp.BackButton;
    const handleBack=()=>requestExit();
    webApp.disableVerticalSwipes?.();
    backButton?.show();
    backButton?.onClick(handleBack);
    const handleDeactivated=()=>{if(phaseRef.current==="running")engineRef.current?.pause();};
    webApp.onEvent?.("deactivated",handleDeactivated);
    return()=>{
      backButton?.offClick(handleBack);
      backButton?.hide();
      webApp.offEvent?.("deactivated",handleDeactivated);
      webApp.enableVerticalSwipes?.();
      if(webApp.isFullscreen)webApp.exitFullscreen?.();
    };
  },[]);
  const confirmPendingAction = () => {
    const action = confirmAction;
    setConfirmAction(null);
    if (action === "restart") void start();
    if (action === "exit") onBack();
  };

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (confirmAction) {
        setConfirmAction(null);
        return;
      }
      if (phase === "running") engineRef.current?.pause();
      else if (phase === "paused") requestExit();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [phase, confirmAction]);
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    engineRef.current?.setSoundEnabled(next);
  };

  if (avatarDiagnostic) return <AvatarDiagnostic onBack={onBack} />;

  return (
    <div className="football-runner-page">
      <header className="runner-topbar">
        <button className="runner-back-button" onClick={requestExit} aria-label="Back to Games">BACK TO GAMES</button>
        <div className="runner-brand-lockup"><b>SETHIS <i>×</i> RUNNER</b><span>RUNNER FIELD SERIES</span></div>
        <span className="runner-prototype-tag">{preview ? "PREVIEW · NO REWARDS" : ""}</span>
        <button className="runner-sound-toggle" type="button" onClick={toggleSound} aria-pressed={soundEnabled} aria-label={soundEnabled ? "Mute game sound" : "Enable game sound"} title={soundEnabled ? "Mute sound" : "Turn sound on"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>{soundEnabled?<><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></>:<path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>}</svg></button>
      </header>

      <section className="runner-stage-wrap">


        <div className="runner-stage" ref={mountRef}>
          {phase === "running" && <div className="runner-hud" aria-label="Live game statistics" aria-live="off">
          <div className="runner-hud-distance"><small><span>↗</span> DISTANCE</small><b>{hud.distance.toLocaleString()}<em>m</em></b></div>
          <div className="runner-hud-points"><small><span>✦</span> SCORE</small><b key={collectionPulse} className="runner-points-value">{hud.points.toLocaleString()}</b></div>
          <div className="runner-hud-balls"><small><span>⚽</span> BALLS</small><b>{hud.balls.toLocaleString()}</b></div>
          <div className="runner-hud-speed"><small><span>ϟ</span> SPEED</small><b>{hud.speed.toFixed(1)}<em>×</em></b></div>
          </div>}
          {engineError ? (
            <div className="runner-overlay">
              <span className="runner-overline">GAME ENGINE UNAVAILABLE</span>
              <h1>This device can't start the 3D scene.</h1>
              <p>{engineErrorMessage || "Try a browser with WebGL support."} If the problem continues, reload the game or return to Games.</p>
              <button onClick={onBack}>BACK TO SETHIS</button>
            </div>
          ) : phase !== "running" ? (
            <div className="runner-overlay">
              {phase === "ready" && <>
                <div className="runner-lobby-hero" aria-label="SETHIS football runner field">
                  <span>THE RUNNER FIELD · ENDLESS RUN</span>
                </div>
                <div className="runner-lobby-title">
                  <div className="runner-lobby-title-copy">
                    <span className="runner-overline">THE RUNNER FIELD CHALLENGE</span>
                    <h1>CHASE <i>THE</i><br/>DISTANCE.</h1>
                    <p>Three lanes. No easy route. Your record to break.</p>
                  </div>
                  <BrandMark className="runner-game-emblem" />
                </div>
                {incomingChallenge && <section className="runner-challenge-banner">
                  <span>ONE-ON-ONE CHALLENGE · {incomingChallenge.id.slice(0, 8).toUpperCase()}</span>
                  <b>BEAT {incomingChallenge.score.points.toLocaleString()} POINTS</b>
                  <small>{incomingChallenge.score.distance.toLocaleString()} m · {incomingChallenge.score.balls} footballs</small>
                  <i>Highest points wins; distance, then footballs, break ties. Send your result back after the run. Shared scores are not verified.</i>
                </section>}
                {incomingChallengeResult && <section className="runner-challenge-banner runner-challenge-result-banner">
                  <span>CHALLENGE RESULT RECEIVED</span>
                  <b>{compareRunnerScores(incomingChallengeResult.result, incomingChallengeResult.challenge.score) > 0 ? "YOUR CHALLENGE WAS BEATEN" : compareRunnerScores(incomingChallengeResult.result, incomingChallengeResult.challenge.score) < 0 ? "YOU HELD THE SCORE" : "IT'S A TIE"}</b>
                  <small>Original: {incomingChallengeResult.challenge.score.points.toLocaleString()} pts · Reply: {incomingChallengeResult.result.points.toLocaleString()} pts</small>
                  <i>{new Date(incomingChallengeResult.completedAt).toLocaleString()} · Self-reported web result, not server-verified.</i>
                </section>}
                <section className="runner-lobby-records" aria-label="Your running record">
                  <div><small>BEST DISTANCE</small><b>{preview ? "—" : recordsLoading ? "…" : records.bestDistance.toLocaleString()+" m"}</b></div>
                  <div><small>RUNS PLAYED</small><b>{preview ? "PRACTICE" : recordsLoading ? "…" : records.totalRuns.toLocaleString()}</b></div>
                  {!preview && recordsError && <p className="runner-record-error">{recordsError}</p>}
                </section>
                {instructionsOpen && <section className="runner-instructions" aria-label="How to play">
                  <div className="runner-instructions-heading">HOW TO PLAY</div>
                  <div className="runner-instruction-row"><b>← / →</b><span>Change lanes to avoid obstacles.</span></div>
                  <div className="runner-instruction-row"><b>↑ / SPACE</b><span>Jump over cones and low hurdles.</span></div>
                  <div className="runner-instruction-row"><b>↓</b><span>Slide beneath low training bars.</span></div>
                  <div className="runner-instruction-row"><b>FOOTBALLS</b><span>Move into their lane to collect them automatically.</span></div>
                  <p>One collision ends the run. Watch the route ahead and keep a safe lane open.</p>
                </section>}
                {!preview&&<div className="runner-entry-note"><b>{runnerAccessUnlocked?"ACCESS UNLOCKED TODAY":"500 GT DAILY ACCESS"}</b><span>{runnerAccessUnlocked?"Repeat runs are free for the rest of today.":"Pay once to unlock unlimited runs for today."} Earn SETHIS from verified performance. Less-active accounts have a starter daily limit; consistently active players unlock uncapped performance rewards.</span></div>}
                {!preview && <button type="button" className="runner-ad-optional" onClick={() => void watchRunnerAd("runner_lobby_gt")} disabled={runnerAdBusy || !runnerAdStatusLoaded || !runnerLobbyAdAvailable || !adZone}>{runnerAdBusy ? "VERIFYING REWARD…" : !adZone ? "REWARDED ADS UNAVAILABLE" : !runnerAdStatusLoaded ? "CHECKING DAILY BONUS…" : runnerLobbyAdAvailable ? "▶  WATCH AD · GET 100 GT" : "DAILY AD BONUS CLAIMED"}</button>}
                {runnerAdMessage && phase === "ready" && <p className="runner-ad-status" role="status">{runnerAdMessage}</p>}
                <div className="runner-ready-actions">
                  <button onClick={requestStart} disabled={startBusy || savingRun}>{savingRun?"SAVING RESULT…":startBusy?"PREPARING RUN…":"START RUN"}</button>
                  <button className="runner-secondary" onClick={() => setInstructionsOpen((open) => !open)} aria-expanded={instructionsOpen}>{instructionsOpen ? "HIDE INSTRUCTIONS" : "HOW TO PLAY"}</button>
                </div>
                <small>SWIPE LEFT OR RIGHT TO CHANGE LANES · UP TO JUMP · DOWN TO SLIDE</small>
              </>}
              {phase === "collision" && <div className="runner-collision-panel"><span className="runner-overline">RUN COMPLETE</span><h1>THAT’S THE RUN.</h1><p>Your result is being prepared.</p></div>}
              {phase === "paused" && <>
                <span className="runner-overline">TAKE A BREATHER</span>
                <h1>Run paused</h1>
                <p>Your distance and collected footballs are safe.</p>
                <button onClick={resume}>RESUME RUN <span>→</span></button>
                <button className="runner-secondary" onClick={requestRestart}>RESTART RUN</button>
                <button className="runner-text-action" onClick={requestExit}>EXIT TO GAMES</button>
              </>}
              {phase === "over" && summary && <>
                <div className={"runner-result-screen runner-result-" + runAchievement}>
                  <div className="runner-result-kicker"><span>✦</span> {runAchievement === "first" ? "MILESTONE UNLOCKED" : runAchievement === "record" ? "NEW PERSONAL RECORD" : "FULL TIME"} <span>✦</span></div>
                  <h1>{runAchievement === "first" ? "FIRST RUN COMPLETE!" : runAchievement === "record" ? "NEW RECORD!" : "RUN COMPLETE"}</h1>
                  {runAchievement !== "standard" && <div className="runner-achievement-banner">{runAchievement === "first" ? "🏆 YOUR FIRST FINISH ON THE RUNNER FIELD" : "🏆 YOU JUST RAISED YOUR PERSONAL BEST"}</div>}
                  <section className="runner-distance-podium" aria-label="Distance achieved">
                    <div className="runner-podium-stars" aria-hidden="true">✦　★　✦</div>
                    <small>YOUR DISTANCE</small>
                    <b>{summary.distance.toLocaleString()}<em>m</em></b>
                    <span>{runAchievement === "first" ? "FIRST FINISH" : runAchievement === "record" ? "PERSONAL BEST" : "KEEP PUSHING"}</span>
                  </section>
                  <section className="runner-result-metrics" aria-label="Your run summary">
                    <div><small>RUNS PLAYED</small><b>{preview ? "PRACTICE" : (records.totalRuns + (savingRun ? 1 : 0)).toLocaleString()}</b></div>
                    <div><small>FOOTBALLS</small><b>{summary.balls.toLocaleString()}</b></div>
                  </section>
                  <section className="runner-sethis-earned-card" aria-label="SETHIS earned this run"><BrandMark className="runner-earned-coin" /><div><small>SETHIS REWARD</small><strong>+{summary.sethis.toLocaleString()} <em>SETHIS</em></strong><span>{preview?"Practice runs do not earn wallet rewards.":savingRun?"Your reward is being confirmed.":summary.sethis>0?"Credited to your SETHIS wallet.":"No SETHIS reward was earned on this run."}</span></div></section>
                  {!preview && <section className="runner-ad-bonus-card" aria-label="Optional SETHIS ad bonus"><div><small>OPTIONAL EXTRA REWARD</small><strong>+2 SETHIS</strong><span>Watch one rewarded ad to add a little extra to this completed run. Your normal reward is already safe.</span></div><button type="button" onClick={() => void watchRunnerAd("runner_run_sethis")} disabled={runnerAdBusy || runnerRunAdUsed || savingRun || !runnerAdStatusLoaded || runnerBonusAdsRemaining <= 0 || !adZone}>{runnerAdBusy ? "VERIFYING REWARD…" : runnerRunAdUsed ? "BONUS AD USED" : !adZone ? "AD UNAVAILABLE" : !runnerAdStatusLoaded ? "CHECKING…" : runnerBonusAdsRemaining <= 0 ? "DAILY LIMIT REACHED" : "▶  WATCH AD"}</button></section>}
                  {runnerAdMessage && phase === "over" && <p className="runner-ad-status" role="status">{runnerAdMessage}</p>}
                  <p>{preview ? "Practice run only · no account rewards." : savingRun ? "Saving your run…" : runSaveStatus || "Your run has been recorded."}</p>
                  <button type="button" className="runner-share-compact-button" aria-label="Share your Football Runner scorecard" onClick={shareRun} disabled={preview||savingRun||sharePreparing||shareCardBusy}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m0 0L7 8m5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    {sharePreparing||shareCardBusy?"PREPARING SCORECARD…":"SHARE WITH FRIENDS"}
                  </button>
                  {RUNNER_SHARING_ENABLED&&shareDialogOpen&&<div className="runner-share-dialog-backdrop" onClick={()=>setShareDialogOpen(false)}><section className="runner-share-dialog" role="dialog" aria-modal="true" aria-labelledby="runner-share-dialog-title" onClick={event=>event.stopPropagation()}>
                    <button type="button" className="runner-share-dialog-close" aria-label="Close share options" onClick={()=>setShareDialogOpen(false)}>×</button>
                    <span className="runner-overline">SETHIS FOOTBALL RUNNER</span><h2 id="runner-share-dialog-title">Share your scorecard</h2><p>Your result is ready as an image with its caption and challenge link.</p>
                    <button type="button" onClick={shareScoreToStory} disabled={sharePreparing||(!preparedRunnerShare&&!shareCard)}>SHARE TO TELEGRAM STORY</button>
                    <button type="button" className="runner-share-dialog-secondary" onClick={shareScoreAsMessage} disabled={sharePreparing||(!preparedRunnerShare&&!shareCard)}>SEND AS PHOTO MESSAGE</button>
                    {sharePreparing&&<small>Preparing your personalised image…</small>}
                  </section></div>}
                  <div className="runner-result-actions">
                    <button onClick={requestStart} disabled={startBusy || savingRun}>{savingRun?"SAVING…":startBusy?"PREPARING…":"PLAY AGAIN"}</button>
                    <button className="runner-secondary" onClick={requestExit}>{preview ? "EXIT PREVIEW" : "EXIT TO GAMES"}</button>
                  </div>
                  {shareStatus && <p className="runner-share-status" role="status">{shareStatus}</p>}
                </div>
              </>}
            </div>
          ) : null}
        {tutorialOpen && <div className="runner-tutorial" role="dialog" aria-modal="true" aria-label="Swipe control tutorial" onPointerDown={onTutorialPointerDown} onPointerUp={onTutorialPointerUp} onPointerCancel={()=>{tutorialPointer.current=null;}} onKeyDown={onTutorialKeyDown} tabIndex={0}>
          <span className="runner-overline">QUICK TOUCH TUTORIAL</span><h2>LEARN THE MOVES</h2><p>Swipe in the direction shown. Complete all four moves and your run starts automatically.</p>
          <div className="runner-tutorial-progress">{["LEFT","RIGHT","JUMP","SLIDE"].map((name,index)=><span key={name} className={index<tutorialStep?"done":index===tutorialStep?"current":""}>{index<tutorialStep?"✓":index+1}</span>)}</div>
          <div className="runner-tutorial-gesture">{["←","→","↑","↓"][tutorialStep]}</div>
          <b>{["SWIPE LEFT · CHANGE LANE","SWIPE RIGHT · CHANGE LANE","SWIPE UP · JUMP","SWIPE DOWN · SLIDE"][tutorialStep]}</b>
          <small>USE YOUR FINGER ON THIS PANEL · WRONG DIRECTION RESETS THE LESSON</small>
        </div>}
          {phase === "running" && collectionPulse > 0 && <div key={collectionPulse} className="runner-collect-fly" aria-hidden="true"><span>⚽</span><b>+1 BALL</b></div>}
        </div>

        {phase === "running" && <button className="runner-pause" onClick={pause} aria-label="Pause run">Ⅱ PAUSE</button>}
        {confirmAction && <div className="runner-confirm-backdrop" role="presentation">
          <section className="runner-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="runner-confirm-title">
            <span className="runner-overline">CONFIRM ACTION</span>
            <h2 id="runner-confirm-title">{confirmAction === "restart" ? "Restart this run?" : "Leave Football Runner?"}</h2>
            <p>{confirmAction === "restart" ? "Your current distance and score will be lost. A fresh run will begin." : phase === "over" ? "Return to the SETHIS games page." : phase === "ready" ? "Return to the SETHIS introduction. No run is currently in progress." : "Your current run will end and its progress will not be saved as a completed run."}</p>
            <div className="runner-confirm-actions">
              <button type="button" onClick={() => setConfirmAction(null)}>KEEP PLAYING</button>
              <button type="button" className="runner-confirm-primary" onClick={confirmPendingAction}>{confirmAction === "restart" ? "RESTART" : "EXIT"}</button>
            </div>
          </section>
        </div>}
      </section>


    </div>
  );
}
