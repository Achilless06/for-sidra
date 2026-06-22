/* ===========================================================
   For Sidra · script.js
   Edit the three constants below to personalize.
   ----------------------------------------------------------- */

// ↓↓↓ EDIT THESE ↓↓↓
const HER_NAME    = "Sidra";
const ANNIVERSARY = new Date("2026-04-13T00:00:00");   // The day you met
const BIRTHDAY    = new Date("2026-06-23T00:00:00");   // Just for reference
const HEMISPHERE  = "N";   // "N" or "S" — the side Sidra lives on. A waxing
                           // moon is lit on the right up north, left down south;
                           // this flips the moon to match her real sky.

// ↓↓↓ EDIT THE LETTER ↓↓↓
const LOVE_LETTER = `Some birthdays land in the middle of a crowd. This one lands
in the middle of a sky — quiet, lit up, just for you.

We met {{daysTogether}} ago, give or take, and somehow the
distance between us has started to feel less like kilometers and
more like the small pause before a held breath. You make
that pause feel like home.

I wish I could be there with the cake in my hands and the
candles still warm. Since I can't, I made you a sky instead.
The stars above were arranged on purpose. So was the moon.
So was every word of this.

Happy birthday, my favorite person. Make the wish — the big
one, the one you almost don't dare say out loud. I'm rooting
for it from here, and I'll keep rooting for it until I'm
rooting for it from right next to you.

Yours,
across every time zone there is.`;
// ↑↑↑ END EDIT ZONE ↑↑↑

// Optional whimsical wishes that ride on shooting stars
const WISHES = [
  "make a wish…",
  "for Sidra",
  "happy birthday",
  "one more year of you",
  "the universe agrees",
];

/* ==========================================================
   Element references
   ========================================================== */
const $ = (sel) => document.querySelector(sel);
const intro       = $("#intro");
const enterBtn    = $("#enter-btn");
const scene       = $("#scene");
const cakeEl      = $("#cake");
const candlesWrap = $("#candles");
const candles     = Array.from(document.querySelectorAll(".candle"));
const promptEl    = $("#prompt");
const counterEl   = $("#counter");
const timeBatnaEl    = $("#time-batna");
const timeTbilisiEl  = $("#time-tbilisi");
const cityGapEl      = $("#city-gap");
const moonEl      = $("#moon");
const moonCaption = $("#moon-caption");
const moonClipEl  = $("#moonClipPath");
const soundBtn    = $("#sound-toggle");
const letterStage = $("#letter-stage");
const letterBody  = $("#letter-body");
const letterCaret = $("#letter-caret");
const replayBtn   = $("#replay-btn");
const shootingBox = $("#shooting-stars");
const sparklesBox = $("#sparkles");
const burstBox    = $("#starburst");
const canvas      = $("#starfield");
const ctx         = canvas.getContext("2d");
const cakeStage   = document.querySelector(".cake-stage");

const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
let prefersReducedMotion = reduceMQ.matches;   // kept live via the listener below

// Personalize headings (in case HER_NAME was changed)
document.querySelectorAll(".name").forEach(el => el.textContent = HER_NAME);
document.title = `For ${HER_NAME} · A Birthday Among the Stars`;

/* ==========================================================
   Live lunar phase
   ----------------------------------------------------------
   The moon on screen is the real moon in the sky — its phase is
   computed from the synodic month, so it stays accurate to
   whatever night this page is opened. The lit area is carved by
   an SVG clip path; the rest shows the dim, shadowed face.
   ========================================================== */
const SYNODIC = 29.530588853;                        // mean synodic month (days)
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);   // a known new moon (ms, UTC)

function getMoonPhase(date = new Date()) {
  const days = (date.getTime() - REF_NEW_MOON) / 86400000;
  let phase = (days % SYNODIC) / SYNODIC;                  // 0 = new, 0.5 = full
  if (phase < 0) phase += 1;
  const illum  = (1 - Math.cos(2 * Math.PI * phase)) / 2;  // lit fraction, 0..1
  const waxing = phase < 0.5;                              // growing toward full
  return { phase, illum, waxing };
}

function moonPhaseName(phase) {
  if (phase < 0.02 || phase >= 0.98) return "new moon";
  if (phase < 0.23) return "waxing crescent";
  if (phase < 0.27) return "first quarter";
  if (phase < 0.48) return "waxing gibbous";
  if (phase < 0.52) return "full moon";
  if (phase < 0.73) return "waning gibbous";
  if (phase < 0.77) return "last quarter";
  return "waning crescent";
}

/* SVG clip path (objectBoundingBox, 0..1) for the lit sliver/disc.
   Outer arc = the moon's limb on the lit side; inner arc = the
   terminator, an ellipse whose width shrinks to a line at the
   quarters and reopens the far side at the full moon. */
