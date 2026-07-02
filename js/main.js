(() => {
  "use strict";

  const world = document.getElementById("world");
  const ruler = document.getElementById("ruler");
  const hudTime = document.getElementById("hud-time");
  const hudPx = document.getElementById("hud-px");
  const hudLight = document.getElementById("hud-light");
  const hudWarp = document.getElementById("hud-warp");
  const voidCap = document.getElementById("void-caption");
  const voidText = document.getElementById("void-text");
  const travelBtn = document.getElementById("travel-btn");
  const travelPanel = document.getElementById("travel-panel");
  const toast = document.getElementById("toast");
  const hint = document.getElementById("hint");

  const MAX = WORLD_END;
  const OUTRO_NS = WORLD_END - 1200;
  let maxPos = MAX; // refined after measure(): outro bottom-aligned, no blank overscroll
  const PX_PER_METER = 3779.5;   // CSS reference pixel: 96 px/inch
  const LIGHT_M_PER_NS = 0.2998;

  let pos = 0;          // current depth in ns (= px)
  let vel = 0;          // inertia velocity, px/frame
  let warping = false;  // fast-travel animation in flight
  let shiftHeld = false;
  let dirty = true;

  // ---------- formatting ----------

  const fmtNum = (n, d) => n.toLocaleString("en-US", { maximumFractionDigits: d });

  function fmtTime(ns) {
    if (ns < 1000) return fmtNum(ns, ns < 10 ? 1 : 0) + " ns";
    if (ns < 1e6) return fmtNum(ns / 1000, ns < 1e4 ? 2 : 1) + " µs";
    if (ns < 1e9) return fmtNum(ns / 1e6, ns < 1e7 ? 2 : 1) + " ms";
    return fmtNum(ns / 1e9, 2) + " s";
  }

  function fmtDist(m) {
    if (m < 1) return fmtNum(m * 100, 1) + " cm";
    if (m < 1000) return fmtNum(m, 1) + " m";
    return fmtNum(m / 1000, 2) + " km";
  }

  // ---------- build the world ----------

  const nodes = [];

  function addNode(ns, el) {
    el.classList.add("anchored");
    world.appendChild(el);
    nodes.push({ ns, el, h: 0 });
  }

  // intro block, anchored at 0
  const intro = document.createElement("section");
  intro.id = "intro";
  intro.innerHTML = `
    <h1><em>one nanosecond</em></h1>
    <p class="rule">on this page, <strong>1 pixel = 1 nanosecond</strong>.</p>
    <p>every mark on the line is something a computer does.
       the fast things are all here on the first screen.
       the slow things are kilometers below you.</p>
    <p class="quiet">a nanosecond is one billionth of a second.
       light moves 30 cm in that time. so does this page.</p>
  `;
  addNode(0, intro);

  // milestone markers
  const shiftable = [];
  for (const m of MILESTONES) {
    const el = document.createElement("div");
    el.className = `marker side-${m.side}` + (m.shift ? " shifted" : "") + (m.compact ? " compact" : "");
    el.innerHTML = `
      <div class="tick"></div>
      <div class="leader" style="height:${m.shift || 0}px"></div>
      <div class="card" style="margin-top:${m.shift || 0}px">
        <div class="when">${fmtTime(m.ns)}</div>
        <div class="name">${m.label}</div>
        <div class="detail">${m.detail}</div>
        <div class="source">${m.source}</div>
      </div>`;
    addNode(m.ns, el);
    shiftable.push({ m, leader: el.querySelector(".leader"), card: el.querySelector(".card") });
  }

  // on narrow screens the intro and the first-screen cluster share one column;
  // push the cluster below the intro
  function layoutCluster() {
    const narrow = innerWidth <= 720;
    const extra = narrow ? (intro.offsetHeight || 560) + 32 : 0;
    for (const s of shiftable) {
      const shift = (s.m.shift || 0) + (s.m.compact ? extra : 0);
      s.leader.style.height = shift + "px";
      s.card.style.marginTop = shift + "px";
    }
  }

  // outro card
  const outro = document.createElement("section");
  outro.id = "outro";
  outro.innerHTML = `
    <h2><em>fast is a choice</em></h2>
    <p>a CPU cycle to a REST call is one pixel to fifty kilometers.</p>
    <p>latency is not one number. it is nine orders of magnitude,
       and most software lives at the bottom of this page
       waiting for something at the top.</p>
    <p class="quiet">numbers: Norvig's latency table, Brendan Gregg's
       <em>Systems Performance</em>, per-marker notes.</p>
    <p class="back"><a href="#" id="back-top">return to the nanosecond &uarr;</a></p>
    <footer>made by Saksham Arora &middot;
      <a href="https://github.com/saksham10arora-dotcom" rel="me">github</a></footer>
  `;
  addNode(OUTRO_NS, outro);
  const outroNode = nodes[nodes.length - 1];

  // ---------- fast travel ----------

  const DESTS = [
    { ns: 0, label: "the top" },
    ...MILESTONES.filter(m => m.ns >= 1000).map(m => ({ ns: m.ns, label: m.label })),
    { ns: "end", label: "the end" }
  ];

  for (const d of DESTS) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<span>${d.label}</span><span class="d-when">${d.ns === 0 ? "0 ns" : d.ns === "end" ? fmtTime(OUTRO_NS) : fmtTime(d.ns)}</span>`;
    b.addEventListener("click", () => warpTo(d.ns === "end" ? maxPos : d.ns));
    travelPanel.appendChild(b);
  }

  travelBtn.addEventListener("click", () => {
    travelPanel.hidden = !travelPanel.hidden;
  });

  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 5000);
  }

  function warpTo(target) {
    travelPanel.hidden = true;
    const from = pos;
    const skipped = Math.abs(target - from);
    if (skipped < 1) return;
    warping = true;
    vel = 0;
    const t0 = performance.now();
    const DUR = 1400;
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    (function step(now) {
      const t = Math.min(1, (now - t0) / DUR);
      pos = from + (target - from) * ease(t);
      dirty = true;
      if (t < 1) requestAnimationFrame(step);
      else {
        warping = false;
        showToast(target >= 199000000 && target <= 201000000
          ? "you skipped " + fmtTime(skipped) + " of scrolling. even this animation finished before the API did."
          : "warp complete. you skipped " + fmtTime(skipped) + " of waiting. software rarely gets a button like this.");
      }
    })(t0);
  }

  // ---------- input ----------

  window.addEventListener("wheel", e => {
    e.preventDefault();
    if (warping) return;
    const mult = shiftHeld ? 1000 : 1;
    pos = clamp(pos + e.deltaY * mult);
    vel = 0;
    dirty = true;
  }, { passive: false });

  window.addEventListener("keydown", e => {
    if (e.key === "Shift") { shiftHeld = true; hudWarp.hidden = false; }
    if (warping) return;
    const vh = innerHeight;
    const jump = { ArrowDown: 160, ArrowUp: -160, PageDown: vh, PageUp: -vh, " ": vh }[e.key];
    if (jump !== undefined) {
      e.preventDefault();
      pos = clamp(pos + jump * (shiftHeld ? 1000 : 1));
      dirty = true;
    }
    if (e.key === "Home") { pos = 0; dirty = true; }
    if (e.key === "End") { warpTo(maxPos); }
  });
  window.addEventListener("keyup", e => {
    if (e.key === "Shift") { shiftHeld = false; hudWarp.hidden = true; }
  });

  // touch / pointer drag with inertia
  let dragging = false, lastY = 0, lastT = 0;
  window.addEventListener("pointerdown", e => {
    if (e.target.closest("#travel, #hud, a, button")) return;
    dragging = true; lastY = e.clientY; lastT = performance.now(); vel = 0;
  });
  window.addEventListener("pointermove", e => {
    if (!dragging || warping) return;
    const dy = lastY - e.clientY;
    const now = performance.now();
    pos = clamp(pos + dy * 2);
    vel = dy * 2 / Math.max(1, now - lastT) * 16;
    lastY = e.clientY; lastT = now;
    dirty = true;
  });
  window.addEventListener("pointerup", () => { dragging = false; });

  document.addEventListener("click", e => {
    if (e.target.id === "back-top") { e.preventDefault(); warpTo(0); }
  });

  const clamp = v => Math.max(0, Math.min(maxPos, v));

  // ---------- render loop ----------

  function measure() {
    layoutCluster();
    for (const n of nodes) n.h = n.el.offsetHeight || 200;
    maxPos = outroNode.ns + outroNode.h - innerHeight + 40;
    pos = clamp(pos);
  }

  function render() {
    const vh = innerHeight;

    for (const n of nodes) {
      const y = n.ns - pos;
      if (y < -n.h - 600 || y > vh + 600) {
        n.el.style.visibility = "hidden";
      } else {
        n.el.style.visibility = "visible";
        n.el.style.transform = `translateY(${y}px)`;
      }
    }

    ruler.style.backgroundPositionY = `${-(pos % 1000)}px, ${-(pos % 100)}px`;

    hudTime.textContent = fmtTime(pos);
    hudPx.textContent = fmtNum(Math.round(pos), 0) + " px";
    hudLight.textContent = fmtDist(pos * LIGHT_M_PER_NS);

    // void caption: what's next, how far
    const edge = pos + vh;
    const next = MILESTONES.find(m => m.ns > edge);
    const gap = next ? next.ns - edge : (OUTRO_NS > edge ? OUTRO_NS - edge : 0);
    if (pos > 1500 && gap > 30000 && !warping) {
      const target = next ? next.label : "the end";
      voidText.textContent = `nothing out here. next: ${target}, ${fmtTime(gap)} below · about ${fmtNum(Math.round(gap / vh), 0)} screens`;
      voidCap.hidden = false;
    } else {
      voidCap.hidden = true;
    }

    travelBtn.hidden = pos < 12000;
    if (pos < 12000) travelPanel.hidden = true;
    hint.classList.toggle("gone", pos > 400);
  }

  function loop() {
    if (!dragging && !warping && Math.abs(vel) > 0.3) {
      pos = clamp(pos + vel);
      vel *= 0.94;
      dirty = true;
    }
    if (dirty) { render(); dirty = false; }
    requestAnimationFrame(loop);
  }

  addEventListener("resize", () => { measure(); dirty = true; });

  // debug / verification hook
  window.__ons = { get pos() { return pos; }, setPos(v) { pos = clamp(v); dirty = true; }, warpTo };

  measure();
  document.fonts?.ready.then(() => { measure(); dirty = true; });
  render();
  requestAnimationFrame(loop);
})();
