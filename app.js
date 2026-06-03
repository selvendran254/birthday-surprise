/* ========== CONFIG ========== */
const SURPRISE = {
  friendName: "Friend",
  fromName: "Your Best Friend",
  musicEnabled: true,
  wishes: [
    { emoji: "🎂", text: "Happy Birthday! You're not just a friend — you're the brother I chose." },
    { emoji: "😂", text: "From random laughs to serious talks — every memory with you is pure gold." },
    { emoji: "💪", text: "This year: more adventures, more inside jokes, and more legendary 'bro moments'!" },
    { emoji: "🌟", text: "Thanks for always having my back. Together we're an unbeatable team." },
    { emoji: "🎉", text: "May your day be as epic as your surprise reactions. Love you, bro!" },
  ],
  fortunes: [
    "A huge adventure is heading your way this year!",
    "Your laugh is someone's favorite sound — never stop!",
    "True friends like you are rarer than the perfect meal.",
    "2026 belongs to YOU — go claim it!",
  ],
  wheelPrizes: ["🎁 Mega Wish", "🍕 Pizza Night", "🎮 Game Day", "🏖️ Trip Soon", "🎂 Birthday King", "💯 100% Legend"],
  timeline: [
    { year: "Day 1", text: "We met — had no idea we'd become this close." },
    { year: "The Squad", text: "Inside jokes, late-night talks, and 'bro just trust me' energy." },
    { year: "Ride or Die", text: "Through ups and downs — you never left. Real best friend." },
    { year: "Today", text: "Your birthday. I coded this entire surprise for YOU." },
    { year: "Forever", text: "More memories loading… best friends forever." },
  ],
  quiz: [
    { q: "Who built this entire birthday surprise?", opts: ["The birthday person", "Your best friend", "A robot", "Instagram"], ans: 1 },
    { q: "Best friend power combo?", opts: ["You + Me", "Two strangers", "Broken WiFi", "Monday mood"], ans: 0 },
    { q: "How should you react to this surprise?", opts: ["Sleep", "Ignore it", "Go FULL happy & animated!", "Throw phone"], ans: 2 },
  ],
  finalLetter: `Dear Friend,

Happy Birthday, bro!

I built this whole cinematic experience because you deserve something as legendary as YOU. Every balloon, scratch card, and spin — that's me saying thank you for being my best friend.

You always show up. You always make life brighter. I hope today hits you with the same joy you give everyone around you.

Stay wild. Stay kind. Stay amazing.

Your best friend forever,`,
};

const SCREENS = [
  "cinematic", "countdown", "gift", "envelope", "balloons", "scratch",
  "flip", "slot", "wheel", "wishes", "fortune", "quiz", "timeline", "finale",
];

const SLOT_SYMBOLS = ["🎂", "🎉", "⭐", "🎁", "💎", "🔥"];
const ITEM_H = 92;

let screenIndex = 0;
let balloonsPopped = 0;
let fortuneIndex = 0;
let wishIndex = 0;
let quizIndex = 0;
let quizScore = 0;
let audioCtx = null;
let musicOn = false;
let musicTimer = null;
let finaleTimers = [];
let wheelSpinning = false;
let typeInterval = null;

const $ = (id) => document.getElementById(id);
const auroraCanvas = $("aurora-canvas");
const particleCanvas = $("particle-canvas");
const fxCanvas = $("fx-canvas");
const aCtx = auroraCanvas?.getContext("2d");
const pCtx = particleCanvas.getContext("2d");
const fCtx = fxCanvas.getContext("2d");

const floaters = [];
const trail = [];
const confetti = [];
const fireworks = [];
let auroraT = 0;

/* ========== Audio ========== */
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function playTone(freq, dur, type = "sine", vol = 0.07) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start();
  o.stop(audioCtx.currentTime + dur);
}