function moonClipPath(illum, lightOnRight) {
  const f = Math.max(0, Math.min(1, illum));
  const rx = (0.5 * Math.abs(1 - 2 * f)).toFixed(4);   // terminator half-width
  if (lightOnRight) {
    const sweep = f < 0.5 ? 1 : 0;
    return `M0.5,0 A0.5,0.5 0 0 1 0.5,1 A${rx},0.5 0 0 ${sweep} 0.5,0 Z`;
  }                                                    // light on the left
  const sweep = f > 0.5 ? 1 : 0;
  return `M0.5,0 A0.5,0.5 0 0 0 0.5,1 A${rx},0.5 0 0 ${sweep} 0.5,0 Z`;
}

function renderMoonPhase() {
  const { phase, illum, waxing } = getMoonPhase();
  // North: waxing lit on the right. South mirrors it.
  const south = HEMISPHERE.trim().toUpperCase().startsWith("S");
  const lightOnRight = waxing !== south;
  if (moonClipEl) moonClipEl.setAttribute("d", moonClipPath(illum, lightOnRight));
  if (moonCaption) moonCaption.textContent = `the moon tonight · ${moonPhaseName(phase)}`;
}
renderMoonPhase();

/* ==========================================================
   Letter — live "days together"
   ----------------------------------------------------------
   The letter says how long it's been since ANNIVERSARY, spelled
   out in words to keep the literary voice. Recomputed each time
   the letter types, so the number is true whenever she reads it.
   ========================================================== */
function numberToWords(n) {
  n = Math.floor(n);
  if (n <= 0) return "no";   // graceful — realistically never reached
  const ones = ["", "one", "two", "three", "four", "five", "six", "seven", "eight",
    "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen"];
  const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const under100 = (x) => x < 20 ? ones[x] : tens[Math.floor(x / 10)] + (x % 10 ? "-" + ones[x % 10] : "");
  if (n < 100) return under100(n);
  if (n < 1000) {
    const rest = n % 100;
    return ones[Math.floor(n / 100)] + " hundred" + (rest ? " and " + under100(rest) : "");
  }
  const rest = n % 1000;   // up to 9999 days ≈ 27 years — well past any real reread
  return ones[Math.floor(n / 1000)] + " thousand" +
    (rest ? (rest < 100 ? " and " + under100(rest) : " " + numberToWords(rest)) : "");
}

function daysTogetherPhrase() {
  const days = Math.floor((Date.now() - ANNIVERSARY.getTime()) / 86400000);
  return `${numberToWords(days)} ${days === 1 ? "day" : "days"}`;
}

function composeLetter() {
  return LOVE_LETTER.replace("{{daysTogether}}", daysTogetherPhrase());
}

/* ==========================================================
   Two-city clocks — her sky (Batna) and yours (Tbilisi)
   ----------------------------------------------------------
   The real local time in each city, from IANA timezone data, so
   it stays right wherever the page is opened. Tbilisi is UTC+4,
   Batna UTC+1 — neither uses daylight saving — so you run three
   hours ahead, reaching each new day (and her birthday) first.
   ========================================================== */
const TZ_HER  = "Africa/Algiers";   // Batna, Algeria
const TZ_YOU  = "Asia/Tbilisi";     // Tbilisi, Georgia

// Both skies as compact lines — her time first, his beneath; 12-hour, hour:minute.
const makeClock = (tz) => new Intl.DateTimeFormat("en-US", {
  timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true,
});
const herClock = makeClock(TZ_HER);
const youClock = makeClock(TZ_YOU);
let lastHerTime = "", lastYouTime = "";
function updateClocks(now) {
  const h = herClock.format(now);
  const y = youClock.format(now);
  if (timeBatnaEl   && h !== lastHerTime) { timeBatnaEl.textContent   = h; lastHerTime = h; }
  if (timeTbilisiEl && y !== lastYouTime) { timeTbilisiEl.textContent = y; lastYouTime = y; }
}

// Minutes a timezone is ahead of UTC at a given instant.
function zoneOffsetMinutes(tz, date) {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hour12: false,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(date).reduce((a, x) => (a[x.type] = x.value, a), {});
  let hour = parseInt(p.hour, 10); if (hour === 24) hour = 0;   // some engines say "24" at midnight
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, hour, +p.minute, +p.second);
  return Math.round((asUTC - date.getTime()) / 60000);
}

function initCityGap() {
  if (!cityGapEl) return;
  const now = new Date();
  const diffH = Math.round((zoneOffsetMinutes(TZ_YOU, now) - zoneOffsetMinutes(TZ_HER, now)) / 60);
  const abs = Math.abs(diffH);
  const hrs = `${numberToWords(abs)} hour${abs === 1 ? "" : "s"}`;
  if (diffH === 0)      cityGapEl.textContent = "no hours apart — somehow, the same sky";
  else if (diffH > 0)   cityGapEl.textContent = `${hrs} apart · you reach each tomorrow first`;
  else                  cityGapEl.textContent = `${hrs} apart · she reaches each tomorrow first`;
}
initCityGap();

