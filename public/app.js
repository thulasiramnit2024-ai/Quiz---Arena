const socket = io();
const $ = id => document.getElementById(id);
function initBlackHole() {
  const canvas = $("blackHoleCanvas");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastFrame = 0;
  let warpUntil = 0;
  let paused = false;

  function resize() {
    const mobile = window.innerWidth < 700;
    dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  function radial(cx, cy, inner, outer, stops) {
    const gradient = context.createRadialGradient(cx, cy, inner, cx, cy, outer);
    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
    return gradient;
  }

  function draw(time) {
    const mobile = width < 700;
    const targetFps = mobile ? 20 : 24;
    if (document.body.classList.contains("blackhole-entering")) {
      if (!reduceMotion) requestAnimationFrame(draw);
      return;
    }
    if (paused) {
      requestAnimationFrame(draw);
      return;
    }
    if (!reduceMotion && time - lastFrame < 1000 / targetFps) {
      requestAnimationFrame(draw);
      return;
    }
    lastFrame = time;
    const warped = time < warpUntil;
    const t = reduceMotion ? 0 : time * (warped ? 0.00065 : 0.00012);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);

    const cx = mobile ? width * 0.5 : width * 0.5;
    const cy = mobile ? height * 0.43 : height * 0.46;
    const size = Math.min(width, height);
    const r = Math.max(mobile ? 78 : 108, Math.min(mobile ? 118 : 168, size * (mobile ? 0.16 : 0.19)));
    const tilt = mobile ? 0.33 : 0.29;

    context.save();
    context.globalCompositeOperation = "screen";

    const glow = radial(cx, cy, r * 0.45, r * 4.2, [
      [0, "rgba(255, 173, 91, 0)"],
      [0.28, "rgba(255, 132, 55, .06)"],
      [0.58, "rgba(184, 92, 255, .07)"],
      [1, "rgba(20, 16, 58, 0)"]
    ]);
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    context.translate(cx, cy);
    context.rotate(-0.10);
    context.scale(1, tilt);

    const diskGradient = context.createRadialGradient(0, 0, r * 0.78, 0, 0, r * 3.15);
    diskGradient.addColorStop(0, "rgba(255, 255, 236, .95)");
    diskGradient.addColorStop(0.08, "rgba(255, 178, 73, .96)");
    diskGradient.addColorStop(0.28, "rgba(245, 90, 45, .78)");
    diskGradient.addColorStop(0.48, "rgba(187, 73, 226, .48)");
    diskGradient.addColorStop(0.68, "rgba(90, 54, 190, .18)");
    diskGradient.addColorStop(1, "rgba(35, 20, 80, 0)");
    context.fillStyle = diskGradient;
    context.beginPath();
    context.arc(0, 0, r * 3.15, 0, Math.PI * 2);
    context.fill();

    for (let ring = 0; ring < (mobile ? 18 : 32); ring++) {
      const radius = r * (1.05 + ring * 0.036);
      const phase = ring * 0.73 + t * (8.0 - ring * 0.035);
      context.beginPath();
      context.arc(0, 0, radius, 0.08 + Math.sin(phase) * 0.018, Math.PI * 1.98);
      const left = 0.55 + 0.35 * Math.cos(phase);
      const alpha = 0.025 + 0.11 * (ring % 7 === 0 ? 1 : 0.55);
      context.strokeStyle = ring % 9 === 0
        ? `rgba(255, 246, 205, ${alpha + 0.07})`
        : `rgba(${ring % 2 ? "255, 145, 66" : "179, 103, 238"}, ${alpha * left})`;
      context.lineWidth = 1 + (ring % 5 === 0 ? 2.2 : 0.7);
      context.stroke();
    }

    context.restore();

    const lens = context.createLinearGradient(cx - r * 2.6, cy, cx + r * 2.6, cy);
    lens.addColorStop(0, "rgba(255, 154, 83, .08)");
    lens.addColorStop(0.42, "rgba(255, 246, 210, .85)");
    lens.addColorStop(0.50, "rgba(255, 255, 255, .98)");
    lens.addColorStop(0.58, "rgba(255, 193, 112, .92)");
    lens.addColorStop(1, "rgba(210, 95, 238, .08)");
    context.save();
    context.translate(cx, cy);
    context.scale(1, 0.94);
    context.strokeStyle = lens;
    context.lineWidth = Math.max(3, r * 0.055);
    context.beginPath();
    context.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    context.stroke();
    context.restore();

    context.save();
    context.globalCompositeOperation = "source-over";
    const core = radial(cx, cy, r * 0.05, r * 1.02, [
      [0, "#000000"],
      [0.67, "#000000"],
      [0.84, "#020207"],
      [0.91, "rgba(7, 5, 18, .98)"],
      [1, "rgba(0, 0, 0, 0)"]
    ]);
    context.fillStyle = core;
    context.beginPath();
    context.arc(cx, cy, r * 1.05, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.save();
    context.translate(cx, cy);
    context.rotate(-0.10);
    context.scale(1, tilt);
    context.beginPath();
    context.arc(0, r * 1.15, r * 3.1, Math.PI * 0.06, Math.PI * 0.94);
    context.strokeStyle = "rgba(255, 166, 82, .22)";
    context.lineWidth = r * 0.12;
    context.stroke();
    context.restore();

    context.save();
    context.globalCompositeOperation = "screen";
    for (let i = 0; i < (mobile ? 12 : 28); i++) {
      const seed = i * 12.9898;
      const angle = seed + t * (2.2 + (i % 5) * 0.16);
      const orbit = r * (1.25 + ((i * 37) % 190) / 100);
      const x = cx + Math.cos(angle) * orbit;
      const y = cy + Math.sin(angle) * orbit * tilt * 1.25;
      const approaching = Math.cos(angle);
      const sizeDot = (1.1 + (i % 4) * 0.48) * (approaching > 0 ? 1.2 : 0.75);
      context.globalAlpha = 0.16 + (1 - Math.abs(approaching)) * 0.22;
      context.fillStyle = i % 6 === 0 ? "#fff1c7" : i % 3 === 0 ? "#ff9a58" : "#ba82ff";
      context.beginPath();
      context.arc(x, y, sizeDot, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();

    if (!reduceMotion) requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    paused = document.hidden;
  });
  requestAnimationFrame(draw);
}

initBlackHole();
const isMobileDevice = () => window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".brand, .hero-title").forEach(zone => {
    zone.addEventListener("pointerenter", () => document.body.classList.add("logo-hovering"));
    zone.addEventListener("pointerleave", () => document.body.classList.remove("logo-hovering"));
  });
}
const ICON_FILES = { star:"star", rocket:"rocket", fox:"fox", panda:"panda", lion:"lion", dragon:"dragon", lightning:"lightning", game:"game", trophy:"trophy", diamond:"diamond" };
let role = null, roomCode = null, playerName = null, selectedChoice = null, timerInterval = null, secondsLeft = 30, levelIntroTimer = null;
const views = ["homeView","hostView","playerView","quizView","resultView"];
let pendingViewTransition = null;
let blackholeTransitionActive = false;
function startBlackHoleAbsorption() {
  blackholeTransitionActive = false;
}
function show(id){
  if (blackholeTransitionActive) {
    if (pendingViewTransition) clearTimeout(pendingViewTransition);
    pendingViewTransition = setTimeout(() => {
      pendingViewTransition = null;
      views.forEach(v => $(v).classList.toggle("hidden", v !== id));
    }, 420);
    return;
  }
  views.forEach(v => $(v).classList.toggle("hidden",v!==id));
}
function toast(message){ $("toast").textContent=message; $("toast").classList.remove("hidden"); setTimeout(()=>$("toast").classList.add("hidden"),2800); }
let wheelRotation = 0;
function sprinkleSnowfall(button){
  if(!button || isMobileDevice() || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  for(let i=0;i<8;i++){
    const flake=document.createElement("i");
    flake.className="button-snow-puff";
    flake.style.left=`${15+Math.random()*70}%`;
    flake.style.setProperty("--drift",`${-18+Math.random()*36}px`);
    flake.style.animationDelay=`${Math.random()*0.12}s`;
    button.appendChild(flake);
    setTimeout(()=>flake.remove(),900);
  }
}
document.querySelectorAll("button").forEach(button=>{
  button.addEventListener("pointerdown",()=>sprinkleSnowfall(button));
});
function openWheel(){
  $("wheelModal").classList.remove("hidden");
  $("wheelResult").textContent="";
}
function closeWheel(){
  $("wheelModal").classList.add("hidden");
}
$("wheelBtn").addEventListener("click",openWheel);
$("closeWheel").addEventListener("click",closeWheel);
$("wheelModal").addEventListener("pointerdown",event=>{if(event.target=== $("wheelModal"))closeWheel();});
$("spinBtn").addEventListener("click",()=>{
  const prizes=["Cheer break!","Lucky answer hint","+1 confidence boost","Quick emoji break","Power-up energy","Star boost"];
  const selected=Math.floor(Math.random()*prizes.length);
  wheelRotation += 1440 + selected*60 + Math.floor(Math.random()*40);
  $("spinWheel").style.transform=`rotate(${wheelRotation}deg)`;
  $("spinBtn").disabled=true;
  $("wheelResult").textContent="The wheel is spinning...";
  setTimeout(()=>{
    $("wheelResult").textContent=`You won: ${prizes[selected]}!`;
    $("spinBtn").disabled=false;
    sprinkleSnowfall($("spinBtn"));
  },2100);
});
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
function joinRoom(code,name,icon){
  code=normalizeRoomCode(code);
  if(code.length!==6)return toast("Enter a valid 6-character room code.");
  startBlackHoleAbsorption();
  socket.emit("join-room",{code,name,icon},res=>{
    if(!res.ok){
      blackholeTransitionActive=false;
      return toast(res.message);
    }
    role="player";
    document.body.classList.add("participant-mode");
    $("capacity").disabled=true;
    $("createBtn").disabled=true;
    $("createBtn").textContent="Host locked - participant joined";
    roomCode=code;
    playerName=name;
    $("playerRoom").textContent=`ROOM ${roomCode}`;
    $("welcomeName").textContent=`Welcome, ${name}!`;
    show("playerView");
  });
}
$("createBtn").onclick=()=>{if(role==="player"||document.body.classList.contains("participant-mode"))return toast("Participant mode cannot host a quiz.");const capacity=Number($("capacity").value);if(!capacity||capacity<1||capacity>500)return toast("Choose a participant limit from 1 to 500.");startBlackHoleAbsorption();socket.emit("create-room",{capacity},res=>{if(!res.ok){blackholeTransitionActive=false;return toast(res.message);}role="host";document.body.classList.add("host-mode");roomCode=res.code;$("hostCode").textContent=res.code;$("qrImage").src=res.qr;$("joinLink").href=res.joinUrl;$("joinLink").textContent=res.joinUrl;renderPlayers([],capacity);show("hostView");});};
$("joinBtn").onclick=()=>{const code=$("joinCode").value.trim(),name=$("playerName").value.trim(),icon=$("playerIcon").value;if(!code||!name)return toast("Enter the room code and your name.");joinRoom(code,name,icon);};
$("joinCode").addEventListener("input",e=>e.target.value=normalizeRoomCode(e.target.value));
$("copyLink").onclick=async()=>{try{await navigator.clipboard.writeText($("joinLink").href);toast("Invite link copied.");}catch{toast("Copy is unavailable in this browser.");}};
$("startBtn").onclick=()=>socket.emit("host-start",{code:roomCode},res=>{if(!res.ok)toast(res.message);});
$("nextBtn").onclick=()=>socket.emit("host-next",{code:roomCode},res=>{if(!res.ok)toast(res.message);});
$("hintBtn").onclick=()=>{
  const panel=$("hintPanel");
  panel.classList.toggle("hidden");
  $("hintBtn").textContent=panel.classList.contains("hidden")?"Hint & concept":"Hide hint";
};
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>{location.href="/";});
const params=new URLSearchParams(location.search);if(params.get("join")){$("joinCode").value=params.get("join").toUpperCase();$("joinCode").scrollIntoView({block:"center"});$("playerName").focus();}