function sfxPop() { playTone(420, 0.08, "square", 0.05); setTimeout(() => playTone(640, 0.06, "square", 0.04), 40); }
function sfxWhoosh() { playTone(180, 0.3, "sawtooth", 0.035); }
function sfxDing() { playTone(880, 0.18, "sine", 0.06); setTimeout(() => playTone(1320, 0.12, "sine", 0.04), 80); }
function sfxWin() {
  [523, 659, 784, 988, 1175].forEach((f, i) => setTimeout(() => playTone(f, 0.22, "sine", 0.055), i * 100));
}
function vibrate(ms = 12) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

function startBgMusic() {
  const el = $("bgMusic");
  if (el) {
    el.volume = 0.32;
    el.play().then(() => { musicOn = true; $("musicBtn").textContent = "🔊"; }).catch(startChiptune);
  } else startChiptune();
}

function startChiptune() {
  if (!audioCtx) return;
  const melody = [262, 294, 330, 349, 392, 440, 392, 349, 330, 294, 262, 294, 330, 392, 523];
  let i = 0;
  function note() {
    if (!musicOn) return;
    playTone(melody[i % melody.length], 0.28, "triangle", 0.035);
    i++;
    musicTimer = setTimeout(note, 380);
  }
  musicOn = true;
  $("musicBtn").textContent = "🔊";
  note();
}

function stopMusic() {
  musicOn = false;
  $("bgMusic")?.pause();
  if (musicTimer) clearTimeout(musicTimer);
  musicTimer = null;
  $("musicBtn").textContent = "🔇";
}

/* ========== Canvas FX ========== */
function resizeCanvases() {
  const w = Math.min(480, window.innerWidth);
  const h = window.innerHeight;
  [auroraCanvas, particleCanvas, fxCanvas].forEach((c) => {
    if (c) { c.width = w; c.height = h; }
  });
}

function drawAurora() {
  if (!aCtx) return;
  auroraT += 0.008;
  const w = auroraCanvas.width;
  const h = auroraCanvas.height;
  aCtx.clearRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    const g = aCtx.createLinearGradient(0, 0, w, h);
    const phase = auroraT + i * 2;
    g.addColorStop(0, `rgba(${178 + Math.sin(phase) * 40}, 75, 243, 0.06)`);
    g.addColorStop(0.5, `rgba(0, 245, 255, ${0.04 + Math.sin(phase * 1.2) * 0.02})`);
    g.addColorStop(1, `rgba(255, 45, 135, 0.05)`);
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.moveTo(0, h * 0.3 + Math.sin(phase) * 40);
    for (let x = 0; x <= w; x += 40) {
      aCtx.lineTo(x, h * 0.35 + Math.sin(phase + x * 0.01) * 50 + i * 30);
    }
    aCtx.lineTo(w, h);
    aCtx.lineTo(0, h);
    aCtx.closePath();
    aCtx.fill();
  }
}

function spawnFloater() {
  const emojis = ["⭐", "💖", "✨", "🎈", "🎉", "💫", "🌟", "🎊"];
  return {
    x: Math.random() * particleCanvas.width,
    y: particleCanvas.height + 30,
    emoji: emojis[Math.floor(Math.random() * emojis.length)],
    speed: 0.5 + Math.random() * 1,
    size: 16 + Math.random() * 14,
    sway: Math.random() * Math.PI * 2,
  };
}

function burstConfetti(n = 90, origin) {
  const colors = ["#ff2d87", "#00f5ff", "#ffd700", "#b24bf3", "#6ee7b7", "#fff", "#ff6b9d"];
  const ox = origin?.x ?? fxCanvas.width / 2;
  const oy = origin?.y ?? fxCanvas.height / 2;
  for (let i = 0; i < n; i++) {
    confetti.push({
      x: ox + (Math.random() - 0.5) * 80,
      y: oy,
      vx: (Math.random() - 0.5) * 16,
      vy: Math.random() * -14 - 5,
      g: 0.22 + Math.random() * 0.1,
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 18,
      size: 5 + Math.random() * 9,
      color: colors[Math.floor(Math.random() * colors.length)],
      ribbon: Math.random() > 0.55,
    });
  }
}