/* ==========================================================
   Starfield
   ========================================================== */
let stars = [];
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width  = window.innerWidth  * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width  = window.innerWidth  + "px";
  canvas.style.height = window.innerHeight + "px";
  generateStars();
}

function generateStars() {
  const count = Math.round((window.innerWidth * window.innerHeight) / 5500);
  stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: (Math.random() * 1.3 + 0.2) * dpr,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.4,
      hue: Math.random() < 0.18 ? "warm" : (Math.random() < 0.35 ? "cool" : "white"),
    });
  }
}

function drawStars(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // soft galactic nebula glow
  const grd = ctx.createRadialGradient(
    canvas.width * 0.7, canvas.height * 0.15, 0,
    canvas.width * 0.7, canvas.height * 0.15, canvas.width * 0.6
  );
  grd.addColorStop(0, "rgba(120, 95, 200, 0.10)");
  grd.addColorStop(1, "rgba(120, 95, 200, 0)");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const s of stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * 0.001 * s.speed + s.phase);
    ctx.globalAlpha = tw;
    if (s.hue === "warm") ctx.fillStyle = "#fff3c8";
    else if (s.hue === "cool") ctx.fillStyle = "#cfe1ff";
    else ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();

    // occasional cross-shaped sparkle on bigger stars
    if (s.r > 1.5 * dpr) {
      ctx.globalAlpha = tw * 0.45;
      ctx.fillRect(s.x - s.r * 3, s.y - 0.4 * dpr, s.r * 6, 0.8 * dpr);
      ctx.fillRect(s.x - 0.4 * dpr, s.y - s.r * 3, 0.8 * dpr, s.r * 6);
    }
  }
  ctx.globalAlpha = 1;
}

function animate(t) {
  drawStars(t);
  if (!prefersReducedMotion) updateParallaxAndFlames();
  requestAnimationFrame(animate);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(animate);

/* ==========================================================
   Pointer / tilt parallax + live flame interaction
   ----------------------------------------------------------
   Layers drift at different depths as she moves the cursor or
   tilts her phone; the flames lean away from the cursor like a
   faint draft, and bend live to her breath (mic loop sets this).
   ========================================================== */
let pTargetX = 0, pTargetY = 0;   // pointer target, -1..1
let pCurX = 0, pCurY = 0;         // eased current position
let pointerLeanDeg = 0;           // cursor "draft" on the flames
let micBreath = 0;                // 0..1 live mic loudness (mic loop sets this)
let lastLean = "", lastSquish = ""; // last-written flame vars (skip redundant writes)

// Listeners attach once but no-op live when reduced motion is on (re-checked per event)
window.addEventListener("pointermove", (e) => {
  if (prefersReducedMotion) return;
  pTargetX = (e.clientX / window.innerWidth  - 0.5) * 2;
  pTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
  const r = cakeEl.getBoundingClientRect();
  if (r.width) {
    const cx = r.left + r.width / 2;
    const rel = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.4)));
    pointerLeanDeg = -rel * 6;   // flame leans away from the cursor
  }
}, { passive: true });

// Android gyroscope (iOS needs an explicit prompt we skip to avoid extra dialogs)
window.addEventListener("deviceorientation", (e) => {
  if (prefersReducedMotion || e.gamma == null) return;
  pTargetX = Math.max(-1, Math.min(1, e.gamma / 35));
  pTargetY = Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 35));
}, { passive: true });

// Honour a mid-session OS "reduce motion" toggle: stop driving motion and clear it.
reduceMQ.addEventListener("change", (e) => {
  prefersReducedMotion = e.matches;
  if (e.matches) {
    canvas.style.transform = "";
    if (moonEl) moonEl.style.transform = "";
    if (cakeStage) cakeStage.style.transform = "";
    candlesWrap.style.removeProperty("--lean");
    candlesWrap.style.removeProperty("--squish");
    lastLean = lastSquish = "";
  }
});

function updateParallaxAndFlames() {
  if (!scene.classList.contains("visible")) return;   // leave the intro starfield untouched

  pCurX += (pTargetX - pCurX) * 0.06;
  pCurY += (pTargetY - pCurY) * 0.06;

  canvas.style.transform = `scale(1.06) translate(${(pCurX * 6).toFixed(2)}px, ${(pCurY * 5).toFixed(2)}px)`;
  if (moonEl)    moonEl.style.transform    = `translate(${(pCurX * -16).toFixed(2)}px, ${(pCurY * -12).toFixed(2)}px)`;
  if (cakeStage) cakeStage.style.transform = `translate(${(pCurX * 20).toFixed(2)}px, ${(pCurY * 12).toFixed(2)}px)`;

  // Flames respond to cursor draft + live breath — only write when the value changes
  const lean   = (pointerLeanDeg + micBreath * 16).toFixed(2) + "deg";
  const squish = (1 - micBreath * 0.55).toFixed(3);
  if (lean   !== lastLean)   { candlesWrap.style.setProperty("--lean", lean);     lastLean = lean; }
  if (squish !== lastSquish) { candlesWrap.style.setProperty("--squish", squish); lastSquish = squish; }

  pointerLeanDeg *= 0.95;   // settle back to rest when the cursor stops
}