if(location.pathname === "/demo"){
  const demoPlayers=[
    {name:"Aarav",icon:"lion",score:14,correct:14,attempted:15,unattempted:0,elapsed:312400,recentForm:["W","W","W","W","W"]},
    {name:"Meera",icon:"star",score:13,correct:13,attempted:14,unattempted:1,elapsed:318900,recentForm:["W","W","L","W","W"]},
    {name:"Vivaan",icon:"rocket",score:12,correct:12,attempted:15,unattempted:0,elapsed:328500,recentForm:["W","L","W","W","W"]},
    {name:"Ishaan",icon:"dragon",score:12,correct:12,attempted:13,unattempted:2,elapsed:337200,recentForm:["W","W","W","N","W"]},
    {name:"Ananya",icon:"panda",score:11,correct:11,attempted:14,unattempted:1,elapsed:341800,recentForm:["L","W","W","W","N"]},
    {name:"Riya",icon:"fox",score:10,correct:10,attempted:15,unattempted:0,elapsed:355100,recentForm:["W","L","W","L","W"]},
    {name:"Kabir",icon:"trophy",score:9,correct:9,attempted:12,unattempted:3,elapsed:366400,recentForm:["W","N","L","W","N"]},
    {name:"Saanvi",icon:"diamond",score:8,correct:8,attempted:14,unattempted:1,elapsed:372700,recentForm:["L","W","N","L","W"]},
    {name:"Arjun",icon:"game",score:7,correct:7,attempted:13,unattempted:2,elapsed:381300,recentForm:["L","L","W","N","W"]},
    {name:"Nisha",icon:"lightning",score:6,correct:6,attempted:15,unattempted:0,elapsed:398600,recentForm:["L","W","L","L","W"]}
  ].sort((a,b)=>b.score-a.score||a.elapsed-b.elapsed).map((r,i)=>({rank:i+1,...r}));
  role="host";
  roomCode="45DEMO";
  $("resultEyebrow").textContent="LEVEL 1 COMPLETE";
  $("resultTitle").textContent="Level 1 leaderboard";
  $("correctAnswer").textContent="Demonstration result with 10 participants";
  $("leaderboardHeading").textContent="Level 1 standings · 15 questions";
  $("answerStats").innerHTML="";
  document.querySelector(".leaderboard-panel").classList.remove("points-only");
  renderLevelLeaderboard(demoPlayers);
  $("nextBtn").classList.add("hidden");
  $("waitingHost").classList.add("hidden");
  $("homeAfter").classList.remove("hidden");
  show("resultView");
}