function addFirework() {
  const x = 40 + Math.random() * (fxCanvas.width - 80);
  const y = 40 + Math.random() * (fxCanvas.height * 0.45);
  const colors = ["#ff2d87", "#00f5ff", "#ffd700", "#fff"];
  for (let i = 0; i < 36; i++) {
    const a = (Math.PI * 2 * i) / 36;
    const sp = 2 + Math.random() * 5;
    fireworks.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 70 + Math.random() * 40,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 2 + Math.random() * 2,
    });
  }
}

function animLoop() {
  drawAurora();
  pCtx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
  fCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

  while (floaters.length < 22) floaters.push(spawnFloater());
  floaters.forEach((f, i) => {
    f.y -= f.speed * 2.2;
    f.sway += 0.04;
    f.x += Math.sin(f.sway) * 0.6;
    pCtx.font = `${f.size}px serif`;
    pCtx.globalAlpha = 0.45;
    pCtx.fillText(f.emoji, f.x, f.y);
    if (f.y < -40) floaters[i] = spawnFloater();
  });
  pCtx.globalAlpha = 1;

  trail.forEach((t, i) => {
    t.life -= 1.2;
    const g = pCtx.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.size * 2);
    g.addColorStop(0, `rgba(0,245,255,${t.life / 35})`);
    g.addColorStop(1, "transparent");
    pCtx.fillStyle = g;
    pCtx.beginPath();
    pCtx.arc(t.x, t.y, t.size * 2, 0, Math.PI * 2);
    pCtx.fill();
    if (t.life <= 0) trail.splice(i, 1);
  });

  confetti.forEach((p, i) => {
    p.vy += p.g;
    p.x += p.vx;
    p.vy *= 0.99;
    p.y += p.vy;
    p.rot += p.vr;
    fCtx.save();
    fCtx.translate(p.x, p.y);
    fCtx.rotate((p.rot * Math.PI) / 180);
    fCtx.fillStyle = p.color;
    if (p.ribbon) {
      fCtx.fillRect(-p.size / 2, -p.size / 6, p.size * 1.4, p.size / 3);
    } else {
      fCtx.beginPath();
      fCtx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      fCtx.fill();
    }
    fCtx.restore();
    if (p.y > fxCanvas.height + 30) confetti.splice(i, 1);
  });

  fireworks.forEach((p, i) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.04;
    p.life--;
    fCtx.globalAlpha = Math.min(1, p.life / 80);
    fCtx.fillStyle = p.color;
    fCtx.beginPath();
    fCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    fCtx.fill();
    fCtx.globalAlpha = 1;
    if (p.life <= 0) fireworks.splice(i, 1);
  });

  requestAnimationFrame(animLoop);
}

function addTrail(x, y) {
  const r = particleCanvas.getBoundingClientRect();
  trail.push({ x: x - r.left, y: y - r.top, life: 35, size: 3 + Math.random() * 5 });
}

document.addEventListener("touchmove", (e) => {
  for (const t of e.touches) addTrail(t.clientX, t.clientY);
}, { passive: true });

document.addEventListener("mousemove", (e) => {
  if (Math.random() > 0.65) addTrail(e.clientX, e.clientY);
});

/* ========== UI helpers ========== */
function ripple(e) {
  const btn = e.currentTarget;
  const r = document.createElement("span");
  r.className = "ripple";
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  r.style.width = r.style.height = `${size}px`;
  r.style.left = `${e.clientX - rect.left - size / 2}px`;
  r.style.top = `${e.clientY - rect.top - size / 2}px`;
  btn.appendChild(r);
  setTimeout(() => r.remove(), 600);
}

document.querySelectorAll(".btn").forEach((b) => b.addEventListener("click", ripple));

function updateProgress() {
  const pct = ((screenIndex + 1) / SCREENS.length) * 100;
  $("step-fill").style.width = `${pct}%`;
  $("step-label").textContent = `${screenIndex + 1} / ${SCREENS.length}`;
}

