/* =========================================================
   FBT BPAT — Skill games, one for each subscale
   Cool Head (Anger): go/no-go impulse control
   Benefit of the Doubt (Hostility): interpretation training
   Say It Better (Verbal): assertive communication
   Exit Plan (Physical): fast safe-choice decisions under pressure
   ========================================================= */
window.BPATGames = (() => {
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const store = {
    get(k, f) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  /* ---------------- Content ---------------- */
  const BENEFIT = [
    { s: "A friend hasn't replied to your message all day.", o: [["They're ignoring me on purpose.", 0], ["They're probably busy and will reply later.", 1], ["Maybe their phone is off or they missed it.", 1]], f: "Most delays are about the other person's day, not about you." },
    { s: "A colleague walks past you without saying hello.", o: [["They think they're better than me.", 0], ["They seem distracted. Maybe they're stressed.", 1], ["They might not have seen me.", 1]], f: "People often miss others when they're focused or worried." },
    { s: "Someone bumps into you in a crowded corridor.", o: [["They did it deliberately to provoke me.", 0], ["It's crowded, so it was probably an accident.", 1], ["They were rushing and didn't look.", 1]], f: "In crowds, accidents are far more likely than intent." },
    { s: "Two classmates laugh just as you walk into the room.", o: [["They're laughing at me.", 0], ["They were already sharing a joke.", 1], ["Something on a phone probably made them laugh.", 1]], f: "This is the classic hostile attribution trap. Laughter is usually about something else." },
    { s: "Your manager says, “Come to my office, we need to talk.”", o: [["I'm in trouble. They're out to get me.", 0], ["They may want an update or my opinion.", 1], ["I'll find out what it's about before I worry.", 1]], f: "Ambiguous messages invite fear. Waiting for facts saves a lot of stress." },
    { s: "A stranger is unusually friendly and offers to help you.", o: [["They must want something from me.", 0], ["Some people just like helping.", 1], ["I can accept politely and stay sensible.", 1]], f: "You can be careful and still accept kindness." },
    { s: "A friend gets the promotion you wanted.", o: [["Life is unfair. Others always get the breaks.", 0], ["They worked hard. I can learn from how they did it.", 1], ["My turn can come. What can I improve?", 1]], f: "Turning comparison into learning reduces resentment." },
    { s: "Your sibling borrows your charger without asking.", o: [["They don't respect me at all.", 0], ["They probably needed it urgently.", 1], ["I'll ask them to check with me next time.", 1]], f: "One small act rarely shows how someone feels about you overall." },
    { s: "A shop assistant is short with you.", o: [["They're rude because they don't like me.", 0], ["They may be tired near the end of a long shift.", 1], ["It's probably not about me.", 1]], f: "Someone else's bad mood isn't a judgement of you." },
    { s: "You weren't added to a group chat.", o: [["They're excluding me on purpose.", 0], ["Maybe it was made quickly and someone forgot.", 1], ["I can ask to be added.", 1]], f: "Asking directly clears up most misunderstandings." }
  ];

  const SAYIT = [
    { s: "A teammate keeps interrupting you in meetings.", o: [["“You never let anyone talk! Be quiet!”", "aggressive"], ["Say nothing and stay annoyed.", "passive"], ["“I'd like to finish my point, then I'll hear yours.”", "assertive"]] },
    { s: "A friend is 40 minutes late, again.", o: [["“You're so selfish. You always waste my time.”", "aggressive"], ["“It's fine, don't worry about it.” (It isn't fine.)", "passive"], ["“When you're late, I feel unimportant. Can we agree a time that works?”", "assertive"]] },
    { s: "Someone takes credit for your idea.", o: [["Call them a liar in front of everyone.", "aggressive"], ["Let it go and complain later to others.", "passive"], ["“I'm glad the idea is useful. It came from my proposal, and I'd like that noted.”", "assertive"]] },
    { s: "A family member criticises your choices at dinner.", o: [["Shout back and leave the table.", "aggressive"], ["Agree just to keep the peace.", "passive"], ["“I know you care. I've thought this through, and it's my decision.”", "assertive"]] },
    { s: "A classmate copies your homework without asking.", o: [["“You're a cheat. I'll report you!”", "aggressive"], ["Let them do it again next time.", "passive"], ["“I'm not comfortable with you copying my work. I can help you understand it instead.”", "assertive"]] },
    { s: "Your neighbour plays loud music late at night.", o: [["Bang on their door and threaten them.", "aggressive"], ["Lie awake and feel resentful.", "passive"], ["“I have work early. Could you turn it down after 11?”", "assertive"]] },
    { s: "A customer is rude to you at work.", o: [["Be rude back. They started it.", "aggressive"], ["Apologise for everything, even what isn't your fault.", "passive"], ["“I want to help you. Let's look at the problem together.”", "assertive"]] },
    { s: "A friend keeps borrowing money and doesn't pay it back.", o: [["“You're a user. Don't ever ask me again.”", "aggressive"], ["Keep lending and feel taken advantage of.", "passive"], ["“I can't lend more until the last amount is repaid.”", "assertive"]] }
  ];
  const STYLE = {
    assertive: { pts: 10, t: "Assertive", c: "#22a06b", f: "Clear, respectful and honest. You protect your needs without attacking anyone." },
    passive: { pts: 3, t: "Passive", c: "#f0a531", f: "This avoids conflict now, but resentment builds and often comes out later as anger." },
    aggressive: { pts: 0, t: "Aggressive", c: "#ef5a4c", f: "This may feel powerful, but it escalates conflict and damages the relationship." }
  };

  const EXIT = {
    provocations: ["Someone bumps you hard and laughs.", "A driver cuts you off and gestures at you.", "A colleague blames you in front of everyone.", "Someone insults your family.", "A stranger pushes past you in a queue.", "Your sibling breaks something of yours.", "Someone shouts in your face during an argument.", "A player fouls you hard in a match.", "Someone mocks you online, and in person the next day.", "A customer throws your receipt back at you.", "Someone keeps poking you after you said stop.", "A friend says something cruel in front of others."],
    safe: ["Walk away", "Say “I need 20 minutes”", "Breathe out slowly", "Lower your voice", "Step back and leave", "Call a friend", "Ask the referee or manager", "Count to ten"],
    unsafe: ["Shove them", "Throw something", "Shout insults", "Threaten them", "Punch the wall", "Get in their face", "Grab their arm", "Hit back"]
  };

  const GAMES = [
    { id: "coolhead", trait: "ANG", title: "Cool Head", skill: "Impulse control", color: "#e0457b", blurb: "Tap the calm bubbles and hold back from the red anger ones. This trains the pause between feeling and acting.", time: "40 sec" },
    { id: "benefit", trait: "HOS", title: "Benefit of the Doubt", skill: "Fair thinking", color: "#4b6cf2", blurb: "Read 10 everyday situations and choose a fair way to see each one. This trains you out of assuming the worst.", time: "3 min" },
    { id: "sayit", trait: "VA", title: "Say It Better", skill: "Assertive words", color: "#f0a531", blurb: "Pick the response that's honest without hurting anyone, and learn the difference between assertive, passive and aggressive.", time: "3 min" },
    { id: "exit", trait: "PA", title: "Exit Plan", skill: "Safe choices", color: "#ef5a4c", blurb: "Provocations come fast. Choose a safe action before the timer runs out, and keep your heat out of the red.", time: "2 min" }
  ];

  const BADGES = [
    { id: "first", t: "First step", d: "Play any game" },
    { id: "cool", t: "Ice cool", d: "Score 250+ in Cool Head" },
    { id: "fair", t: "Fair mind", d: "80%+ fair answers in Benefit of the Doubt" },
    { id: "assert", t: "Clear voice", d: "80%+ in Say It Better" },
    { id: "exit", t: "Safe exit", d: "Finish all 12 rounds of Exit Plan" },
    { id: "all", t: "All-rounder", d: "Play all four games" }
  ];

  /* ---------------- State ---------------- */
  const KEY = "bpat.games";
  const data = () => store.get(KEY, { best: {}, plays: {}, badges: {}, history: [] });
  function record(id, score, pctScore, extra) {
    const d = data();
    d.best[id] = Math.max(d.best[id] || 0, score);
    d.plays[id] = (d.plays[id] || 0) + 1;
    d.history.unshift({ id, score, pct: pctScore, date: new Date().toISOString(), ...extra });
    d.history = d.history.slice(0, 60);
    const earned = [];
    const give = (b) => { if (!d.badges[b]) { d.badges[b] = new Date().toISOString(); earned.push(b); } };
    give("first");
    if (id === "coolhead" && score >= 250) give("cool");
    if (id === "benefit" && pctScore >= 80) give("fair");
    if (id === "sayit" && pctScore >= 80) give("assert");
    if (id === "exit" && extra && extra.survived) give("exit");
    if (GAMES.every((g) => d.plays[g.id])) give("all");
    store.set(KEY, d);
    return earned.map((b) => BADGES.find((x) => x.id === b).t);
  }

  function recommend(result) {
    if (!result) return GAMES.map((g) => ({ ...g, rec: false, why: "" }));
    const val = (t) => (result.sums ? (result.sums[t] - TRAITS[t].items) / (TRAITS[t].items * 4) : { L: 0.2, M: 0.5, H: 0.85 }[result.levels[t]]);
    const lvl = { L: "Low", M: "Moderate", H: "High" };
    return GAMES.map((g) => ({ ...g, v: val(g.trait), why: `${TRAITS[g.trait].name}: ${lvl[result.levels[g.trait]]}` }))
      .sort((a, b) => b.v - a.v)
      .map((g, i) => ({ ...g, rec: i === 0 && result.levels[g.trait] !== "L" }));
  }

  /* ---------------- Hub ---------------- */
  let root = null, ctx = null, stopCurrent = null;
  function mount(el, context) { root = el; ctx = context; hub(); }

  function hub() {
    if (stopCurrent) { stopCurrent(); stopCurrent = null; }
    const d = data();
    const list = recommend(ctx.getResult());
    root.innerHTML = `
      <div class="g-hub">
        ${list.map((g) => `
          <article class="g-card tilt" style="--c:${g.color}">
            <div class="g-art" aria-hidden="true">${art(g.id)}</div>
            <div class="g-body">
              <div class="g-tags">${g.rec ? `<span class="g-rec">Recommended for you</span>` : ""}<span class="g-skill">${g.skill}</span><span class="g-time">${g.time}</span></div>
              <h3>${g.title}</h3>
              <p>${g.blurb}</p>
              ${g.why ? `<p class="g-why">Matches your result: ${esc(g.why)}</p>` : ""}
              <div class="g-foot"><span>Best: <b>${d.best[g.id] != null ? d.best[g.id] : "–"}</b> · Played ${d.plays[g.id] || 0}×</span><button class="btn btn-primary btn-3d" data-play="${g.id}" type="button">Play</button></div>
            </div>
          </article>`).join("")}
      </div>
      <div class="glass-panel badges">
        <h3>Badges</h3>
        <ul>${BADGES.map((b) => `<li class="${d.badges[b.id] ? "on" : ""}"><span class="medal">${d.badges[b.id] ? "★" : "☆"}</span><b>${b.t}</b><small>${b.d}</small></li>`).join("")}</ul>
      </div>`;
    root.querySelectorAll("[data-play]").forEach((b) => b.addEventListener("click", () => play(b.dataset.play)));
    ctx.tilt && ctx.tilt(root);
    ctx.stagger && ctx.stagger(root, ".g-card, .badges");
  }

  function art(id) {
    const a = {
      coolhead: `<i class="bub b1"></i><i class="bub b2"></i><i class="bub b3 red"></i><i class="bub b4"></i>`,
      benefit: `<i class="cardx c1"></i><i class="cardx c2"></i><i class="cardx c3"></i>`,
      sayit: `<i class="sp s1"></i><i class="sp s2"></i>`,
      exit: `<i class="door"></i><i class="heat"></i>`
    };
    return a[id];
  }

  function stage(game, inner) {
    root.innerHTML = `<div class="g-stage" style="--c:${game.color}">
      <div class="g-top"><button class="btn btn-glass" data-back type="button">← All games</button><h3>${game.title}</h3><span class="g-skill">${game.skill}</span></div>
      <div class="g-area">${inner}</div></div>`;
    root.querySelector("[data-back]").addEventListener("click", hub);
    root.scrollIntoView({ behavior: "smooth", block: "start" });
    return root.querySelector(".g-area");
  }

  function finishScreen(area, game, title, stats, tip, score, pctScore, extra) {
    const earned = record(game.id, score, pctScore, extra);
    area.innerHTML = `<div class="g-end">
      <div class="g-trophy">${pctScore >= 80 ? "★" : pctScore >= 50 ? "✓" : "↻"}</div>
      <h3>${title}</h3>
      <div class="g-stats">${stats.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join("")}</div>
      <p class="g-tip">${tip}</p>
      ${earned.length ? `<p class="g-badge-new">New badge: <b>${earned.join(", ")}</b></p>` : ""}
      <div class="g-end-actions"><button class="btn btn-primary btn-3d" data-again type="button">Play again</button><button class="btn btn-glass" data-hub type="button">All games</button></div>
    </div>`;
    area.querySelector("[data-again]").addEventListener("click", () => play(game.id));
    area.querySelector("[data-hub]").addEventListener("click", hub);
    if (earned.length) ctx.toast("Badge earned: " + earned.join(", "));
    ctx.onChange && ctx.onChange();
  }

  function play(id) {
    const g = GAMES.find((x) => x.id === id);
    ({ coolhead, benefit, sayit, exit })[id](g);
  }

  /* ---------------- Cool Head ---------------- */
  function coolhead(g) {
    const area = stage(g, `
      <div class="ch-hud"><span>Score <b id="chScore">0</b></span><span>Time <b id="chTime">40</b>s</span><span>Impulses <b id="chErr">0</b></span></div>
      <div class="ch-arena" id="chArena"><div class="g-intro"><p>Tap <b class="t-calm">teal calm</b> bubbles as fast as you can.<br/>Do <b>not</b> tap <b class="t-red">red anger</b> bubbles. Holding back is the skill.</p><button class="btn btn-primary btn-3d" id="chStart" type="button">Start</button></div></div>`);
    const arena = area.querySelector("#chArena");
    const CALM = ["Breathe", "Pause", "Listen", "Walk", "Count", "Relax", "Smile", "Wait"];
    const RED = ["Shout", "Slam", "Insult", "Hit", "Snap", "Glare", "Curse"];
    let score = 0, err = 0, hits = 0, missed = 0, rts = [], timers = [], left = 40, running = false;
    const stop = () => { running = false; timers.forEach(clearTimeout); timers = []; clearInterval(tick); };
    let tick = null;
    stopCurrent = stop;
    area.querySelector("#chStart").addEventListener("click", () => {
      arena.innerHTML = "";
      running = true;
      tick = setInterval(() => {
        left--; area.querySelector("#chTime").textContent = left;
        if (left <= 0) end();
      }, 1000);
      spawn();
    });
    function spawn() {
      if (!running) return;
      const red = Math.random() < 0.32;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ch-bub " + (red ? "red" : "calm");
      b.textContent = red ? RED[Math.floor(Math.random() * RED.length)] : CALM[Math.floor(Math.random() * CALM.length)];
      const w = arena.clientWidth, h = arena.clientHeight;
      b.style.left = Math.random() * Math.max(10, w - 96) + "px";
      b.style.top = Math.random() * Math.max(10, h - 96) + "px";
      const born = performance.now();
      const life = Math.max(800, 1350 - (40 - left) * 8);
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (b.dataset.done) return;
        b.dataset.done = 1;
        if (red) { score = Math.max(0, score - 15); err++; area.querySelector("#chErr").textContent = err; arena.classList.add("shake"); setTimeout(() => arena.classList.remove("shake"), 300); }
        else { const rt = performance.now() - born; rts.push(rt); hits++; score += 10 + Math.max(0, Math.round((900 - rt) / 60)); }
        area.querySelector("#chScore").textContent = score;
        b.classList.add(red ? "boom" : "pop");
        setTimeout(() => b.remove(), 250);
      });
      arena.appendChild(b);
      timers.push(setTimeout(() => { if (!b.dataset.done) { b.dataset.done = 1; if (!red) missed++; b.classList.add("fade"); setTimeout(() => b.remove(), 250); } }, life));
      timers.push(setTimeout(spawn, Math.max(420, 900 - (40 - left) * 9) * (0.7 + Math.random() * 0.5)));
    }
    function end() {
      stop();
      const avg = rts.length ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0;
      const ctrl = hits + err ? Math.round((hits / (hits + err)) * 100) : 0;
      finishScreen(area, g, score >= 250 ? "Ice cool!" : "Round complete", [["Score", score], ["Calm taps", hits], ["Impulse errors", err], ["Avg reaction", avg ? avg + " ms" : "–"]],
        err === 0 ? "No impulsive taps. That's exactly the pause you need when anger rises." : `You tapped ${err} red bubble${err > 1 ? "s" : ""}. In real life, that's the moment to breathe before you act. Speed matters less than control.`,
        score, ctrl, { errors: err });
    }
  }

  /* ---------------- Benefit of the Doubt ---------------- */
  function benefit(g) {
    const qs = shuffle(BENEFIT);
    let i = 0, fair = 0;
    const area = stage(g, `<div class="q-prog"><i id="bdBar"></i></div><div class="flip-wrap" id="bdWrap"></div>`);
    stopCurrent = null;
    const show = () => {
      const q = qs[i];
      area.querySelector("#bdBar").style.width = (i / qs.length) * 100 + "%";
      const wrap = area.querySelector("#bdWrap");
      wrap.innerHTML = `<div class="flip"><div class="flip-in">
        <div class="face front"><span class="g-count">Situation ${i + 1} of ${qs.length}</span><h4>${esc(q.s)}</h4><p class="muted small">What is the most likely explanation?</p>
          <div class="g-opts">${shuffle(q.o).map((o) => `<button class="g-opt" type="button" data-v="${o[1]}">${esc(o[0])}</button>`).join("")}</div></div>
        <div class="face back"></div></div></div>`;
      wrap.querySelectorAll(".g-opt").forEach((b) => b.addEventListener("click", () => {
        const good = b.dataset.v === "1";
        if (good) fair++;
        const back = wrap.querySelector(".back");
        back.innerHTML = `<div class="verdict ${good ? "good" : "bad"}">${good ? "Fair and balanced" : "Hostile interpretation"}</div>
          <p>${good ? "Good. You considered an explanation that doesn't assume bad intent." : "This reading assumes the worst. Most of the time there's a simpler explanation."}</p>
          <p class="g-learn"><b>Remember:</b> ${esc(q.f)}</p><button class="btn btn-primary btn-3d" type="button">${i < qs.length - 1 ? "Next situation" : "See results"}</button>`;
        wrap.querySelector(".flip").classList.add("flipped");
        back.querySelector("button").addEventListener("click", () => { i++; i < qs.length ? show() : done(); });
      }));
    };
    const done = () => {
      const p = Math.round((fair / qs.length) * 100);
      finishScreen(area, g, p >= 80 ? "Fair mind!" : "Keep practising", [["Fair answers", `${fair}/${qs.length}`], ["Score", p + "%"]],
        p >= 80 ? "You consistently looked for fair explanations. Use the same habit when you feel suspicious in real life." : "Each time you notice a suspicious thought, ask what else could explain it. This game gets easier with practice, and so does real life.",
        p, p);
    };
    show();
  }

  /* ---------------- Say It Better ---------------- */
  function sayit(g) {
    const qs = shuffle(SAYIT);
    let i = 0, pts = 0;
    const tally = { assertive: 0, passive: 0, aggressive: 0 };
    const area = stage(g, `<div class="q-prog"><i id="siBar"></i></div><div class="flip-wrap" id="siWrap"></div>`);
    stopCurrent = null;
    const show = () => {
      const q = qs[i];
      area.querySelector("#siBar").style.width = (i / qs.length) * 100 + "%";
      const wrap = area.querySelector("#siWrap");
      wrap.innerHTML = `<div class="flip"><div class="flip-in">
        <div class="face front"><span class="g-count">Scene ${i + 1} of ${qs.length}</span><h4>${esc(q.s)}</h4><p class="muted small">Which response is best?</p>
          <div class="g-opts">${shuffle(q.o).map((o) => `<button class="g-opt" type="button" data-v="${o[1]}">${esc(o[0])}</button>`).join("")}</div></div>
        <div class="face back"></div></div></div>`;
      wrap.querySelectorAll(".g-opt").forEach((b) => b.addEventListener("click", () => {
        const st = STYLE[b.dataset.v];
        pts += st.pts; tally[b.dataset.v]++;
        const best = q.o.find((o) => o[1] === "assertive")[0];
        const back = wrap.querySelector(".back");
        back.innerHTML = `<div class="verdict" style="--vc:${st.c}">${st.t}</div><p>${st.f}</p>
          ${b.dataset.v !== "assertive" ? `<p class="g-learn"><b>Assertive option:</b> ${esc(best)}</p>` : ""}
          <button class="btn btn-primary btn-3d" type="button">${i < qs.length - 1 ? "Next scene" : "See results"}</button>`;
        wrap.querySelector(".flip").classList.add("flipped");
        back.querySelector("button").addEventListener("click", () => { i++; i < qs.length ? show() : done(); });
      }));
    };
    const done = () => {
      const p = Math.round((pts / (qs.length * 10)) * 100);
      finishScreen(area, g, p >= 80 ? "Clear voice!" : "Good effort", [["Assertive", tally.assertive], ["Passive", tally.passive], ["Aggressive", tally.aggressive], ["Score", p + "%"]],
        "Assertive formula: “When you [action], I feel [feeling]. I'd like [request].” It's honest, specific and respectful.", p, p);
    };
    show();
  }

  /* ---------------- Exit Plan ---------------- */
  function exit(g) {
    const ROUNDS = 12, LIMIT = 4000;
    const provs = shuffle(EXIT.provocations).slice(0, ROUNDS);
    let r = 0, heat = 30, safe = 0, timer = null, raf = 0, t0 = 0;
    const area = stage(g, `
      <div class="ex-hud"><div class="ex-heat"><span>Heat</span><i><b id="exHeat"></b></i><em id="exHeatN">30</em></div><span>Round <b id="exRound">1</b>/${ROUNDS}</span></div>
      <div class="ex-stage" id="exStage"><div class="g-intro"><p>Each round shows a provocation. Pick a <b class="t-calm">safe action</b> within 4 seconds.<br/>Unsafe choices or running out of time raise your heat. Reach 100 and the round is lost.</p><button class="btn btn-primary btn-3d" id="exStart" type="button">Start</button></div></div>`);
    const st = area.querySelector("#exStage");
    const stop = () => { clearTimeout(timer); cancelAnimationFrame(raf); };
    stopCurrent = stop;
    const paintHeat = () => {
      area.querySelector("#exHeat").style.width = Math.min(100, heat) + "%";
      area.querySelector("#exHeat").style.background = heat < 50 ? "#22a06b" : heat < 75 ? "#f0a531" : "#ef5a4c";
      area.querySelector("#exHeatN").textContent = Math.round(heat);
    };
    area.querySelector("#exStart").addEventListener("click", round);
    function round() {
      stop();
      if (heat >= 100) return end(false);
      if (r >= ROUNDS) return end(true);
      area.querySelector("#exRound").textContent = r + 1;
      const opts = shuffle([...shuffle(EXIT.safe).slice(0, 2).map((t) => [t, 1]), ...shuffle(EXIT.unsafe).slice(0, 2).map((t) => [t, 0])]);
      st.innerHTML = `<div class="ex-card"><div class="ex-timer"><i id="exT"></i></div><h4>${esc(provs[r])}</h4><div class="ex-opts">${opts.map((o) => `<button type="button" class="ex-opt" data-v="${o[1]}">${esc(o[0])}</button>`).join("")}</div></div>`;
      t0 = performance.now();
      const bar = st.querySelector("#exT");
      const anim = (now) => { const k = Math.min(1, (now - t0) / LIMIT); bar.style.width = (1 - k) * 100 + "%"; if (k < 1) raf = requestAnimationFrame(anim); };
      raf = requestAnimationFrame(anim);
      timer = setTimeout(() => resolve(null), LIMIT);
      st.querySelectorAll(".ex-opt").forEach((b) => b.addEventListener("click", () => resolve(b)));
    }
    function resolve(b) {
      stop();
      const card = st.querySelector(".ex-card");
      let msg;
      if (!b) { heat += 15; msg = ["Too slow!", "Freezing lets anger build. Decide your exit plan in advance."]; card.classList.add("bad"); }
      else if (b.dataset.v === "1") { heat = Math.max(0, heat - 10); safe++; msg = ["Safe choice", "That keeps you and others safe. Heat goes down."]; card.classList.add("good"); b.classList.add("pick-good"); }
      else { heat += 25; msg = ["Unsafe choice", "That escalates things and can have serious consequences."]; card.classList.add("bad"); b.classList.add("pick-bad"); }
      r++;
      paintHeat();
      const fb = document.createElement("p");
      fb.className = "ex-fb";
      fb.innerHTML = `<b>${msg[0]}</b> ${msg[1]}`;
      card.appendChild(fb);
      card.querySelectorAll(".ex-opt").forEach((x) => { x.disabled = true; if (x.dataset.v === "1") x.classList.add("was-safe"); });
      timer = setTimeout(round, 1300);
    }
    function end(survived) {
      stop();
      const score = safe * 10 + (survived ? Math.max(0, 100 - Math.round(heat)) : 0);
      const p = Math.round((safe / ROUNDS) * 100);
      finishScreen(area, g, survived ? "You kept it safe!" : "Heat hit the red zone", [["Safe choices", `${safe}/${r}`], ["Final heat", Math.round(Math.min(heat, 100))], ["Score", score]],
        survived ? "Your exit plan works under pressure. Write your favourite safe action on your phone so it's ready in real life." : "When heat builds, the safest move is always to leave. Practise your exit line until it's automatic.",
        score, p, { survived });
    }
  }

  function stop() { if (stopCurrent) { stopCurrent(); stopCurrent = null; } if (root && root.querySelector(".g-stage")) hub(); }
  return { mount, hub, play, stop, recommend, stats: data, GAMES, BADGES };
})();