if(location.pathname === "/demo-book"){
  const demoQuestions=[
    {
      number:1,
      text:"Who developed the Java programming language?",
      options:["Dennis Ritchie","James Gosling","Bjarne Stroustrup","Guido van Rossum"],
      hint:"Think of the Java designer associated with the original Oak language.",
      concept:"Java history — Java was created by James Gosling and the Green Team at Sun Microsystems."
    },
    {
      number:2,
      text:"Which keyword is used to inherit a class in Java?",
      options:["implements","extends","inherits","super"],
      hint:"The keyword that connects a child class to a parent class has one 's'.",
      concept:"Inheritance — extends creates an IS-A relationship between a subclass and superclass."
    }
  ];
  let demoIndex=0;

  function renderDemoQuestion(){
    const q=demoQuestions[demoIndex];
    selectedChoice=null;
    role="player";
    roomCode="45DEMO";
    $("quizRoom").textContent="ROOM 45DEMO";
    $("questionNumber").textContent=`LEVEL 1 • QUESTION ${q.number} OF 15`;
    $("questionText").textContent=q.text;
    $("answeredCount").textContent="0 answered";
    $("answerStatus").textContent="";
    $("submitBtn").disabled=true;
    $("submitBtn").textContent="Submit answer";
    $("demoPrev").disabled=demoIndex===0;
    $("demoNext").disabled=demoIndex===demoQuestions.length-1;
    $("demoBookControls").classList.remove("hidden");
    $("hintText").textContent=q.hint;
    $("conceptText").textContent=q.concept;
    $("hintPanel").classList.add("hidden");
    $("hintBtn").textContent="Hint & concept";
    $("bookPageNumber").textContent=`Page ${q.number}`;
    $("turningPageNumber").textContent=q.number;
    $("quizBook").classList.remove("turning");
    void $("quizBook").offsetWidth;
    $("quizBook").classList.add("turning");
    setTimeout(()=>$("quizBook").classList.remove("turning"),520);
    $("options").innerHTML=q.options.map((o,i)=>`<button class="option" data-choice="${i}">${String.fromCharCode(65+i)}. ${escapeHtml(o)}</button>`).join("");
    document.querySelectorAll(".option").forEach(b=>{
      b.onclick=()=>{
        selectedChoice=Number(b.dataset.choice);
        document.querySelectorAll(".option").forEach(x=>x.classList.toggle("selected",x===b));
        $("submitBtn").disabled=false;
      };
    });
    $("submitBtn").onclick=()=>{
      if(selectedChoice===null)return;
      $("submitBtn").disabled=true;
      document.querySelectorAll(".option").forEach(b=>b.disabled=true);
      $("answerStatus").textContent="Answer submitted. Use Next question to turn the page.";
      $("answeredCount").textContent="1 answered";
    };
    clearInterval(timerInterval);
    let remaining=30;
    $("timer").textContent="30s";
    $("progressFill").style.width="100%";
    $("timer").classList.remove("timer-warning","timer-ended");
    timerInterval=setInterval(()=>{
      remaining=Math.max(0,remaining-1);
      $("timer").textContent=`${remaining}s`;
      $("timer").setAttribute("aria-label",`${remaining} seconds remaining`);
      $("progressFill").style.width=`${remaining/30*100}%`;
      $("timer").classList.toggle("timer-warning",remaining<=10&&remaining>0);
      $("timer").classList.toggle("timer-ended",remaining===0);
      if(remaining===0)clearInterval(timerInterval);
    },1000);
    show("quizView");
  }

  $("demoPrev").onclick=()=>{if(demoIndex>0){demoIndex-=1;renderDemoQuestion();}};
  $("demoNext").onclick=()=>{if(demoIndex<demoQuestions.length-1){demoIndex+=1;renderDemoQuestion();}};
  renderDemoQuestion();
}
socket.on("lobby-update",data=>{if(role==="host"&&data.code===roomCode)renderPlayers(data.participants,data.capacity);});
socket.on("question-start",data=>{
  const durationSeconds=Math.max(1,Math.round((data.durationMs || 30000)/1000));
  selectedChoice=null;secondsLeft=durationSeconds;$("quizRoom").textContent=`ROOM ${roomCode}`;$("questionNumber").textContent=`LEVEL ${data.question.level} • QUESTION ${data.question.number} OF ${data.question.total}`;$("questionText").textContent=data.question.text;$("answeredCount").textContent="0 answered";$("answerStatus").textContent="";$("submitBtn").disabled=true;
  $("bookPageNumber").textContent=`Page ${data.question.globalNumber || data.question.number}`;
  $("turningPageNumber").textContent=data.question.globalNumber || data.question.number;
  $("quizBook").classList.remove("turning");
  void $("quizBook").offsetWidth;
  $("quizBook").classList.add("turning");
  setTimeout(()=>$("quizBook").classList.remove("turning"),520);
  $("timer").textContent=`${secondsLeft}s`;
  $("timer").setAttribute("aria-label",`${secondsLeft} seconds remaining`);
  $("timer").style.setProperty("--timer-progress","360deg");
  $("timer").classList.remove("timer-warning","timer-ended");
  $("hintText").textContent=data.question.hint || "Look at the core Java concept used in the question.";
  $("conceptText").textContent=data.question.concept || "This question reinforces a Java programming concept.";
  $("hintPanel").classList.add("hidden");
  $("hintBtn").disabled=false;
  $("options").innerHTML=data.question.options.map((o,i)=>`<button class="option" data-choice="${i}">${String.fromCharCode(65+i)}. ${escapeHtml(o)}</button>`).join("");
  document.querySelectorAll(".option").forEach(b=>b.onclick=()=>{if($("submitBtn").disabled&&selectedChoice!==null)return;selectedChoice=Number(b.dataset.choice);document.querySelectorAll(".option").forEach(x=>x.classList.toggle("selected",x===b));$("submitBtn").disabled=false;});
  $("submitBtn").onclick=()=>{if(selectedChoice===null)return;socket.emit("submit-answer",{choice:selectedChoice},res=>{if(!res.ok)return toast(res.message);$("submitBtn").disabled=true;document.querySelectorAll(".option").forEach(b=>b.disabled=true);$("answerStatus").textContent=res.message;});};
  if(role==="host"){show("hostView");toast(`Question ${data.question.number} has started for all participants.`);}else show("quizView");
  if(role==="host")renderStickerCloud("hostStickerCloud",data.participants);
  if(data.question.number===1)showLevelIntro(data.question.level);
  clearInterval(timerInterval);
  const durationMs=data.durationMs || durationSeconds*1000;
  const start=data.startedAt||Date.now();
  const updateTimer=()=>{
    const elapsed=Math.max(0,Date.now()-start);
    const remainingMs=Math.max(0,durationMs-elapsed);
    secondsLeft=Math.ceil(remainingMs/1000);
    const progress=durationMs ? remainingMs/durationMs : 0;
    $("timer").textContent=`${secondsLeft}s`;
    $("timer").setAttribute("aria-label",`${secondsLeft} seconds remaining`);
    $("timer").style.setProperty("--timer-progress",`${progress*360}deg`);
    $("timer").classList.toggle("timer-warning",secondsLeft>0&&secondsLeft<=10);
    $("timer").classList.toggle("timer-ended",secondsLeft===0);
    $("progressFill").style.width=`${progress*100}%`;
    if(remainingMs<=0){
      clearInterval(timerInterval);
      timerInterval=null;
    }
  };
  updateTimer();
  timerInterval=setInterval(updateTimer,isMobileDevice()?500:250);
});
socket.on("answer-count",data=>{
  $("answeredCount").textContent=`${data.answered} / ${data.total} answered`;
  if(role==="host")renderStickerCloud("hostStickerCloud",data.players);
});
socket.on("question-result",data=>{
  clearInterval(timerInterval);
  timerInterval=null;
  $("resultEyebrow").textContent=`LEVEL ${data.level} COMPLETE`;
  $("resultTitle").textContent=data.final?"Final leaderboard":`Level ${data.level} leaderboard`;
  $("correctAnswer").textContent=`Answer: ${escapeHtml(data.correctText)}${data.concept?" · Concept: "+escapeHtml(data.concept):""}`;
  $("leaderboardHeading").textContent=`Level ${data.level} standings · 15 questions`;
  $("answerStats").innerHTML="";
  document.querySelector(".leaderboard-panel").classList.remove("points-only");
  renderLevelLeaderboard(data.leaderboard);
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

function renderLevelLeaderboard(rows){
  if(!rows.length){ $("leaderboardRows").innerHTML='<p class="muted">No scores yet.</p>'; return; }
  const tableHeader = `<div class="level-table-header" aria-hidden="true">
    <span>Rank</span><span>Participant</span><span>Correct</span><span>Attempted</span>
    <span>Unattempted</span><span>Points</span><span>Time</span><span>Last 5</span>
  </div>`;
  $("leaderboardRows").innerHTML = tableHeader + rows.map(r => {
    const attempted = r.attempted ?? r.correct;
    const unattempted = r.unattempted ?? Math.max(0, 15-attempted);
    const form = (r.recentForm || []).map(result => {
      const label = result === "W" ? "Correct" : result === "L" ? "Wrong" : "Unattempted";
      const className = result === "W" ? "won" : result === "L" ? "lost" : "not-played";
      return `<span class="form-chip ${className}" title="${label}">${result}</span>`;
    }).join("");
    const medalClass = r.rank === 1 ? " leader rank-gold" : r.rank === 2 ? " rank-silver" : r.rank === 3 ? " rank-bronze" : "";
    return `<div class="level-rank-row${medalClass}">
      <span class="rank">#${r.rank}</span>
      <span class="rank-name"><img class="rank-icon" src="${iconSrc(r.icon)}" alt="" />${escapeHtml(r.name)}</span>
      <span class="level-stat"><b>${r.correct}</b><small>Correct</small></span>
      <span class="level-stat"><b>${attempted}</b><small>Attempted</small></span>
      <span class="level-stat"><b>${unattempted}</b><small>Unattempted</small></span>
      <span class="level-stat points"><b>${r.score}</b><small>Points</small></span>
      <span class="level-time"><b>${((r.elapsed || 0)/1000).toFixed(2)}s</b><small>Completion time</small></span>
      <span class="recent-form"><small>Last 5</small><span>${form}</span></span>
    </div>`;
  }).join("");
}