function showScreen(id, opts = {}) {
  const prev = document.querySelector(".screen.active");
  if (prev && prev.dataset.screen !== id) {
    prev.classList.add("exit");
    prev.classList.remove("active");
  }

  setTimeout(() => {
    document.querySelectorAll(".screen").forEach((el) => {
      el.classList.remove("active", "exit", "shake", "flash");
      if (el.dataset.screen === id) el.classList.add("active");
    });
    screenIndex = SCREENS.indexOf(id);
    updateProgress();
  document.querySelectorAll(".name-target").forEach((el) => {
    el.textContent = SURPRISE.friendName;
  });
  document.querySelectorAll(".from-target").forEach((el) => {
    el.textContent = SURPRISE.fromName;
  });

    if (id === "scratch") setTimeout(initScratch, 150);
    if (opts.shake) {
      const s = document.querySelector(`[data-screen="${id}"]`);
      s?.classList.add("shake", "flash");
    }
    if (opts.confetti) burstConfetti(opts.confetti === true ? 80 : opts.confetti);
    if (opts.fireworks) {
      for (let i = 0; i < 6; i++) setTimeout(addFirework, i * 350);
    }
  }, prev && prev.dataset.screen !== id ? 280 : 0);
}

function nextScreen(id, opts = {}) {
  sfxWhoosh();
  vibrate(8);
  showScreen(id, opts);
}

function bindNames() {
  document.title = `🎂 Happy Birthday ${SURPRISE.friendName}!`;
  $("letter-body").innerHTML = SURPRISE.finalLetter.replace(/\n/g, "<br>") +
    `<br><br><span class="sig">— ${SURPRISE.fromName} 💙</span>`;
  $("scratch-prize-text").textContent = `🎉 ${SURPRISE.friendName}, you are LEGENDARY!`;
  $("card-back-text").textContent = `Happy Birthday ${SURPRISE.friendName}! With love — ${SURPRISE.fromName}`;
  document.querySelectorAll(".name-target").forEach((el) => {
    el.textContent = SURPRISE.friendName;
  });
  document.querySelectorAll(".from-target").forEach((el) => {
    el.textContent = SURPRISE.fromName;
  });
}

function buildSlotReels() {
  ["reel1", "reel2", "reel3"].forEach((id) => {
    const reel = $(id);
    let html = "";
    for (let r = 0; r < 8; r++) {
      SLOT_SYMBOLS.forEach((s) => {
        html += `<div class="slot-item">${s}</div>`;
      });
    }
    reel.innerHTML = html;
  });
}

/* ========== Loader ========== */
setTimeout(() => {
  $("loader").classList.add("hide");
  showScreen("cinematic");
  burstConfetti(40);
}, 2200);

/* ========== Cinematic ========== */
$("btn-enter").addEventListener("click", (e) => {
  ripple(e);
  initAudio();
  sfxDing();
  vibrate(20);
  if (SURPRISE.musicEnabled) startBgMusic();
  nextScreen("countdown");
  runCountdown();
});

function runCountdown() {
  const el = $("count-display");
  const ring = $("count-ring-progress");
  const nums = ["3", "2", "1", "🎂"];
  const offsets = [330, 220, 110, 0];
  let i = 0;

  function tick() {
    el.textContent = nums[i];
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "countPop 0.75s cubic-bezier(0.34, 1.56, 0.64, 1)";
    if (ring) ring.style.strokeDashoffset = offsets[i];
    sfxDing();
    burstConfetti(35);
    vibrate(15);
    i++;
    if (i < nums.length) setTimeout(tick, 950);
    else setTimeout(() => nextScreen("gift", { shake: true, confetti: 100 }), 700);
  }
  tick();
}

/* Gift */
$("btn-shake-gift").addEventListener("click", (e) => {
  ripple(e);
  const box = $("gift-box");
  box.classList.add("shaking");
  sfxPop();
  vibrate(30);
  setTimeout(() => {
    box.classList.remove("shaking");
    box.classList.add("open");
    sfxWin();
    burstConfetti(70);
    setTimeout(() => nextScreen("envelope", { confetti: 50 }), 1400);
  }, 1800);
});