/* ==========================================================
   Shooting stars (galaxy palette)
   ========================================================== */
let shootingTimer = null;

const STAR_PALETTE = [
  { tip: "#e6c989", glow: "rgba(230, 201, 137, 0.7)" }, // gold
  { tip: "#ffb6d5", glow: "rgba(255, 182, 213, 0.7)" }, // rose
  { tip: "#aee2ff", glow: "rgba(174, 226, 255, 0.7)" }, // cyan
  { tip: "#c7b5ff", glow: "rgba(199, 181, 255, 0.7)" }, // lavender
  { tip: "#ffffff", glow: "rgba(255, 255, 255, 0.7)" }, // pure
];

function spawnShootingStar(opts = {}) {
  const el = document.createElement("div");
  el.className = "shooting-star";
  const startY = (opts.y ?? (5 + Math.random() * 40)) + "%";
  const startX = (opts.x ?? (-20 + Math.random() * 30)) + "%";
  const angle  = (opts.angle ?? (12 + Math.random() * 18)) + "deg";
  const dx     = (90 + Math.random() * 40) + "vw";
  const dy     = (15 + Math.random() * 30) + "vh";
  const dur    = (1 + Math.random() * 1.3) + "s";
  const color  = opts.color ?? STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)];

  el.style.setProperty("--y", startY);
  el.style.setProperty("--x", startX);
  el.style.setProperty("--angle", angle);
  el.style.setProperty("--dx", dx);
  el.style.setProperty("--dy", dy);
  el.style.setProperty("--dur", dur);
  el.style.setProperty("--tip", color.tip);
  el.style.setProperty("--glow", color.glow);

  if (opts.withWish !== false && Math.random() < 0.45) {
    const wish = document.createElement("span");
    wish.className = "wish";
    wish.textContent = WISHES[Math.floor(Math.random() * WISHES.length)];
    wish.style.setProperty("--dur", dur);
    wish.style.color = color.tip;
    el.appendChild(wish);
  }

  shootingBox.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

function startShootingStars() {
  if (shootingTimer) return;
  const loop = () => {
    spawnShootingStar();
    shootingTimer = setTimeout(loop, 5000 + Math.random() * 7000);
  };
  shootingTimer = setTimeout(loop, 2500);
}

function shootingStarShower() {
  for (let i = 0; i < 14; i++) {
    setTimeout(() => spawnShootingStar({ withWish: i === 5 || i === 11 }), i * 200);
  }
}

/* ==========================================================
   Fairy-dust sparkles drifting up from the cake
   ========================================================== */
const SPARK_PALETTE = ["#e6c989", "#ffb6d5", "#aee2ff", "#c7b5ff", "#fff6c2"];
let particlesTimer = null;

function spawnSparkle() {
  const cakeRect = cakeEl.getBoundingClientRect();
  if (!cakeRect.width) return;

  const el = document.createElement("div");
  el.className = "sparkle";

  // Start somewhere above the cake top
  const x = cakeRect.left + cakeRect.width * (0.1 + Math.random() * 0.8);
  const y = cakeRect.top + cakeRect.height * (Math.random() * 0.35);

  const size = 2 + Math.random() * 5;
  const dx = (Math.random() - 0.5) * 80;
  const dy = -(140 + Math.random() * 200);
  const dur = (3.2 + Math.random() * 2.6) + "s";
  const color = SPARK_PALETTE[Math.floor(Math.random() * SPARK_PALETTE.length)];

  el.style.left = x + "px";
  el.style.top  = y + "px";
  el.style.setProperty("--s",  size + "px");
  el.style.setProperty("--c",  color);
  el.style.setProperty("--dx", dx + "px");
  el.style.setProperty("--dy", dy + "px");
  el.style.setProperty("--dur", dur);

  sparklesBox.appendChild(el);
  setTimeout(() => el.remove(), 6500);
}

function startSparkleParticles() {
  if (particlesTimer) return;
  if (prefersReducedMotion) return;
  const loop = () => {
    spawnSparkle();
    particlesTimer = setTimeout(loop, 280 + Math.random() * 520);
  };
  particlesTimer = setTimeout(loop, 600);
}

/* ==========================================================
   Finale starburst — radial rays from the cake center
   ========================================================== */
