const socket = io();
const $ = id => document.getElementById(id);
let role = null, roomCode = null, playerName = null, selectedChoice = null, timerInterval = null, secondsLeft = 30;
const views = ["homeView","hostView","playerView","quizView","resultView"];
function show(id){ views.forEach(v => $(v).classList.toggle("hidden",v!==id)); }
function toast(message){ $("toast").textContent=message; $("toast").classList.remove("hidden"); setTimeout(()=>$("toast").classList.add("hidden"),2800); }
function renderPlayers(players, capacity){ $("participantCount").textContent=`${players.length} / ${capacity}`; $("participantList").innerHTML=players.length?players.map(p=>`<div class="person"><span class="avatar">${escapeHtml(p.icon || "⭐")}</span>${escapeHtml(p.name)}</div>`).join(""):'<p class="muted">Waiting for participants to join…</p>'; $("startBtn").disabled=!players.length; }
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function joinRoom(code,name,icon){socket.emit("join-room",{code,name,icon},res=>{if(!res.ok)return toast(res.message);role="player";roomCode=code.toUpperCase();playerName=name;$("playerRoom").textContent=`ROOM ${roomCode}`;$("welcomeName").textContent=`Welcome, ${name}!`;show("playerView");});}
$("createBtn").onclick=()=>{const capacity=Number($("capacity").value);if(!capacity||capacity<1||capacity>500)return toast("Choose a participant limit from 1 to 500.");socket.emit("create-room",{capacity},res=>{if(!res.ok)return toast(res.message);role="host";roomCode=res.code;$("hostCode").textContent=res.code;$("qrImage").src=res.qr;$("joinLink").href=res.joinUrl;$("joinLink").textContent=res.joinUrl;renderPlayers([],capacity);show("hostView");});};
$("joinBtn").onclick=()=>{const code=$("joinCode").value.trim(),name=$("playerName").value.trim(),icon=$("playerIcon").value;if(!code||!name)return toast("Enter the room code and your name.");joinRoom(code,name,icon);};
$("joinCode").addEventListener("input",e=>e.target.value=e.target.value.toUpperCase());
$("copyLink").onclick=async()=>{try{await navigator.clipboard.writeText($("joinLink").href);toast("Invite link copied.");}catch{toast("Copy is unavailable in this browser.");}};
$("startBtn").onclick=()=>socket.emit("host-start",{code:roomCode},res=>{if(!res.ok)toast(res.message);});
$("nextBtn").onclick=()=>socket.emit("host-next",{code:roomCode},res=>{if(!res.ok)toast(res.message);});
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>{location.href="/";});
const params=new URLSearchParams(location.search);if(params.get("join")){$("joinCode").value=params.get("join").toUpperCase();$("playerName").focus();}
socket.on("lobby-update",data=>{if(role==="host"&&data.code===roomCode)renderPlayers(data.participants,data.capacity);});
socket.on("question-start",data=>{
  selectedChoice=null;secondsLeft=30;$("quizRoom").textContent=`ROOM ${roomCode}`;$("questionNumber").textContent=`QUESTION ${data.question.number} OF ${data.question.total}`;$("questionText").textContent=data.question.text;$("answeredCount").textContent="0 answered";$("answerStatus").textContent="";$("submitBtn").disabled=true;
  $("options").innerHTML=data.question.options.map((o,i)=>`<button class="option" data-choice="${i}">${String.fromCharCode(65+i)}. ${escapeHtml(o)}</button>`).join("");
  document.querySelectorAll(".option").forEach(b=>b.onclick=()=>{if($("submitBtn").disabled&&selectedChoice!==null)return;selectedChoice=Number(b.dataset.choice);document.querySelectorAll(".option").forEach(x=>x.classList.toggle("selected",x===b));$("submitBtn").disabled=false;});
  $("submitBtn").onclick=()=>{if(selectedChoice===null)return;socket.emit("submit-answer",{choice:selectedChoice},res=>{if(!res.ok)return toast(res.message);$("submitBtn").disabled=true;document.querySelectorAll(".option").forEach(b=>b.disabled=true);$("answerStatus").textContent=res.message;});};
  if(role==="host"){show("hostView");toast(`Question ${data.question.number} has started for all participants.`);}else show("quizView");
  clearInterval(timerInterval);const start=Date.now();timerInterval=setInterval(()=>{secondsLeft=Math.max(0,30-Math.floor((Date.now()-start)/1000));$("timer").textContent=`${secondsLeft}s`;$("progressFill").style.width=`${secondsLeft/30*100}%`;if(secondsLeft<=0)clearInterval(timerInterval);},150);
});
socket.on("answer-count",data=>{$("answeredCount").textContent=`${data.answered} / ${data.total} answered`;});
socket.on("question-result",data=>{
  clearInterval(timerInterval);$("resultEyebrow").textContent=`QUESTION ${data.questionNumber} COMPLETE`;$("resultTitle").textContent=data.final?"Final question leaderboard":"Question leaderboard";$("correctAnswer").textContent=`Correct answer: ${String.fromCharCode(65+data.correctOption)}. ${data.correctText}`;$("leaderboardHeading").textContent=`Standings after Question ${data.questionNumber}`;renderLeaderboard(data.leaderboard);
  $("nextBtn").classList.toggle("hidden",role!=="host"||data.final);$("waitingHost").classList.toggle("hidden",role==="host"||data.final);$("homeAfter").classList.toggle("hidden",!data.final);show("resultView");
});
socket.on("final-result",data=>{ $("resultEyebrow").textContent="QUIZ FINISHED";$("resultTitle").textContent="Final leaderboard";$("correctAnswer").textContent="All four questions are complete. Congratulations to everyone who played!";$("leaderboardHeading").textContent="Overall rankings";renderLeaderboard(data.leaderboard);$("nextBtn").classList.add("hidden");$("waitingHost").classList.add("hidden");$("homeAfter").classList.remove("hidden");});
function renderLeaderboard(rows){$("leaderboardRows").innerHTML=rows.length?rows.map(r=>`<div class="rank-row"><span class="rank">#${r.rank}</span><span class="rank-name"><span class="rank-icon">${escapeHtml(r.icon || "⭐")}</span>${escapeHtml(r.name)}</span><span class="rank-score">${r.score} pts</span><span class="rank-time">${(r.elapsed/1000).toFixed(2)} sec</span></div>`).join(""):'<p class="muted">No scores yet.</p>';}
