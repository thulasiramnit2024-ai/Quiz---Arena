const socket = io();
const $ = id => document.getElementById(id);
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".brand, .hero-title").forEach(zone => {
    zone.addEventListener("pointerenter", () => document.body.classList.add("logo-hovering"));
    zone.addEventListener("pointerleave", () => document.body.classList.remove("logo-hovering"));
  });
}
const ICON_FILES = { star:"star", rocket:"rocket", fox:"fox", panda:"panda", lion:"lion", dragon:"dragon", lightning:"lightning", game:"game", trophy:"trophy", diamond:"diamond" };
let role = null, roomCode = null, playerName = null, selectedChoice = null, timerInterval = null, secondsLeft = 30, levelIntroTimer = null;
const views = ["homeView","hostView","playerView","quizView","resultView"];
function show(id){ views.forEach(v => $(v).classList.toggle("hidden",v!==id)); }
function toast(message){ $("toast").textContent=message; $("toast").classList.remove("hidden"); setTimeout(()=>$("toast").classList.add("hidden"),2800); }
function showLevelIntro(level){
  clearTimeout(levelIntroTimer);
  $("levelIntroText").textContent=`LEVEL ${level}`;
  $("levelIntro").classList.remove("hidden");
  levelIntroTimer=setTimeout(()=>$("levelIntro").classList.add("hidden"),1800);
}
const iconSrc = icon => `/stickers/${ICON_FILES[icon] || "star"}.png`;
function renderPlayers(players, capacity){ $("participantCount").textContent=`${players.length} / ${capacity}`; $("participantList").innerHTML=players.length?players.map(p=>`<div class="person"><span class="avatar"><img src="${iconSrc(p.icon)}" alt="" /></span><span class="person-name">${escapeHtml(p.name)}</span></div>`).join(""):'<p class="muted">Waiting for participants to join…</p>'; $("startBtn").disabled=!players.length; renderStickerCloud("hostStickerCloud",players); }
function renderStickerCloud(id, players){ const cloud=$(id); if(!cloud)return; cloud.innerHTML=players.length?players.map((p,i)=>`<div class="sticker ${p.answered?"answered":""} ${p.correct===true?"correct":p.correct===false?"wrong":""}" style="--i:${i}"><img src="${iconSrc(p.icon)}" alt="" /><span>${escapeHtml(p.name)}</span></div>`).join(""):'<p class="muted">Waiting for participants…</p>'; }
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function normalizeRoomCode(code){return String(code||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6);}
function joinRoom(code,name,icon){code=normalizeRoomCode(code);if(code.length!==6)return toast("Enter a valid 6-character room code.");socket.emit("join-room",{code,name,icon},res=>{if(!res.ok)return toast(res.message);role="player";document.body.classList.add("participant-mode");roomCode=code;playerName=name;$("playerRoom").textContent=`ROOM ${roomCode}`;$("welcomeName").textContent=`Welcome, ${name}!`;show("playerView");});}
$("createBtn").onclick=()=>{if(role==="player"||document.body.classList.contains("participant-mode"))return toast("Participant mode cannot host a quiz.");const capacity=Number($("capacity").value);if(!capacity||capacity<1||capacity>500)return toast("Choose a participant limit from 1 to 500.");socket.emit("create-room",{capacity},res=>{if(!res.ok)return toast(res.message);role="host";document.body.classList.add("host-mode");roomCode=res.code;$("hostCode").textContent=res.code;$("qrImage").src=res.qr;$("joinLink").href=res.joinUrl;$("joinLink").textContent=res.joinUrl;renderPlayers([],capacity);show("hostView");});};
$("joinBtn").onclick=()=>{const code=$("joinCode").value.trim(),name=$("playerName").value.trim(),icon=$("playerIcon").value;if(!code||!name)return toast("Enter the room code and your name.");joinRoom(code,name,icon);};
$("joinCode").addEventListener("input",e=>e.target.value=normalizeRoomCode(e.target.value));
$("copyLink").onclick=async()=>{try{await navigator.clipboard.writeText($("joinLink").href);toast("Invite link copied.");}catch{toast("Copy is unavailable in this browser.");}};
$("startBtn").onclick=()=>socket.emit("host-start",{code:roomCode},res=>{if(!res.ok)toast(res.message);});
$("nextBtn").onclick=()=>socket.emit("host-next",{code:roomCode},res=>{if(!res.ok)toast(res.message);});
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>{location.href="/";});
const params=new URLSearchParams(location.search);if(params.get("join")){document.body.classList.add("participant-mode");$("joinCode").value=params.get("join").toUpperCase();$("playerName").focus();}
socket.on("lobby-update",data=>{if(role==="host"&&data.code===roomCode)renderPlayers(data.participants,data.capacity);});
socket.on("question-start",data=>{
  selectedChoice=null;secondsLeft=30;$("quizRoom").textContent=`ROOM ${roomCode}`;$("questionNumber").textContent=`LEVEL ${data.question.level} • QUESTION ${data.question.number} OF ${data.question.total}`;$("questionText").textContent=data.question.text;$("answeredCount").textContent="0 answered";$("answerStatus").textContent="";$("submitBtn").disabled=true;
  $("options").innerHTML=data.question.options.map((o,i)=>`<button class="option" data-choice="${i}">${String.fromCharCode(65+i)}. ${escapeHtml(o)}</button>`).join("");
  document.querySelectorAll(".option").forEach(b=>b.onclick=()=>{if($("submitBtn").disabled&&selectedChoice!==null)return;selectedChoice=Number(b.dataset.choice);document.querySelectorAll(".option").forEach(x=>x.classList.toggle("selected",x===b));$("submitBtn").disabled=false;});
  $("submitBtn").onclick=()=>{if(selectedChoice===null)return;socket.emit("submit-answer",{choice:selectedChoice},res=>{if(!res.ok)return toast(res.message);$("submitBtn").disabled=true;document.querySelectorAll(".option").forEach(b=>b.disabled=true);$("answerStatus").textContent=res.message;});};
  if(role==="host"){show("hostView");toast(`Question ${data.question.number} has started for all participants.`);}else show("quizView");
  renderStickerCloud("hostStickerCloud",data.participants);
  renderStickerCloud("quizStickerCloud",data.participants);
  if(data.question.number===1)showLevelIntro(data.question.level);
  clearInterval(timerInterval);const start=data.startedAt||Date.now();timerInterval=setInterval(()=>{secondsLeft=Math.max(0,30-Math.floor((Date.now()-start)/1000));$("timer").textContent=`${secondsLeft}s`;$("progressFill").style.width=`${secondsLeft/30*100}%`;if(secondsLeft<=0)clearInterval(timerInterval);},150);
});
socket.on("answer-count",data=>{$("answeredCount").textContent=`${data.answered} / ${data.total} answered`;renderStickerCloud("hostStickerCloud",data.players);renderStickerCloud("quizStickerCloud",data.players);});
socket.on("question-result",data=>{
  clearInterval(timerInterval);
  $("resultEyebrow").textContent=`LEVEL ${data.level} COMPLETE`;
  $("resultTitle").textContent=data.final?"Final leaderboard":`Level ${data.level} leaderboard`;
  $("correctAnswer").textContent="";
  $("leaderboardHeading").textContent=`Points leaderboard · ${data.level * 15} questions`;
  $("answerStats").innerHTML="";
  document.querySelector(".leaderboard-panel").classList.add("points-only");
  renderLeaderboard(data.leaderboard,true);
  $("nextBtn").classList.toggle("hidden",role!=="host"||data.final);$("waitingHost").classList.toggle("hidden",role==="host"||data.final);$("homeAfter").classList.toggle("hidden",!data.final);show("resultView");
});
socket.on("final-result",data=>{
  $("resultEyebrow").textContent="QUIZ FINISHED";
  $("resultTitle").textContent="Final leaderboard";
  $("correctAnswer").textContent="All 45 questions are complete. Congratulations to everyone who played!";
  $("leaderboardHeading").textContent=`Overall rankings · ${data.participantCount ?? data.leaderboard.length} participants`;
  $("answerStats").innerHTML="";
  document.querySelector(".leaderboard-panel").classList.add("points-only");
  renderLeaderboard(data.leaderboard,true);
  $("nextBtn").classList.add("hidden");
  $("waitingHost").classList.add("hidden");
  $("homeAfter").classList.remove("hidden");
  show("resultView");
});
function renderAnswerStats(stats){
  const row = (label, count, score, percent, players, className) => {
    const marker = players[0] ? `<img class="stat-marker" src="${iconSrc(players[0].icon)}" alt="" />` : "";
    const avatars = players.map(p => {
      const playerPercent = stats.maxScore ? Math.round(p.score / stats.maxScore * 100) : 0;
      return `<span class="stat-avatar" title="${escapeHtml(p.name)}"><img src="${iconSrc(p.icon)}" alt="" /><small>${escapeHtml(p.name)}</small><b>${p.score} ${p.score === 1 ? "pt" : "pts"}</b><div class="avatar-score-track"><i style="width:${playerPercent}%"></i></div></span>`;
    }).join("");
    const status = `${score} ${score === 1 ? "point" : "points"}`;
    return `<div class="stat-row ${className}" style="--target:${percent}%"><span>${label}</span><strong>${count} / ${stats.total}</strong><div class="stat-track"><i></i>${marker}</div><em>${status}</em><div class="stat-avatars">${avatars || '<p class="muted">None</p>'}</div></div>`;
  };
  $("answerStats").innerHTML =
    row("Correct", stats.correct, stats.correctScore, stats.correctScorePercent, stats.correctPlayers, "correct") +
    row("Wrong", stats.wrong, stats.wrongScore, stats.wrongScorePercent, stats.wrongPlayers, "wrong") +
    row("Unanswered", stats.unanswered, stats.unansweredScore, stats.unansweredScorePercent, stats.unansweredPlayers, "unanswered");
}
function renderLeaderboard(rows, pointsOnly=false){
  if(!rows.length){ $("leaderboardRows").innerHTML='<p class="muted">No scores yet.</p>'; return; }
  const maxScore = Math.max(...rows.map(r => r.score), 1);
  $("leaderboardRows").innerHTML = rows.map(r => {
    const scorePercent = Math.round(r.score / maxScore * 100);
    return `<div class="rank-row" style="--score:${scorePercent}%"><span class="rank">#${r.rank}</span><span class="rank-name"><img class="rank-icon" src="${iconSrc(r.icon)}" alt="" />${escapeHtml(r.name)}</span><span class="rank-score">${r.score} pts</span><span class="rank-time">${(r.elapsed/1000).toFixed(2)} sec</span><div class="rank-progress" aria-label="${escapeHtml(r.name)} score ${r.score} points"><i></i></div></div>`;
  }).join("");
}