function fireStarburst() {
  // Position the burst origin at the cake's visual center
  const r = cakeEl.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top  + r.height / 2;
  burstBox.style.top  = cy + "px";
  burstBox.style.left = cx + "px";

  const RAY_COUNT = 28;
  for (let i = 0; i < RAY_COUNT; i++) {
    const ray = document.createElement("div");
    ray.className = "ray";
    const rot = (360 / RAY_COUNT) * i + (Math.random() * 6 - 3);
    const color = STAR_PALETTE[i % STAR_PALETTE.length].tip;
    ray.style.setProperty("--rot", rot + "deg");
    ray.style.setProperty("--c", color);
    ray.style.animationDelay = (i * 0.012) + "s";
    burstBox.appendChild(ray);
  }
  setTimeout(() => { burstBox.innerHTML = ""; }, 2200);
}

/* ==========================================================
   Audio — happy birthday × galaxy music box
   ========================================================== */
let audioCtx = null;
let masterGain = null;
let reverbBus = null;       // shared convolver bus for music-box notes
let padNodes = [];
let soundEnabled = false;
let melodyTimer = null;
let sparkleTimer = null;

function ensureAudio() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioCtx = new Ctx();

  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0;

  // Output compressor — boosts perceived loudness, prevents clipping
  const comp = audioCtx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 8;
  comp.ratio.value = 4;
  comp.attack.value = 0.008;
  comp.release.value = 0.18;
  masterGain.connect(comp).connect(audioCtx.destination);

  // Synthetic-impulse reverb bus
  const convolver = audioCtx.createConvolver();
  convolver.buffer = makeImpulseResponse(2.6, 2.4);
  const wet = audioCtx.createGain();
  wet.gain.value = 0.55;
  convolver.connect(wet).connect(masterGain);
  reverbBus = { input: convolver, wet };
  return audioCtx;
}

function makeImpulseResponse(duration, decay) {
  const sr = audioCtx.sampleRate;
  const len = Math.floor(sr * duration);
  const buf = audioCtx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

/* ---------- Bright C-major shimmer pad ---------- */
function buildAmbientPad() {
  if (!audioCtx || padNodes.length) return;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1400;
  filter.Q.value = 0.6;
  filter.connect(masterGain);

  // Filter LFO — slow breathing
  const lfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = 380;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();

  // Cmaj9 voicing — C E G B D — bright and hopeful, low octave
  const freqs = [130.81, 196.00, 261.63, 329.63, 392.00, 493.88];
  freqs.forEach((f, i) => {
    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    o1.type = "sine";
    o2.type = "triangle";
    o1.frequency.value = f;
    o2.frequency.value = f * 1.004; // gentle detune
    const g = audioCtx.createGain();
    g.gain.value = 0.07 / (1 + i * 0.22);  // ~2× louder than before
    o1.connect(g);
    o2.connect(g);
    g.connect(filter);
    o1.start();
    o2.start();
    padNodes.push(o1, o2);
  });
  padNodes.push(filter, lfo, lfoGain);
}

/* ---------- Music-box note (sine + faint octave + reverb) ---------- */
function playMusicBoxNote(freq, when, dur = 0.7, vel = 0.38) {
  if (!audioCtx) return;
  const t = when ?? audioCtx.currentTime;

  // Fundamental
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = "sine";
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.004);     // sharp attack
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(dur, 1.6));

  // Octave shimmer (quieter, decays faster)
  const o2 = audioCtx.createOscillator();
  const g2 = audioCtx.createGain();
  o2.type = "sine";
  o2.frequency.value = freq * 2;
  g2.gain.setValueAtTime(0, t);
  g2.gain.linearRampToValueAtTime(vel * 0.35, t + 0.004);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(dur, 0.9));

  // Dry → master + reverb
  const dryFan = audioCtx.createGain();
  dryFan.gain.value = 0.55;
  g.connect(dryFan); g2.connect(dryFan);
  dryFan.connect(masterGain);

  // Wet → reverb bus
  const sendFan = audioCtx.createGain();
  sendFan.gain.value = 0.45;
  g.connect(sendFan); g2.connect(sendFan);
  if (reverbBus) sendFan.connect(reverbBus.input);

  o.connect(g);
  o2.connect(g2);
  o.start(t);  o.stop(t + 1.8);
  o2.start(t); o2.stop(t + 1.0);
}

/* ---------- "Happy Birthday" melody in C major (slow music-box) ---------- */
const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00,
               A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25,
               F5: 698.46, G5: 783.99 };
const HB_BPM = 96;                       // gentle, music-box pace
const BEAT   = 60 / HB_BPM;              // seconds per quarter
const NOTE_DUR = { ed: BEAT * 0.75, s: BEAT * 0.25, q: BEAT,
                   dq: BEAT * 1.5, h: BEAT * 2, hold: BEAT * 2.4 };