/* Envelope */
$("envelope-wrap").addEventListener("click", () => {
  if ($("envelope-wrap").classList.contains("open")) return;
  $("envelope-wrap").classList.add("open");
  sfxWhoosh();
  vibrate(12);
  setTimeout(() => nextScreen("balloons", { confetti: 60 }), 1500);
});
$("btn-skip-envelope").addEventListener("click", () => nextScreen("balloons"));

/* Balloons */
document.querySelectorAll(".balloon").forEach((b) => {
  b.addEventListener("click", (e) => {
    if (b.classList.contains("popped")) return;
    b.classList.add("popped");
    balloonsPopped++;
    sfxPop();
    vibrate(10);
    const rect = b.getBoundingClientRect();
    burstConfetti(30, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

    const burst = document.createElement("span");
    burst.className = "pop-burst";
    burst.textContent = "💥";
    burst.style.position = "fixed";
    burst.style.left = `${rect.left + rect.width / 2 - 12}px`;
    burst.style.top = `${rect.top}px`;
    burst.style.zIndex = "999";
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 600);

    $("balloon-status").textContent = `${balloonsPopped} / 3 popped`;
    if (balloonsPopped >= 3) {
      setTimeout(() => nextScreen("scratch", { shake: true, confetti: 80 }), 900);
    }
  });
});

/* Scratch */
function initScratch() {
  const canvas = $("scratch-canvas");
  const wrap = canvas.parentElement;
  if (!wrap.offsetWidth) return;
  canvas.width = wrap.offsetWidth;
  canvas.height = wrap.offsetHeight;
  delete canvas.dataset.done;
  const ctx = canvas.getContext("2d");
  const grd = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grd.addColorStop(0, "#c9a227");
  grd.addColorStop(0.5, "#ffe566");
  grd.addColorStop(1, "#b8860b");
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
  }
  ctx.fillStyle = "#3d2a00";
  ctx.font = "bold 17px Outfit, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✨ SCRATCH HERE ✨", canvas.width / 2, canvas.height / 2);
  ctx.globalCompositeOperation = "destination-out";

  let scratched = 0;
  const total = canvas.width * canvas.height;

  function scratch(x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    scratched += 1800;
    if (scratched > total * 0.42 && !canvas.dataset.done) {
      canvas.dataset.done = "1";
      sfxWin();
      burstConfetti(60);
      setTimeout(() => nextScreen("flip", { confetti: 40 }), 1100);
    }
  }

  function pos(ev) {
    const r = canvas.getBoundingClientRect();
    const t = ev.touches ? ev.touches[0] : ev;
    return [t.clientX - r.left, t.clientY - r.top];
  }

  canvas.onmousedown = (ev) => { canvas._d = true; scratch(...pos(ev)); };
  canvas.onmousemove = (ev) => { if (canvas._d) scratch(...pos(ev)); };
  canvas.onmouseup = () => { canvas._d = false; };
  canvas.ontouchstart = (ev) => { ev.preventDefault(); scratch(...pos(ev)); };
  canvas.ontouchmove = (ev) => { ev.preventDefault(); scratch(...pos(ev)); };
}

/* 3D Flip */
$("card-3d").addEventListener("click", () => {
  const c = $("card-3d");
  if (c.classList.contains("flipped")) return;
  c.classList.add("flipped");
  sfxDing();
  burstConfetti(45);
  vibrate(15);
  setTimeout(() => nextScreen("slot"), 1600);
});