/* [frequency or null for rest, beat-duration] */
const HAPPY_BIRTHDAY = [
  [NOTE.G4, "ed"], [NOTE.G4, "s"], [NOTE.A4, "q"], [NOTE.G4, "q"], [NOTE.C5, "q"], [NOTE.B4, "h"],
  [NOTE.G4, "ed"], [NOTE.G4, "s"], [NOTE.A4, "q"], [NOTE.G4, "q"], [NOTE.D5, "q"], [NOTE.C5, "h"],
  [NOTE.G4, "ed"], [NOTE.G4, "s"], [NOTE.G5, "q"], [NOTE.E5, "q"], [NOTE.C5, "q"], [NOTE.B4, "q"], [NOTE.A4, "q"],
  [NOTE.F5, "ed"], [NOTE.F5, "s"], [NOTE.E5, "q"], [NOTE.C5, "q"], [NOTE.D5, "q"], [NOTE.C5, "hold"],
];

function playHappyBirthdayMelody(startTime) {
  let t = startTime;
  for (const [freq, dKey] of HAPPY_BIRTHDAY) {
    const d = NOTE_DUR[dKey];
    if (freq) playMusicBoxNote(freq, t, d * 1.05, 0.42);
    t += d;
  }
  return t;
}

function startMelodyLoop() {
  const playOnce = () => {
    if (!audioCtx) { melodyTimer = setTimeout(playOnce, 8000); return; }
    if (!soundEnabled) { melodyTimer = setTimeout(playOnce, 8000); return; }
    const start = audioCtx.currentTime + 0.4;
    const end = playHappyBirthdayMelody(start);
    const tailMs = (end - audioCtx.currentTime) * 1000;
    melodyTimer = setTimeout(playOnce, tailMs + 55000);   // ~55s of quiet between plays
  };
  if (melodyTimer) clearTimeout(melodyTimer);
  melodyTimer = setTimeout(playOnce, 6500);                // first play 6.5s after entering
}

/* ---------- Pentatonic sparkle chimes (galaxy twinkle) ---------- */
const SPARKLE_NOTES = [
  NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G4, NOTE.G5, NOTE.A4, 1046.50, 1174.66, 1318.51
];

function startSparkleChimes() {
  const spark = () => {
    if (audioCtx && soundEnabled && Math.random() < 0.7) {
      // Soft little ascending pair
      const f = SPARKLE_NOTES[Math.floor(Math.random() * SPARKLE_NOTES.length)];
      const t0 = audioCtx.currentTime + 0.05;
      playMusicBoxNote(f, t0, 0.45, 0.20);
      if (Math.random() < 0.4) playMusicBoxNote(f * 1.5, t0 + 0.15, 0.4, 0.14);
    }
    sparkleTimer = setTimeout(spark, 3200 + Math.random() * 5800);
  };
  if (sparkleTimer) clearTimeout(sparkleTimer);
  sparkleTimer = setTimeout(spark, 5500);
}

/* ---------- Celebratory finale arpeggio ---------- */
function playFinaleArpeggio() {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + 0.05;
  // C major arpeggio cascading up — bright and triumphant
  const arp = [
    [NOTE.C5, 0.00, 0.30],
    [NOTE.E5, 0.08, 0.30],
    [NOTE.G5, 0.16, 0.30],
    [NOTE.C5 * 2, 0.24, 0.30],   // C6
    [NOTE.E5 * 2, 0.32, 0.30],   // E6
    [NOTE.G5 * 2, 0.40, 0.50],   // G6
    [NOTE.C5,     0.55, 1.20, 0.18],
    [NOTE.E5,     0.55, 1.20, 0.15],
    [NOTE.G5,     0.55, 1.40, 0.14],
  ];
  arp.forEach(([f, off, dur, v]) => playMusicBoxNote(f, t0 + off, dur, v ?? 0.26));
}

function setSound(on) {
  soundEnabled = on;
  soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const target = on ? 0.95 : 0;
  // Anchor the ramp at the current value — required for linearRampToValueAtTime
  // to ramp predictably across browsers.
  masterGain.gain.cancelScheduledValues(t);
  masterGain.gain.setValueAtTime(masterGain.gain.value, t);
  masterGain.gain.linearRampToValueAtTime(target, t + 0.8);
}

soundBtn.addEventListener("click", async () => {
  // If the user toggles before everything is set up (or after the browser
  // suspended the context in a background tab), bring it back up here.
  ensureAudio();
  if (audioCtx && audioCtx.state === "suspended") {
    try { await audioCtx.resume(); } catch (_) {}
  }
  if (!padNodes.length) buildAmbientPad();
  setSound(!soundEnabled);
});

/* ==========================================================
   Counter — time together, ticking live to the second
   ----------------------------------------------------------
   Counts UP from the day you met and never freezes — days,
   hours, minutes and a live-ticking seconds digit.
   ========================================================== */
const COUNTER_UNITS = [
  { key: "days",    label: "days" },
  { key: "hours",   label: "hrs"  },
  { key: "minutes", label: "min"  },
  { key: "seconds", label: "sec"  },
];

// Build a days/hrs/min/sec ledger inside a container; returns its number cells.
function buildLedger(container) {
  container.textContent = "";
  container.classList.add("ledger");
  const cells = {};
  for (const u of COUNTER_UNITS) {
    const cell = document.createElement("span"); cell.className = "led-cell";
    const num  = document.createElement("span"); num.className  = "led-num";  num.textContent  = "0";
    const unit = document.createElement("span"); unit.className = "led-unit"; unit.textContent = u.label;
    cell.append(num, unit);
    container.appendChild(cell);
    cells[u.key] = num;
  }
  return cells;
}

function setNum(el, str) { if (el && el.textContent !== str) el.textContent = str; }
function pulseNum(el) {
  if (prefersReducedMotion || !el) return;
  el.classList.remove("tick");
  void el.offsetWidth;          // force reflow so the animation restarts
  el.classList.add("tick");
}

/* Two intervals of tenderness — the same love, but each anchored to the start
   of the anniversary day in its own time zone. Tbilisi's midnight arrives 3h
   before Batna's, so his count runs exactly 3 hours ahead of hers; right now
   his calendar reads a whole day further than hers. */
const cellsHis = buildLedger($("#counter-his"));
const cellsHer = buildLedger($("#counter-her"));

// Treat the anniversary's LOCAL Y/M/D/H/M/S as wall-clock time in `tz`.
function zoneWallInstant(tz, base) {
  const wallUTC = Date.UTC(base.getFullYear(), base.getMonth(), base.getDate(),
                           base.getHours(), base.getMinutes(), base.getSeconds());
  return wallUTC - zoneOffsetMinutes(tz, new Date(wallUTC)) * 60000;
}
const annivHisMs = zoneWallInstant(TZ_YOU, ANNIVERSARY);
const annivHerMs = zoneWallInstant(TZ_HER, ANNIVERSARY);

const ledgerState = { his: { lastSec: -1 }, her: { lastSec: -1 } };

function updateInterval(cells, state, anniversaryMs, now) {
  let diff = Math.max(0, now - anniversaryMs);   // counting up, forever
  const DAY = 86400000, HOUR = 3600000, MIN = 60000, SEC = 1000;
  const days  = Math.floor(diff / DAY);  diff -= days  * DAY;
  const hours = Math.floor(diff / HOUR); diff -= hours * HOUR;
  const mins  = Math.floor(diff / MIN);  diff -= mins  * MIN;
  const secs  = Math.floor(diff / SEC);
  setNum(cells.days,    String(days));
  setNum(cells.hours,   String(hours).padStart(2, "0"));
  setNum(cells.minutes, String(mins).padStart(2, "0"));
  if (secs !== state.lastSec) {
    setNum(cells.seconds, String(secs).padStart(2, "0"));
    pulseNum(cells.seconds);
    state.lastSec = secs;
  }
  return { days, hours, mins };
}

let lastMinuteShown = -1;
function tickCounter() {
  const now = new Date();
  updateClocks(now);                                  // her sky + his, compact lines
  const his = updateInterval(cellsHis, ledgerState.his, annivHisMs, now);
  const her = updateInterval(cellsHer, ledgerState.her, annivHerMs, now);

  if (his.mins !== lastMinuteShown) {                 // refresh a11y label once a minute
    counterEl.setAttribute("aria-label",
      `together ${his.days} days where he is, ${her.days} days where she is — counting live`);
    lastMinuteShown = his.mins;
  }
}

setInterval(tickCounter, 250);   // poll 4×/s; the DOM only changes when a value does
tickCounter();

/* ==========================================================
   Microphone breath detection
   ========================================================== */
let micStream = null;
let analyser = null;
let micActive = false;
const BREATH_THRESHOLD = 0.075;  // RMS amplitude threshold
const BREATH_SUSTAIN_MS = 220;   // must stay above threshold this long
const BLOW_COOLDOWN_MS  = 700;   // gap between candle extinguishes

let breathAboveSince = 0;
let lastBlowAt = 0;