/* Slot */
$("btn-spin-slot").addEventListener("click", (e) => {
  ripple(e);
  const btn = $("btn-spin-slot");
  btn.disabled = true;
  document.querySelectorAll(".slot-reel").forEach((r) => r.classList.add("spinning"));
  sfxWhoosh();

  const cakeIdx = 0;
  const reels = [ $("reel1"), $("reel2"), $("reel3") ];
  reels.forEach((reel, i) => {
    const offset = cakeIdx * ITEM_H + SLOT_SYMBOLS.length * ITEM_H * 5;
    setTimeout(() => {
      reel.style.transform = `translateY(-${offset}px)`;
    }, i * 120);
  });

  setTimeout(() => {
    document.querySelectorAll(".slot-reel").forEach((r) => r.classList.remove("spinning"));
    const res = $("slot-result");
    res.textContent = `🎰 JACKPOT!!! Happy Birthday ${SURPRISE.friendName}!`;
    res.classList.remove("hidden");
    sfxWin();
    burstConfetti(90);
    vibrate(25);
    setTimeout(() => nextScreen("wheel", { confetti: 50 }), 1800);
  }, 2600);
});

/* Wheel */
$("btn-spin-wheel").addEventListener("click", (e) => {
  ripple(e);
  if (wheelSpinning) return;
  wheelSpinning = true;
  const wheel = $("wheel");
  const prizeIdx = Math.floor(Math.random() * SURPRISE.wheelPrizes.length);
  const slice = 360 / SURPRISE.wheelPrizes.length;
  const deg = 2160 + (360 - prizeIdx * slice - slice / 2);
  wheel.style.transform = `rotate(${deg}deg)`;
  sfxWhoosh();
  vibrate(20);

  setTimeout(() => {
    $("wheel-result").textContent = `🎊 You won: ${SURPRISE.wheelPrizes[prizeIdx]}!`;
    sfxWin();
    burstConfetti(70);
    wheelSpinning = false;
    setTimeout(() => {
      showWish(0);
      nextScreen("wishes");
    }, 2200);
  }, 4500);
});

/* Wishes */
function showWish(i) {
  if (typeInterval) clearInterval(typeInterval);
  wishIndex = i;
  const w = SURPRISE.wishes[wishIndex];
  $("wish-emoji").textContent = w.emoji;
  const el = $("wish-type");
  el.textContent = "";
  el.classList.add("typing");
  el.classList.remove("done");
  let j = 0;
  typeInterval = setInterval(() => {
    el.textContent += w.text[j];
    j++;
    if (j >= w.text.length) {
      clearInterval(typeInterval);
      el.classList.remove("typing");
    }
  }, 24);
  $("btn-next-wish").textContent =
    wishIndex >= SURPRISE.wishes.length - 1 ? "Fortune Cookies 🥠" : "Next Wish →";
}

$("btn-next-wish").addEventListener("click", (e) => {
  ripple(e);
  if (wishIndex >= SURPRISE.wishes.length - 1) nextScreen("fortune");
  else showWish(wishIndex + 1);
  sfxDing();
});

/* Fortune */
$("cookie").addEventListener("click", () => {
  if ($("cookie").classList.contains("cracked")) return;
  $("cookie").classList.add("cracked");
  sfxPop();
  vibrate(8);
  const t = SURPRISE.fortunes[fortuneIndex % SURPRISE.fortunes.length];
  $("fortune-text").textContent = t;
  fortuneIndex++;
  $("fortune-count").textContent = `${Math.min(fortuneIndex, 3)} / 3`;
  burstConfetti(25);

  if (fortuneIndex >= 3) {
    setTimeout(() => {
      $("cookie").classList.remove("cracked");
      $("fortune-text").textContent = "All cookies cracked! 🎉";
      $("btn-fortune-done").classList.remove("hidden");
    }, 700);
  } else {
    setTimeout(() => {
      $("cookie").classList.remove("cracked");
    }, 850);
  }
});

$("btn-fortune-done").addEventListener("click", (e) => {
  ripple(e);
  quizIndex = 0;
  quizScore = 0;
  $("quiz-result").textContent = "";
  $("btn-quiz-done").classList.add("hidden");
  loadQuiz();
  nextScreen("quiz");
});