async function tryEnableMic() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (err) {
    return false;
  }

  ensureAudio();
  const source = audioCtx.createMediaStreamSource(micStream);
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.3;
  source.connect(analyser);
  micActive = true;

  const buf = new Float32Array(analyser.fftSize);
  const loop = () => {
    if (!micActive) return;
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const rms = Math.sqrt(sum / buf.length);

    // Live flame feedback — flames bend to her breath before fully going out
    const inst = Math.min(1, rms / (BREATH_THRESHOLD * 1.6));
    micBreath = micBreath * 0.65 + inst * 0.35;

    const nowMs = performance.now();
    if (rms > BREATH_THRESHOLD) {
      if (breathAboveSince === 0) breathAboveSince = nowMs;
      if (nowMs - breathAboveSince > BREATH_SUSTAIN_MS &&
          nowMs - lastBlowAt > BLOW_COOLDOWN_MS) {
        blowOneCandle();
        lastBlowAt = nowMs;
        breathAboveSince = 0;
      }
    } else {
      breathAboveSince = 0;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return true;
}

function stopMic() {
  micActive = false;
  micBreath = 0;
  if (micStream) micStream.getTracks().forEach(t => t.stop());
  micStream = null;
  analyser = null;
}

/* ==========================================================
   Candle state machine
   ========================================================== */
let blownCount = 0;
let finaleStarted = false;

function blowOneCandle() {
  const next = candles.find(c => !c.classList.contains("out"));
  if (!next) return;
  next.classList.add("out");
  blownCount++;
  if (blownCount === candles.length && !finaleStarted) {
    finaleStarted = true;
    setTimeout(runFinale, 1200);
  }
}

function enableTapFallback(hint) {
  // Wide hit area: tap anywhere in/around the candles row, not just the 12px wick.
  const tapHandler = (e) => {
    e.preventDefault();
    blowOneCandle();
  };
  candlesWrap.addEventListener("click", tapHandler);
  candlesWrap.addEventListener("touchstart", tapHandler, { passive: false });

  // Keyboard a11y: focus the candles row, press space/enter to blow.
  candlesWrap.setAttribute("tabindex", "0");
  candlesWrap.setAttribute("role", "button");
  candlesWrap.setAttribute("aria-label", "Blow out the next candle");
  candlesWrap.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      blowOneCandle();
    }
  });

  if (hint) {
    promptEl.textContent = "tap a candle to blow it out…";
    promptEl.classList.add("visible", "pulse");
  }
}

/* ==========================================================
   Finale
   ========================================================== */
function runFinale() {
  promptEl.classList.remove("visible", "pulse");
  scene.classList.add("dim");
  fireStarburst();
  shootingStarShower();
  playFinaleArpeggio();
  setTimeout(() => {
    letterStage.classList.remove("hidden");
    requestAnimationFrame(() => letterStage.classList.add("visible"));
    typewrite(composeLetter(), letterBody, () => {
      letterCaret.classList.remove("active");
      replayBtn.classList.remove("hidden");
    });
    letterCaret.classList.add("active");
    stopMic();
  }, 900);
}

function typewrite(text, el, done) {
  el.textContent = "";
  let i = 0;
  const step = () => {
    if (i >= text.length) { done && done(); return; }
    const ch = text[i++];
    el.textContent += ch;
    let delay = 38;
    if (ch === "." || ch === "!" || ch === "?") delay = 520;
    else if (ch === ",")  delay = 240;
    else if (ch === "\n") delay = 360;
    else if (ch === " ")  delay = 24;
    setTimeout(step, delay);
  };
  step();
}

replayBtn.addEventListener("click", () => {
  // Soft replay: hide letter, relight candles, reset state
  letterStage.classList.remove("visible");
  setTimeout(() => {
    letterStage.classList.add("hidden");
    candles.forEach(c => c.classList.remove("out"));
    blownCount = 0;
    finaleStarted = false;
    scene.classList.remove("dim");
    promptEl.textContent = "close your eyes, make a wish… and blow.";
    promptEl.classList.add("visible", "pulse");
    if (!micActive) {
      // re-arm tap (already attached, just reset state)
    }
  }, 800);
});

/* ==========================================================
   Intro → Scene transition
   ========================================================== */
enterBtn.addEventListener("click", async () => {
  // Unlock audio on user gesture
  ensureAudio();
  if (audioCtx && audioCtx.state === "suspended") await audioCtx.resume();
  buildAmbientPad();
  setSound(true);

  intro.classList.add("fade-out");
  setTimeout(() => intro.remove(), 1500);

  // Reveal scene + chrome
  renderMoonPhase();                 // re-stamp in case the page sat open past midnight
  moonEl.classList.add("visible");
  if (moonCaption) moonCaption.classList.add("visible");
  counterEl.classList.remove("hidden");
  soundBtn.classList.remove("hidden");
  setTimeout(() => {
    counterEl.classList.add("visible");
    soundBtn.classList.add("visible");
  }, 50);

  scene.classList.remove("hidden");
  requestAnimationFrame(() => scene.classList.add("visible"));

  startShootingStars();
  // Wait for the cake to be measurable, then start fairy-dust + music-box loops
  setTimeout(() => {
    startSparkleParticles();
    startMelodyLoop();
    startSparkleChimes();
  }, 1400);

  // Show prompt
  promptEl.textContent = "close your eyes, make a wish… and blow.";
  setTimeout(() => promptEl.classList.add("visible", "pulse"), 1800);

  // Try mic; if it fails, fall back to tap
  setTimeout(async () => {
    const micOk = await tryEnableMic();
    if (!micOk) {
      enableTapFallback(true);
    } else {
      // Mic works — still allow tap as a quiet backup
      enableTapFallback(false);
    }
  }, 1200);
});