/* Quiz */
function loadQuiz() {
  const q = SURPRISE.quiz[quizIndex];
  $("quiz-q").textContent = q.q;
  $("quiz-opts").innerHTML = q.opts.map((o, i) =>
    `<div class="quiz-opt" data-i="${i}">${o}</div>`
  ).join("");
  $("quiz-opts").querySelectorAll(".quiz-opt").forEach((opt) => {
    opt.onclick = () => pickAnswer(parseInt(opt.dataset.i, 10));
  });
  $("quiz-progress").textContent = `Question ${quizIndex + 1} / ${SURPRISE.quiz.length}`;
}

function pickAnswer(i) {
  const q = SURPRISE.quiz[quizIndex];
  $("quiz-opts").querySelectorAll(".quiz-opt").forEach((o, j) => {
    o.style.pointerEvents = "none";
    if (j === q.ans) o.classList.add("correct");
    if (j === i && i !== q.ans) o.classList.add("wrong");
  });
  if (i === q.ans) { quizScore++; sfxDing(); vibrate(10); } else sfxPop();
  setTimeout(() => {
    quizIndex++;
    if (quizIndex < SURPRISE.quiz.length) loadQuiz();
    else {
      $("quiz-result").textContent =
        `Score: ${quizScore}/${SURPRISE.quiz.length} — ${
          quizScore === 3 ? "🏆 Certified Best Friend Genius!" : "😄 Still a legend!"
        }`;
      $("btn-quiz-done").classList.remove("hidden");
      sfxWin();
    }
  }, 1100);
}

$("btn-quiz-done").addEventListener("click", (e) => {
  ripple(e);
  buildTimeline();
  nextScreen("timeline");
});

function buildTimeline() {
  $("timeline").innerHTML = SURPRISE.timeline.map((t) => `
    <div class="tl-item">
      <div class="tl-dot"></div>
      <div>
        <div class="tl-year">${t.year}</div>
        <div class="tl-text">${t.text}</div>
      </div>
    </div>
  `).join("");
}

$("btn-timeline-done").addEventListener("click", (e) => {
  ripple(e);
  nextScreen("finale", { shake: true, confetti: 120, fireworks: true });
  sfxWin();
  vibrate(40);
  finaleTimers.forEach(clearInterval);
  finaleTimers = [
    setInterval(() => burstConfetti(40), 2200),
    setInterval(addFirework, 2800),
  ];
});

/* Music */
$("musicBtn").addEventListener("click", () => {
  initAudio();
  if (musicOn) stopMusic();
  else startBgMusic();
});

/* Replay */
$("btn-replay").addEventListener("click", (e) => {
  ripple(e);
  finaleTimers.forEach(clearInterval);
  finaleTimers = [];
  balloonsPopped = 0;
  fortuneIndex = 0;
  wishIndex = 0;
  quizIndex = 0;
  quizScore = 0;
  $("gift-box").classList.remove("open", "shaking");
  $("envelope-wrap").classList.remove("open");
  $("card-3d").classList.remove("flipped");
  $("wheel").style.transform = "rotate(0deg)";
  $("btn-spin-slot").disabled = false;
  $("slot-result").classList.add("hidden");
  $("btn-fortune-done").classList.add("hidden");
  $("btn-quiz-done").classList.add("hidden");
  $("fortune-count").textContent = "0 / 3";
  $("balloon-status").textContent = "0 / 3 popped";
  document.querySelectorAll(".balloon").forEach((b) => b.classList.remove("popped"));
  confetti.length = 0;
  showScreen("cinematic");
  burstConfetti(50);
});

/* Init */
bindNames();
buildSlotReels();
resizeCanvases();
window.addEventListener("resize", resizeCanvases);
animLoop();

const bgEl = $("bg-floaters");
for (let i = 0; i < 16; i++) {
  const d = document.createElement("span");
  d.className = "floater";
  d.textContent = ["⭐", "💖", "✨", "🎈", "🎊", "💫"][i % 6];
  d.style.left = `${(i * 6.5) % 95}%`;
  d.style.animationDuration = `${10 + (i % 5)}s`;
  d.style.animationDelay = `${-i * 1.5}s`;
  bgEl.appendChild(d);
}

if (SURPRISE.musicEnabled) $("musicBtn").style.display = "block";
