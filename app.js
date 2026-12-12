/* =========================================================
   FBT BPAT — app logic (single-page)
   Views: #home, #start, #test, #results, #tools, #lookup
   ========================================================= */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const LEVEL_NAME = { L: "Low", M: "Moderate", H: "High" };
  const VIEWS = ["home", "start", "test", "results", "games", "tools", "lookup"];

  /* ---------- Storage (safe) ---------- */
  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  /* Staggered entrance: re-plays a soft rise on each element, in order */
  const REDUCE = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function stagger(scope, sel) {
    if (!scope || REDUCE()) return;
    const els = $$(sel, scope).filter((e) => !e.closest("[hidden]"));
    els.forEach((e) => e.classList.remove("anim-in"));
    void scope.offsetWidth;
    els.forEach((e, i) => { e.style.setProperty("--i", Math.min(i, 12)); e.classList.add("anim-in"); });
  }
  function countUp(el, to, ms = 1200) {
    if (REDUCE()) { el.textContent = to; return; }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------- Scoring ---------- */
  const band = (avg) => (avg < 2 ? "L" : avg < 3.5 ? "M" : "H");
  const range = (t) => ({ min: TRAITS[t].items, max: TRAITS[t].items * 5 });
  const pct = (t, sum) => { const r = range(t); return Math.max(0, Math.min(1, (sum - r.min) / (r.max - r.min))); };

  function normFor(choice) {
    if (choice === "men") return NORMS.men;
    if (choice === "women") return NORMS.women;
    const o = {};
    Object.keys(NORMS.men).forEach((k) => { o[k] = Math.round(((NORMS.men[k] + NORMS.women[k]) / 2) * 10) / 10; });
    return o;
  }

  /* Response-quality checks, so people know how far to trust their result */
  function checkValidity(answers, seconds) {
    const notes = [];
    const counts = [0, 0, 0, 0, 0, 0];
    answers.forEach((a) => counts[a]++);
    const top = Math.max(...counts);
    if (top >= 24) notes.push(`You gave the same answer to ${top} of 29 statements. Varied statements usually get varied answers, so this result may not reflect you accurately.`);
    if (answers[8] >= 4 && answers[17] >= 4) notes.push("You agreed with both “I am an even-tempered person” (#9) and “I have trouble controlling my temper” (#18). These usually point in opposite directions.");
    if (answers[15] >= 4 && answers[12] >= 4) notes.push("You agreed with both “I can think of no good reason for ever hitting a person” (#16) and “Given enough provocation, I may hit another person” (#13). These usually point in opposite directions.");
    if (seconds != null && seconds < 58) notes.push(`You finished in ${seconds} seconds, which is under 2 seconds a statement. Answers given this quickly are less reliable.`);
    return { ok: notes.length === 0, notes };
  }

  function computeResult(answers, profile) {
    const scores = answers.map((raw, i) => (QUESTIONS[i].reverse ? 6 - raw : raw));
    const sums = { PA: 0, VA: 0, ANG: 0, HOS: 0 };
    scores.forEach((s, i) => { sums[QUESTIONS[i].sub] += s; });
    const total = scores.reduce((a, b) => a + b, 0);
    const averages = {}, levels = {};
    TRAIT_ORDER.forEach((t) => { averages[t] = sums[t] / TRAITS[t].items; levels[t] = band(averages[t]); });
    const overall = band(total / QUESTIONS.length);
    const code = TRAIT_ORDER.map((t) => levels[t]).join("") + overall;
    return {
      id: String(Date.now()),
      date: new Date().toISOString(),
      name: profile.name || "", norm: profile.norm || "all", age: profile.age || "",
      answers: answers.slice(), scores, sums, total, averages, levels, overall, code,
      seconds: profile.seconds ?? null,
      validity: checkValidity(answers, profile.seconds ?? null)
    };
  }

  function resultFromCode(code) {
    const levels = {};
    TRAIT_ORDER.forEach((t, i) => { levels[t] = code[i]; });
    return { id: "code-" + code, date: new Date().toISOString(), name: "", norm: "all", age: "", answers: null, scores: null, sums: null, total: null, averages: null, levels, overall: code[4], code };
  }

  /* trait value 0..1 for charts */
  const traitValue = (r, t) => (r.sums ? pct(t, r.sums[t]) : { L: 0.2, M: 0.5, H: 0.85 }[r.levels[t]]);

  /* ---------- Problems ---------- */
  function getProblems(r) {
    if (!r.scores) {
      return TRAIT_ORDER.filter((t) => r.levels[t] !== "L").map((t) => ({
        idx: t, trait: t, strong: r.levels[t] === "H",
        problem: `${TRAITS[t].name} is ${LEVEL_NAME[r.levels[t]].toLowerCase()}`,
        meaning: LEVEL_TEXT[t][r.levels[t]],
        solution: STRATEGIES[t][r.levels[t]].slice(0, 2).join(" "),
        today: STRATEGIES[t][r.levels[t]][0], quote: null, risk: t === "PA" && r.levels[t] === "H"
      }));
    }
    const rankT = { PA: 0, ANG: 1, HOS: 2, VA: 3 };
    return r.scores
      .map((s, i) => ({ s, i }))
      .filter((x) => x.s >= 4)
      .sort((a, b) => b.s - a.s || rankT[QUESTIONS[a.i].sub] - rankT[QUESTIONS[b.i].sub])
      .map(({ s, i }) => ({
        idx: i, trait: QUESTIONS[i].sub, strong: s === 5, ...ITEM_SOLUTIONS[i],
        quote: { text: QUESTIONS[i].text, answer: OPTION_LABELS[(r.answers[i]) - 1] }
      }));
  }
  const getWatch = (r) => (r.scores ? r.scores.map((s, i) => ({ s, i })).filter((x) => x.s === 3).map((x) => ({ ...ITEM_SOLUTIONS[x.i], trait: QUESTIONS[x.i].sub })) : []);

  function focusOrder(r) {
    return [...TRAIT_ORDER].sort((a, b) => traitValue(r, b) - traitValue(r, a));
  }

  function buildDays(r) {
    const probs = getProblems(r);
    const active = focusOrder(r).filter((t) => r.levels[t] !== "L");
    const stratAt = (n) => { const t = active[n % Math.max(active.length, 1)]; return t ? STRATEGIES[t][r.levels[t]][Math.floor(n / Math.max(active.length, 1))] : null; };
    const pick = (n, fb) => (probs[n] ? { t: probs[n].problem, d: probs[n].today } : stratAt(n) ? { t: "Practise a strategy", d: stratAt(n) } : fb);
    return [
      { t: "Start your anger log", d: "Each time you feel irritated, log the trigger and intensity in Tools → Anger log." },
      pick(0, { t: "Notice your calm moments", d: "Write down what helped you stay calm in one tense moment." }),
      { t: "Practise box breathing twice", d: "Two minutes in the morning and two in the evening." },
      pick(1, { t: "Name the feeling", d: "When you're tense, name the emotion before you act." }),
      pick(2, { t: "Have one calm conversation", d: "Raise a small issue using “When you… I feel… I'd like…”." }),
      { t: "Look after your body", d: "Get 30 minutes of movement and a regular bedtime. Being tired and stressed shortens your fuse." },
      { t: "Review and set your goal", d: "Read your log, find your top triggers, and set your 30-day goal in the Action plan." }
    ];
  }

  /* =========================================================
     Router
     ========================================================= */
  let current = null; // result being shown

  function show(view) {
    if (!VIEWS.includes(view)) view = "home";
    if (view === "results" && !current) {
      current = store.get("bpat.current", null);
      if (!current) view = "home";
    }
    if (view === "test" && !quiz.active) view = "start";
    VIEWS.forEach((v) => { $("#v-" + v).hidden = v !== view; });
    $$(".nav-links a, .tabbar a").forEach((a) => a.classList.toggle("is-active", a.dataset.go === view || (a.dataset.go === "start" && view === "test")));
    if (view !== "games" && window.BPATGames && window.BPATGames.stop) window.BPATGames.stop();
    $("#navResults").hidden = !(current || store.get("bpat.current", null));
    if (view === "results") renderResults(current);
    if (view === "test") paintQuestion();
    if (view === "tools") renderLog();
    if (view === "games") mountGames();
    const STAG = {
      home: ".hero-copy > *, .feature, .about",
      start: ".form-panel > *",
      lookup: ".form-panel > *",
      games: ".page-head > *, .g-card, .badges",
      tools: ".page-head > *, .tools-grid > .glass-panel"
    };
    if (STAG[view]) stagger($("#v-" + view), STAG[view]);
    window.scrollTo(0, 0);
  }
  function go(view) {
    if (location.hash === "#" + view) show(view); else location.hash = view;
  }
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));

  /* =========================================================
     Home
     ========================================================= */
  $("#aboutTraits").innerHTML = TRAIT_ORDER.map((t) => `<li style="--c:${TRAITS[t].color}"><i></i><div><b>${TRAITS[t].name}</b><span>${TRAITS[t].about} ${TRAITS[t].items} items.</span></div></li>`).join("");

  /* =========================================================
     Intro + Quiz
     ========================================================= */
  const quiz = { active: false, answers: [], i: 0, locked: false, profile: {} };

  $("#introForm").addEventListener("submit", (e) => {
    e.preventDefault();
    quiz.profile = {
      name: $("#fName").value.trim(),
      norm: ($("input[name=norm]:checked") || {}).value || "all",
      age: $("#fAge").value
    };
    quiz.active = true;
    quiz.started = Date.now();
    quiz.answers = Array(QUESTIONS.length).fill(null);
    quiz.i = 0;
    go("test");
  });

  function paintQuestion() {
    const q = QUESTIONS[quiz.i];
    const card = $("#qCard");
    const sel = quiz.answers[quiz.i];
    card.style.setProperty("--c", TRAITS[q.sub].color);
    card.innerHTML = `
      <span class="q-tag"><i></i>${TRAITS[q.sub].name}</span>
      <h2 class="q-text">${esc(q.text)}</h2>
      <div class="options" role="group" aria-label="How much does this describe you?">
        ${OPTION_SHORT.map((l, k) => `<button type="button" class="opt ${sel === k + 1 ? "sel" : ""}" data-v="${k + 1}" aria-pressed="${sel === k + 1}" aria-label="${k + 1}: ${OPTION_LABELS[k]}" title="${OPTION_LABELS[k]}"><b>${k + 1}</b>${l}</button>`).join("")}
      </div>
      <div class="q-foot">
        <button type="button" id="qPrev" ${quiz.i === 0 ? "disabled" : ""}>← Previous</button>
        <span>1 = extremely uncharacteristic of me · 5 = extremely characteristic of me</span>
      </div>`;
    $$(".opt", card).forEach((b) => b.addEventListener("click", () => choose(+b.dataset.v)));
    $("#qPrev").addEventListener("click", () => move(quiz.i - 1));
    const done = quiz.answers.filter((a) => a != null).length;
    const p = done / QUESTIONS.length;
    $("#quizCount").textContent = `Question ${quiz.i + 1} of ${QUESTIONS.length}`;
    $("#quizFill").style.width = p * 100 + "%";
    $("#quizTrack").setAttribute("aria-valuenow", done);
    $("#ringFg").style.strokeDashoffset = 119.4 * (1 - p);
    $("#ringText").textContent = Math.round(p * 100) + "%";
  }

  function move(i) {
    if (i < 0 || i >= QUESTIONS.length || quiz.locked) return;
    quiz.locked = true;
    const card = $("#qCard");
    card.classList.add("out");
    setTimeout(() => {
      quiz.i = i;
      paintQuestion();
      card.classList.remove("out");
      card.classList.add("in");
      requestAnimationFrame(() => requestAnimationFrame(() => { card.classList.remove("in"); quiz.locked = false; }));
    }, 260);
  }

  function choose(v) {
    if (quiz.locked) return;
    quiz.locked = true;
    quiz.answers[quiz.i] = v;
    $$(".opt").forEach((b) => { const on = +b.dataset.v === v; b.classList.toggle("sel", on); b.setAttribute("aria-pressed", on); });
    setTimeout(() => {
      quiz.locked = false;
      if (quiz.i < QUESTIONS.length - 1) move(quiz.i + 1);
      else if (quiz.answers.some((a) => a == null)) move(quiz.answers.findIndex((a) => a == null));
      else finish();
    }, 180);
  }

  function finish() {
    const r = computeResult(quiz.answers, { ...quiz.profile, seconds: Math.round((Date.now() - (quiz.started || Date.now())) / 1000) });
    quiz.active = false;
    store.set("bpat.current", r);
    const hist = store.get("bpat.history", []);
    hist.push({ id: r.id, date: r.date, sums: r.sums, total: r.total, code: r.code });
    store.set("bpat.history", hist.slice(-30));
    current = r;
    $("#quizFill").style.width = "100%";
    $("#qCard").innerHTML = `<div class="q-done"><div class="spinner"></div><h2>Building your report…</h2><p class="muted">Scoring answers, finding problems and matching solutions.</p></div>`;
    setTimeout(() => go("results"), 1100);
  }

  document.addEventListener("keydown", (e) => {
    if ($("#v-test").hidden || e.target.closest("input, select, textarea")) return;
    if (e.key >= "1" && e.key <= "5") choose(+e.key);
    if (e.key === "ArrowLeft") move(quiz.i - 1);
    if (e.key === "ArrowRight" && quiz.answers[quiz.i] != null) move(quiz.i + 1);
  });

  /* =========================================================
     Results
     ========================================================= */
  function renderResults(r) {
    const norm = normFor(r.norm);
    const ov = OVERALL[r.overall];
    const d = new Date(r.date);
    $("#rDate").textContent = (r.name ? r.name + " · " : "") + d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
    $("#rTitle").textContent = ov.title;
    $("#rText").textContent = ov.text;
    $("#rCode").textContent = r.code;
    const gc = { L: "#22a06b", M: "#f0a531", H: "#ef5a4c" }[r.overall];
    $("#gaugeFg").style.setProperty("--gc", gc);
    if (r.total != null) {
      countUp($("#gTotal"), r.total);
      $("#rNorm").textContent = `Average total for ${r.norm === "all" ? "adults" : r.norm}: ${norm.total} (Buss & Perry, 1992).`;
      requestAnimationFrame(() => { $("#gaugeFg").style.strokeDashoffset = 314.16 * (1 - (r.total - 29) / 116); });
    } else {
      $("#gTotal").textContent = LEVEL_NAME[r.overall];
      $("#rNorm").textContent = "Restored from your code. Exact scores are only kept on the device where you took the test.";
      requestAnimationFrame(() => { $("#gaugeFg").style.strokeDashoffset = 314.16 * (1 - { L: 0.25, M: 0.55, H: 0.88 }[r.overall]); });
    }
    const probs = getProblems(r);
    $("#probCount").textContent = probs.length || "";
    $("#probCount").hidden = !probs.length;
    $("#pdfStatus").textContent = "";

    renderValidity(r);
    renderOverview(r, norm);
    renderRecGames(r);
    renderAnswers(r);
    renderProblems(r, probs);
    renderPlan(r);
    renderProgress();
    renderHelp(r, probs);
    selectTab("overview");
    stagger($("#v-results"), ".r-hero-main > *, .r-score");
  }

  /* Tabs */
  function moveInk() {
    const btn = $("#tabs button[aria-selected=true]");
    const ink = $("#tabInk");
    if (!btn || !ink) return;
    ink.style.width = btn.offsetWidth + "px";
    ink.style.transform = `translateX(${btn.offsetLeft}px)`;
  }
  new ResizeObserver(moveInk).observe($("#tabs"));
  function selectTab(name, user) {
    $$("#tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === name));
    $$(".tab-panel").forEach((p) => { p.hidden = p.id !== "tab-" + name; });
    requestAnimationFrame(moveInk);
    stagger($("#tab-" + name), ".validity, .radar-panel, .trait, .method, .panel-head, .alert, .prob, .focus-banner, .strat, .week, .day, .goals, .rg, .ans-table tbody tr, #tab-progress .glass-panel, .help-grid > .glass-panel");
    if (!user) return;
    const btn = $(`#tabs button[data-tab=${name}]`);
    const tabs = $("#tabs");
    tabs.scrollTo({ left: btn.offsetLeft - (tabs.clientWidth - btn.offsetWidth) / 2, behavior: "smooth" });
    /* keep the start of the panel visible just below the sticky tab bar */
    const navH = $(".nav").offsetHeight;
    const anchor = $("#v-results .tabs-anchor");
    const target = anchor.getBoundingClientRect().top + window.scrollY - navH - 8;
    if (window.scrollY > target) window.scrollTo({ top: target, behavior: "smooth" });
    if (name === "progress") renderProgress();
  }
  $$("#tabs button").forEach((b) => b.addEventListener("click", () => selectTab(b.dataset.tab, true)));

  /* Overview */
  function renderOverview(r, norm) {
    $("#traitList").innerHTML = TRAIT_ORDER.map((t) => {
      const lv = r.levels[t];
      const v = traitValue(r, t);
      const nv = pct(t, norm[t]);
      const meta = r.sums
        ? `<span>Your score <strong>${r.sums[t]}</strong> / ${range(t).max}</span><span>Average ${norm[t]} · ${r.sums[t] > norm[t] ? "above" : "at or below"} average</span>`
        : `<span>Level from result code</span><span>Average marker shown</span>`;
      return `<article class="trait" style="--c:${TRAITS[t].color}">
        <div class="t-head"><h4>${TRAITS[t].name}</h4><span class="badge ${lv}">${LEVEL_NAME[lv]}</span></div>
        <div class="bar"><i data-w="${(v * 100).toFixed(1)}"></i><b style="left:calc(${(nv * 100).toFixed(1)}% - 1px)" title="Average"></b></div>
        <div class="t-meta">${meta}</div>
        <p>${LEVEL_TEXT[t][lv]}</p>
      </article>`;
    }).join("");
    requestAnimationFrame(() => requestAnimationFrame(() => $$("#traitList .bar i").forEach((i) => { i.style.width = i.dataset.w + "%"; })));
    drawRadar(r, norm);
    draw3d(r, norm);
  }

  /* 3D pillars with radar fallback */
  let pillars = null;
  function draw3d(r, norm) {
    if (pillars) { pillars.dispose(); pillars = null; }
    const host = $("#pillars3d");
    const data = TRAIT_ORDER.map((t) => ({
      label: TRAITS[t].short, color: TRAITS[t].color, value: traitValue(r, t), avg: pct(t, norm[t]),
      text: r.sums ? `${r.sums[t]}/${range(t).max} · ${LEVEL_NAME[r.levels[t]]}` : LEVEL_NAME[r.levels[t]]
    }));
    try { pillars = window.BPAT3D ? window.BPAT3D.pillars(host, data) : null; } catch (e) { pillars = null; }
    $("#scoreChips").innerHTML = data.map((d) => `<span style="--c:${d.color}"><i></i>${d.label} <b>${esc(d.text)}</b></span>`).join("");
    const has = !!pillars;
    $(".seg-mini").hidden = !has;
    setChartView(has ? "3d" : "radar");
  }
  function setChartView(v) {
    $("#pillars3d").hidden = v !== "3d";
    $("#radar").hidden = v !== "radar";
    $("#lgAvg").textContent = v === "3d" ? "Average (dark ring)" : "Average";
    $$(".seg-mini button").forEach((b) => b.classList.toggle("on", b.dataset.view === v));
  }
  $$(".seg-mini button").forEach((b) => b.addEventListener("click", () => setChartView(b.dataset.view)));

  /* Validity banner */
  function renderValidity(r) {
    const el = $("#validity");
    if (!r.validity) { el.hidden = true; return; }
    el.hidden = false;
    el.className = "validity " + (r.validity.ok ? "ok" : "warn");
    el.innerHTML = r.validity.ok
      ? `<span class="v-icon">✓</span><div><b>Response check passed</b><p>Your answers were varied, consistent and given at a thoughtful pace${r.seconds ? ` (${Math.floor(r.seconds / 60)} min ${r.seconds % 60} s)` : ""}, so this result is likely to reflect you well.</p></div>`
      : `<span class="v-icon">!</span><div><b>Check before relying on this result</b><ul>${r.validity.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul><p>You can retake the test, answering how you usually are.</p></div>`;
  }

  /* Answers table */
  function renderAnswers(r) {
    const host = $("#ansTable");
    if (!r.answers) { host.innerHTML = `<p class="muted">Answers are only available on the device where you took the test.</p>`; return; }
    host.innerHTML = `<table><thead><tr><th>#</th><th>Statement</th><th>Area</th><th>Your answer</th><th>Scored</th></tr></thead><tbody>${
      QUESTIONS.map((q, i) => `<tr class="${r.scores[i] >= 4 ? "hi" : ""}"><td class="a-n">${i + 1}</td><td class="a-q">${esc(q.text)}</td><td class="a-t"><span class="chip" style="--c:${TRAITS[q.sub].color}">${TRAITS[q.sub].short}</span></td><td class="a-a" data-l="Answer">${r.answers[i]} · ${OPTION_SHORT[r.answers[i] - 1]}</td><td class="a-s" data-l="Scored"><b>${r.scores[i]}</b>${q.reverse ? ` <span class="rev" title="Reverse-scored">↺</span>` : ""}</td></tr>`).join("")
    }</tbody><tfoot><tr><td></td><td colspan="3">Total (${TRAIT_ORDER.map((t) => `${TRAITS[t].short} ${r.sums[t]}`).join(" · ")})</td><td><b>${r.total}</b></td></tr></tfoot></table>`;
  }

  /* Games */
  let gamesMounted = false;
  const gameCtx = { getResult: () => current || store.get("bpat.current", null), toast, stagger, tilt: (el) => applyTilt(el), onChange: () => { if (current) renderRecGames(current); } };
  function mountGames() {
    if (!window.BPATGames) return;
    if (!gamesMounted) { window.BPATGames.mount($("#gamesRoot"), gameCtx); gamesMounted = true; }
    else window.BPATGames.hub();
  }
  function renderRecGames(r) {
    if (!window.BPATGames) return;
    const d = window.BPATGames.stats();
    $("#recGames").innerHTML = window.BPATGames.recommend(r).map((g, i) => `
      <article class="rg tilt" style="--c:${g.color}">
        <span class="rg-rank">${i + 1}</span>
        <div><h4>${g.title} ${g.rec ? `<span class="g-rec">Recommended</span>` : ""}</h4><p class="muted small">${g.why} · trains ${g.skill.toLowerCase()}</p></div>
        <span class="rg-best">Best ${d.best[g.id] != null ? d.best[g.id] : "–"}</span>
        <button class="btn btn-primary btn-3d" type="button" data-rg="${g.id}">Play</button>
      </article>`).join("");
    $$("#recGames [data-rg]").forEach((b) => b.addEventListener("click", () => { go("games"); setTimeout(() => window.BPATGames.play(b.dataset.rg), 60); }));
    applyTilt($("#recGames"));
  }

  /* 3D tilt for cards */
  function applyTilt(scope) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(pointer: coarse)").matches) return;
    $$(".tilt", scope).forEach((c) => {
      if (c.dataset.tiltOn) return;
      c.dataset.tiltOn = 1;
      c.addEventListener("pointerenter", () => { c.style.transition = "transform .15s ease-out, box-shadow .3s"; });
      c.addEventListener("pointermove", (e) => {
        const b = c.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        c.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(6px)`;
        c.style.setProperty("--gx", (x + 0.5) * 100 + "%"); c.style.setProperty("--gy", (y + 0.5) * 100 + "%");
      });
      c.addEventListener("pointerleave", () => { c.style.transition = "transform .6s cubic-bezier(.22,1,.36,1), box-shadow .3s"; c.style.transform = ""; });
    });
  }

  function drawRadar(r, norm) {
    const svg = $("#radar");
    const cx = 170, cy = 150, R = 105;
    const ang = { PA: -90, VA: 0, ANG: 90, HOS: 180 };
    const pt = (t, v) => { const a = (ang[t] * Math.PI) / 180; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
    const poly = (vals) => TRAIT_ORDER.map((t) => pt(t, vals[t]).map((n) => n.toFixed(1)).join(",")).join(" ");
    const you = {}, avg = {};
    TRAIT_ORDER.forEach((t) => { you[t] = Math.max(0.04, traitValue(r, t)); avg[t] = pct(t, norm[t]); });
    const rings = [0.25, 0.5, 0.75, 1].map((k) => `<polygon points="${poly({ PA: k, VA: k, ANG: k, HOS: k })}" fill="none" stroke="rgba(16,36,72,${k === 1 ? 0.22 : 0.1})"/>`).join("");
    const axes = TRAIT_ORDER.map((t) => { const [x, y] = pt(t, 1); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(16,36,72,.1)"/>`; }).join("");
    const labels = TRAIT_ORDER.map((t) => {
      const [x, y] = pt(t, 1.2);
      const anchor = t === "VA" ? "end" : t === "HOS" ? "start" : "middle";
      const lx = t === "VA" ? 338 : t === "HOS" ? 2 : x;
      const dy = t === "PA" ? -4 : t === "ANG" ? 12 : 4;
      return `<text x="${lx}" y="${y + dy}" text-anchor="${anchor}" fill="${TRAITS[t].color}" font-size="12.5" font-weight="800">${TRAITS[t].short}</text>
              <text x="${lx}" y="${y + dy + 15}" text-anchor="${anchor}" fill="#5b6b84" font-size="11" font-weight="600">${LEVEL_NAME[r.levels[t]]}</text>`;
    }).join("");
    const dots = TRAIT_ORDER.map((t) => { const [x, y] = pt(t, you[t]); return `<circle cx="${x}" cy="${y}" r="5" fill="${TRAITS[t].color}" stroke="#fff" stroke-width="2"/>`; }).join("");
    svg.innerHTML = `
      <defs><radialGradient id="rg" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#14b3a5" stop-opacity=".45"/><stop offset="1" stop-color="#4b6cf2" stop-opacity=".2"/></radialGradient></defs>
      ${rings}${axes}
      <polygon points="${poly(avg)}" fill="none" stroke="#5b6b84" stroke-width="1.6" stroke-dasharray="5 4"/>
      <polygon class="you-poly" points="${poly({ PA: 0.02, VA: 0.02, ANG: 0.02, HOS: 0.02 })}" fill="url(#rg)" stroke="#0f9d91" stroke-width="2.5" stroke-linejoin="round"/>
      ${dots}${labels}`;
    const target = poly(you);
    const yp = $(".you-poly", svg);
    const start = performance.now();
    const from = { PA: 0.02, VA: 0.02, ANG: 0.02, HOS: 0.02 };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (now) => {
      const k = reduce ? 1 : Math.min(1, (now - start) / 900);
      const e = 1 - (1 - k) ** 3;
      const cur = {};
      TRAIT_ORDER.forEach((t) => { cur[t] = from[t] + (you[t] - from[t]) * e; });
      yp.setAttribute("points", k < 1 ? poly(cur) : target);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* Problems & solutions */
  let probFilter = "all";
  function renderProblems(r, probs) {
    const done = store.get("bpat.done." + r.id, {});
    const counts = {};
    probs.forEach((p) => { counts[p.trait] = (counts[p.trait] || 0) + 1; });
    $("#probIntro").textContent = probs.length
      ? r.scores
        ? `You strongly agreed with ${probs.length} statement${probs.length > 1 ? "s" : ""}. Each one is a specific problem with its own solution. Start at the top: they're sorted by strength.`
        : "These are based on your result code. For problem-by-problem solutions, take the full test."
      : "";
    $("#probFilter").innerHTML = probs.length
      ? [`<button class="${probFilter === "all" ? "on" : ""}" data-f="all">All ${probs.length}</button>`]
          .concat(TRAIT_ORDER.filter((t) => counts[t]).map((t) => `<button style="--c:${TRAITS[t].color}" class="${probFilter === t ? "on" : ""}" data-f="${t}">${TRAITS[t].short} ${counts[t]}</button>`)).join("")
      : "";
    $$("#probFilter button").forEach((b) => b.addEventListener("click", () => { probFilter = b.dataset.f; renderProblems(r, probs); }));

    const risky = probs.filter((p) => p.risk);
    const alert = $("#riskAlert");
    alert.hidden = !risky.length;
    if (risky.length) {
      alert.innerHTML = `<span class="a-icon">!</span><div><b>Some answers point to a risk of physical harm</b><p>${risky.length} of your problems involve physical aggression. The solutions below will help, and speaking with a psychologist or counsellor is strongly recommended. See the Get help tab.</p></div>`;
    }

    const list = probs.filter((p) => probFilter === "all" || p.trait === probFilter);
    $("#probList").innerHTML = list.length
      ? list.map((p) => `
        <article class="prob tilt" style="--c:${TRAITS[p.trait].color}">
          <div class="p-top"><span class="p-trait"><i></i>${TRAITS[p.trait].name}</span><span class="p-sev ${p.strong ? "strong" : ""}">${p.strong ? "Strong" : "Present"}</span></div>
          <h4>${esc(p.problem)}</h4>
          ${p.quote ? `<p class="p-quote">“${esc(p.quote.text)}” <b>You answered: ${esc(p.quote.answer)}</b></p>` : ""}
          <p class="p-mean">${esc(p.meaning)}</p>
          <div class="p-sol"><span>Solution</span><p>${esc(p.solution)}</p></div>
          ${p.risk ? `<p class="p-risk">Professional support is recommended for this one.</p>` : ""}
          <div class="p-today"><p><em>Try today:</em> ${esc(p.today)}</p>
            <button type="button" class="p-done" data-k="${p.idx}" aria-pressed="${!!done[p.idx]}">${done[p.idx] ? "✓ Working on it" : "Mark as working on it"}</button></div>
        </article>`).join("")
      : `<div class="empty"><b>No strong problem areas found</b>You didn't strongly agree with any statement. Look at “Areas to keep an eye on” below, and use the Tools to stay steady.</div>`;
    applyTilt($("#probList"));
    stagger($("#probList"), ".prob");
    $$(".p-done").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.k;
      done[k] = !done[k];
      store.set("bpat.done." + r.id, done);
      b.setAttribute("aria-pressed", done[k]);
      b.textContent = done[k] ? "✓ Working on it" : "Mark as working on it";
      if (done[k]) toast("Nice. Added to your focus list.");
    }));

    const watch = getWatch(r);
    $("#watchBox").hidden = !watch.length;
    $("#watchCount").textContent = `(${watch.length})`;
    $("#watchList").innerHTML = watch.map((w) => `<li><b>${esc(w.problem)}:</b> ${esc(w.today)}</li>`).join("");
  }

  /* Action plan */
  function renderPlan(r) {
    const order = focusOrder(r);
    const active = order.filter((t) => r.levels[t] !== "L");
    const strengths = order.filter((t) => r.levels[t] === "L");
    const fb = $("#focusBanner");
    if (active.length) {
      const t = active[0];
      fb.style.setProperty("--c", TRAITS[t].color);
      fb.innerHTML = `<span class="fb-num">Start<br/>here</span><div><h3>Focus first on ${TRAITS[t].name.toLowerCase()}</h3><p>${LEVEL_TEXT[t][r.levels[t]]} Working on this area will have the biggest effect on the others.</p></div>`;
    } else {
      fb.style.setProperty("--c", "#22a06b");
      fb.innerHTML = `<span class="fb-num">Good<br/>news</span><div><h3>No area needs urgent work</h3><p>All four areas are low. Keep your habits and use the tools on stressful days.</p></div>`;
    }
    const cards = active.map((t) => `<article class="strat" style="--c:${TRAITS[t].color}"><h4>${TRAITS[t].name}<span class="badge ${r.levels[t]}">${LEVEL_NAME[r.levels[t]]}</span></h4><ol>${STRATEGIES[t][r.levels[t]].map((s) => `<li>${s}</li>`).join("")}</ol></article>`);
    if (strengths.length) cards.push(`<article class="strat strength"><h4>Your strengths<span class="badge L">Keep doing</span></h4><ul>${strengths.map((t) => `<li><b>${TRAITS[t].name}:</b> ${LEVEL_TEXT[t].L}</li>`).join("")}</ul></article>`);
    $("#stratGrid").innerHTML = cards.join("");
    $("#stratGrid").style.setProperty("--cols", cards.length === 4 ? 2 : Math.min(cards.length, 3));

    const days = buildDays(r);
    const key = "bpat.plan." + r.id;
    const saved = store.get(key, {});
    const paintMeter = () => {
      const n = Object.values(saved).filter(Boolean).length;
      $("#weekPct").textContent = Math.round((n / 7) * 100) + "%";
      $("#weekBar").style.width = (n / 7) * 100 + "%";
    };
    $("#dayList").innerHTML = days.map((d, i) => `<li><label class="day ${saved[i] ? "done" : ""}"><input type="checkbox" data-d="${i}" ${saved[i] ? "checked" : ""}/><div><b>Day ${i + 1}</b><strong>${esc(d.t)}</strong><span>${esc(d.d)}</span></div></label></li>`).join("");
    $$("#dayList input").forEach((c) => c.addEventListener("change", () => {
      saved[c.dataset.d] = c.checked;
      store.set(key, saved);
      c.closest(".day").classList.toggle("done", c.checked);
      paintMeter();
      if (Object.values(saved).filter(Boolean).length === 7) toast("Week complete. Great work!");
    }));
    paintMeter();

    const g = store.get("bpat.goal." + r.id, { text: "", freq: "" });
    $("#goalText").value = g.text;
    $("#goalFreq").value = g.freq;
    $("#goalSaved").textContent = g.text ? "Saved." : "";
  }
  ["#goalText", "#goalFreq"].forEach((s) => $(s).addEventListener("input", () => {
    if (!current) return;
    store.set("bpat.goal." + current.id, { text: $("#goalText").value.trim(), freq: $("#goalFreq").value.trim() });
    $("#goalSaved").textContent = "Saved.";
  }));

  /* Progress */
  function renderProgress() {
    const hist = store.get("bpat.history", []);
    const svg = $("#trend");
    if (!hist.length) {
      svg.setAttribute("viewBox", "0 0 640 120"); svg.setAttribute("height", 120);
      svg.innerHTML = `<text x="320" y="64" text-anchor="middle" fill="#5b6b84" font-size="15">Take the test to start tracking your progress.</text>`;
      $("#histTable").innerHTML = "";
      $("#trendNote").textContent = "";
      return;
    }
    const W = Math.max(280, Math.round(svg.clientWidth || svg.parentElement.clientWidth || 640)), H = W < 480 ? 200 : 240, pl = 40, pr = 18, pt = 24, pb = 34;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("height", H);
    const min = 29, max = 145;
    const x = (i) => (hist.length === 1 ? (pl + W - pr) / 2 : pl + (i * (W - pl - pr)) / (hist.length - 1));
    const y = (v) => pt + (1 - (v - min) / (max - min)) * (H - pt - pb);
    const grid = [29, 58, 87, 116, 145].map((v) => `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(16,36,72,.08)"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" fill="#5b6b84" font-size="11">${v}</text>`).join("");
    const pts = hist.map((h, i) => `${x(i)},${y(h.total)}`).join(" ");
    const area = `${x(0)},${y(min)} ${pts} ${x(hist.length - 1)},${y(min)}`;
    const labels = hist.map((h, i) => `<text x="${x(i)}" y="${H - 14}" text-anchor="middle" fill="#5b6b84" font-size="11">${new Date(h.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</text>`).join("");
    const dots = hist.map((h, i) => `<circle cx="${x(i)}" cy="${y(h.total)}" r="5" fill="#0f9d91" stroke="#fff" stroke-width="2"/><text x="${x(i)}" y="${y(h.total) - 12}" text-anchor="middle" fill="#0f1b2d" font-size="12" font-weight="700">${h.total}</text>`).join("");
    svg.innerHTML = `<defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4fd1c5" stop-opacity=".35"/><stop offset="1" stop-color="#4fd1c5" stop-opacity="0"/></linearGradient></defs>
      ${grid}<polygon points="${area}" fill="url(#tg)"/><polyline points="${pts}" fill="none" stroke="#0f9d91" stroke-width="3" stroke-linejoin="round"/>${dots}${labels}`;
    $("#trendNote").textContent = hist.length === 1 ? "This is your first result. Retake the test in about 4 weeks to see a trend line." : `${hist.length} results. A downward line means your aggression scores are falling.`;
    const rows = hist.map((h, i) => {
      const prev = hist[i - 1];
      const d = prev ? h.total - prev.total : null;
      return `<tr><td>${new Date(h.date).toLocaleDateString()}</td>${TRAIT_ORDER.map((t) => `<td>${h.sums[t]}</td>`).join("")}<td><b>${h.total}</b></td><td>${d == null ? "—" : `<span class="${d <= 0 ? "delta-down" : "delta-up"}">${d > 0 ? "+" : ""}${d}</span>`}</td></tr>`;
    }).reverse().join("");
    $("#histTable").innerHTML = `<table><thead><tr><th>Date</th>${TRAIT_ORDER.map((t) => `<th>${TRAITS[t].short}</th>`).join("")}<th>Total</th><th>Change</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  new ResizeObserver(() => { if (!$("#tab-progress").hidden && !$("#v-results").hidden) renderProgress(); }).observe($("#tab-progress"));
  $("#clearHistory").addEventListener("click", () => {
    store.set("bpat.history", current && current.sums ? [{ id: current.id, date: current.date, sums: current.sums, total: current.total, code: current.code }] : []);
    renderProgress();
    toast("History cleared. Your latest result is kept.");
  });

  /* Help */
  function renderHelp(r, probs) {
    const urgent = r.overall === "H" || r.levels.PA === "H" || probs.some((p) => p.risk);
    $("#helpPanel").classList.toggle("urgent", urgent);
    $("#helpMsg").textContent = urgent
      ? "Your result suggests that speaking with a psychologist or counsellor would be especially helpful. Asking for help is a strength, and these treatments work."
      : "Your result doesn't suggest a serious concern, but support is always available if things change.";
    $("#contactList").innerHTML = SUPPORT_CONTACTS.map((c) => `<li><strong>${esc(c.value)}</strong><span>${esc(c.label)}</span></li>`).join("");
  }

  /* Result actions */
  $("#retakeBtn").addEventListener("click", () => go("start"));
  $("#codeCopy").addEventListener("click", () => copy(current ? current.code : "", "Code copied"));
  $("#copyBtn").addEventListener("click", () => {
    if (!current) return;
    const r = current;
    const lines = [`FBT BPAT aggression profile${r.name ? " for " + r.name : ""} (${new Date(r.date).toLocaleDateString()})`, `Overall: ${OVERALL[r.overall].title}${r.total != null ? ` (${r.total}/145)` : ""}`, ""];
    TRAIT_ORDER.forEach((t) => lines.push(`${TRAITS[t].name}: ${LEVEL_NAME[r.levels[t]]}${r.sums ? ` (${r.sums[t]}/${range(t).max})` : ""}`));
    const probs = getProblems(r).slice(0, 5);
    if (probs.length) { lines.push("", "Top problems and solutions:"); probs.forEach((p, i) => lines.push(`${i + 1}. ${p.problem}: ${p.solution}`)); }
    lines.push("", `Result code: ${r.code}`);
    copy(lines.join("\n"), "Summary copied");
  });
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { toast("Copy isn't available here"); }
  }

  /* =========================================================
     PDF report
     ========================================================= */
  let downloadsNs = null;
  (async () => {
    try {
      if (window.claude && typeof window.claude.use === "function") downloadsNs = await window.claude.use("downloads");
    } catch (e) { downloadsNs = null; }
  })();
  const framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

  const pdfText = (s) => String(s ?? "")
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-")
    .replace(/…/g, "...").replace(/[·•]/g, "-").replace(/→/g, "->").replace(/✓/g, "")
    .replace(/[^\x20-\x7E\n]/g, "");

  function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  function buildPdf(r) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const W = 210, M = 16, CW = W - M * 2, BOTTOM = 280;
    let y = 0;
    const NAVY = [12, 34, 68], TEAL = [43, 179, 166], INK = [25, 35, 52], MUTED = [100, 114, 138];

    const newPage = () => { doc.addPage(); y = 20; };
    const need = (h) => { if (y + h > BOTTOM) newPage(); };
    const text = (s, opts = {}) => {
      const size = opts.size || 10;
      doc.setFont("helvetica", opts.bold ? "bold" : opts.italic ? "italic" : "normal");
      doc.setFontSize(size);
      doc.setTextColor(...(opts.color || INK));
      const x = opts.x || M;
      const lines = doc.splitTextToSize(pdfText(s), opts.w || CW - (x - M));
      const lh = size * 0.42;
      lines.forEach((ln) => { need(lh + 1); doc.text(ln, x, y); y += lh; });
      y += opts.after ?? 1.5;
    };
    const heading = (s) => {
      need(16);
      y += 4;
      doc.setFillColor(...TEAL); doc.rect(M, y - 4.2, 1.6, 6, "F");
      text(s, { size: 14, bold: true, x: M + 4, after: 3 });
    };

    /* Cover band */
    doc.setFillColor(...NAVY); doc.rect(0, 0, W, 46, "F");
    doc.setFillColor(...TEAL); doc.rect(0, 46, W, 1.6, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(127, 230, 220); doc.text("FBT BPAT  |  FUTURE BUSINESS & TECHNOLOGY", M, 11);
    doc.setTextColor(255, 255, 255); doc.setFontSize(20); doc.text("Aggression Profile Report", M, 21);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10);
    doc.text(pdfText(`Buss-Perry Aggression Questionnaire (29 items)${r.name ? "  |  " + r.name : ""}`), M, 28);
    doc.text(pdfText(`Date: ${new Date(r.date).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}   |   Result code: ${r.code}${r.age ? "   |   Age group: " + r.age : ""}`), M, 35);
    y = 58;

    /* Summary */
    const ov = OVERALL[r.overall];
    const lvColor = { L: [34, 160, 107], M: [214, 140, 30], H: [219, 72, 60] };
    doc.setFillColor(244, 247, 251); doc.roundedRect(M, y - 6, CW, 30, 3, 3, "F");
    doc.setFillColor(...lvColor[r.overall]); doc.roundedRect(M, y - 6, 3, 30, 1.5, 1.5, "F");
    text(ov.title, { size: 15, bold: true, x: M + 7, after: 1 });
    text(ov.text, { size: 9.5, x: M + 7, w: CW - 60, color: MUTED });
    if (r.total != null) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(24); doc.setTextColor(...INK);
      doc.text(String(r.total), W - M - 30, 66, { align: "center" });
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...MUTED);
      doc.text("total out of 145", W - M - 30, 72, { align: "center" });
      doc.text(`average: ${normFor(r.norm).total}`, W - M - 30, 77, { align: "center" });
    }
    y = 94;

    if (r.validity) {
      text(r.validity.ok ? "Response check: passed. Answers were varied, consistent and given at a thoughtful pace." : "Response check: please read before relying on this result.", { size: 9.5, bold: true, color: r.validity.ok ? [22, 120, 80] : [190, 60, 50], after: 1 });
      r.validity.notes.forEach((n) => text("-  " + n, { size: 9, color: MUTED, x: M + 3 }));
    }

    /* Scores */
    heading("Your scores");
    const norm = normFor(r.norm);
    TRAIT_ORDER.forEach((t) => {
      need(22);
      const col = hex(TRAITS[t].color);
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...INK);
      doc.text(TRAITS[t].name, M, y);
      doc.setFillColor(...lvColor[r.levels[t]]);
      doc.roundedRect(W - M - 24, y - 4, 24, 5.6, 2.8, 2.8, "F");
      doc.setFontSize(8.5); doc.setTextColor(255, 255, 255);
      doc.text(LEVEL_NAME[r.levels[t]], W - M - 12, y, { align: "center" });
      y += 3.5;
      const v = traitValue(r, t), nv = pct(t, norm[t]);
      doc.setFillColor(232, 237, 245); doc.roundedRect(M, y, CW, 3.6, 1.8, 1.8, "F");
      doc.setFillColor(...col); doc.roundedRect(M, y, Math.max(3.6, CW * v), 3.6, 1.8, 1.8, "F");
      doc.setDrawColor(...INK); doc.setLineWidth(0.6); doc.line(M + CW * nv, y - 1.2, M + CW * nv, y + 4.8);
      y += 8.5;
      text(r.sums ? `Score ${r.sums[t]} of ${range(t).max}  |  average ${norm[t]}  |  ${LEVEL_TEXT[t][r.levels[t]]}` : LEVEL_TEXT[t][r.levels[t]], { size: 9, color: MUTED, after: 4 });
    });
    text("The black line on each bar marks the average score (Buss & Perry, 1992).", { size: 8, italic: true, color: MUTED, after: 2 });

    /* Problems & solutions */
    const probs = getProblems(r);
    heading(`Problems and solutions (${probs.length})`);
    if (!probs.length) text("You did not strongly agree with any statement. No specific problem areas were found.", { size: 10, color: MUTED });
    probs.forEach((p, i) => {
      need(34);
      const col = hex(TRAITS[p.trait].color);
      const top = y;
      text(`${i + 1}. ${p.problem}`, { size: 11.5, bold: true, x: M + 5, after: 0.5 });
      text(`${TRAITS[p.trait].name}  |  ${p.strong ? "Strong" : "Present"}${p.risk ? "  |  Professional support recommended" : ""}`, { size: 8, color: col, x: M + 5, after: 1.5 });
      if (p.quote) text(`You answered "${p.quote.answer}" to: "${p.quote.text}"`, { size: 8.5, italic: true, color: MUTED, x: M + 5 });
      text(`What it means: ${p.meaning}`, { size: 9.5, x: M + 5 });
      text(`Solution: ${p.solution}`, { size: 9.5, bold: true, x: M + 5, color: [16, 94, 88] });
      text(`Try today: ${p.today}`, { size: 9.5, x: M + 5, after: 4 });
      if (y > top) { doc.setFillColor(...col); doc.rect(M, top - 4, 1.4, y - top - 1, "F"); }
    });

    /* Action plan */
    heading("Your action plan");
    const order = focusOrder(r).filter((t) => r.levels[t] !== "L");
    if (order.length) text(`Focus first on: ${TRAITS[order[0]].name}`, { size: 11, bold: true, after: 2 });
    order.forEach((t) => {
      need(20);
      text(`${TRAITS[t].name} (${LEVEL_NAME[r.levels[t]]})`, { size: 10.5, bold: true, color: hex(TRAITS[t].color), after: 1 });
      STRATEGIES[t][r.levels[t]].forEach((s) => text(`-  ${s}`, { size: 9.5, x: M + 3 }));
      y += 2;
    });
    const strengths = TRAIT_ORDER.filter((t) => r.levels[t] === "L");
    if (strengths.length) text(`Strengths to keep: ${strengths.map((t) => TRAITS[t].name).join(", ")}.`, { size: 9.5, color: MUTED, after: 3 });

    need(14);
    text("7-day starter plan", { size: 11, bold: true, after: 2 });
    const saved = store.get("bpat.plan." + r.id, {});
    buildDays(r).forEach((d, i) => {
      need(10);
      doc.setDrawColor(...MUTED); doc.setLineWidth(0.3); doc.rect(M, y - 3, 3.4, 3.4);
      if (saved[i]) { doc.setFillColor(...TEAL); doc.rect(M + 0.6, y - 2.4, 2.2, 2.2, "F"); }
      text(`Day ${i + 1}: ${d.t}. ${d.d}`, { size: 9.5, x: M + 6, after: 1.8 });
    });
    const goal = store.get("bpat.goal." + r.id, null);
    if (goal && goal.text) {
      need(16); y += 2;
      text("My 30-day goal", { size: 11, bold: true, after: 1 });
      text(`In the next 30 days, I will ${goal.text}${goal.freq ? ", at least " + goal.freq : ""}.`, { size: 10 });
    }

    /* Games */
    const gd = window.BPATGames ? window.BPATGames.stats() : null;
    if (gd && Object.keys(gd.plays).length) {
      heading("Skill games");
      window.BPATGames.GAMES.forEach((g) => {
        if (!gd.plays[g.id]) return;
        text(`${g.title} (${TRAITS[g.trait].name}, ${g.skill.toLowerCase()}): best score ${gd.best[g.id]}, played ${gd.plays[g.id]} time${gd.plays[g.id] > 1 ? "s" : ""}.`, { size: 9.5 });
      });
      const earned = window.BPATGames.BADGES.filter((b) => gd.badges[b.id]).map((b) => b.t);
      if (earned.length) text(`Badges earned: ${earned.join(", ")}.`, { size: 9.5, color: MUTED, after: 2 });
    }

    /* Log */
    const log = store.get("bpat.log", []);
    if (log.length) {
      heading("Recent anger log entries");
      log.slice(0, 10).forEach((e) => {
        need(14);
        text(`${new Date(e.date).toLocaleDateString()}  |  Intensity ${e.int}/10  |  ${e.trig}`, { size: 9.5, bold: true, after: 0.5 });
        const parts = [e.hot && `Hot thought: ${e.hot}`, e.cool && `Cooler thought: ${e.cool}`, e.did && `Did: ${e.did}`].filter(Boolean);
        if (parts.length) text(parts.join("   "), { size: 8.8, color: MUTED, after: 2.5 });
      });
    }

    /* Support */
    heading("Support");
    text("Talk to a psychologist or counsellor if you have hurt someone or come close, if people fear your anger, or if anger or resentment is harming your work, studies or relationships. CBT and anger-management programmes are effective.", { size: 9.5, after: 3 });
    SUPPORT_CONTACTS.forEach((c) => text(`${c.value}  -  ${c.label}`, { size: 9.5, x: M + 3 }));
    y += 3;
    text("This report is for education and self-reflection. It is not a diagnosis and does not replace a qualified professional. If anyone is in danger, call emergency services. Questionnaire: Buss, A. H. & Perry, M. (1992). Journal of Personality and Social Psychology, 63, 452-459.", { size: 8, italic: true, color: MUTED });

    /* Appendix: answers */
    if (r.answers) {
      heading("Appendix: your 29 answers");
      text("Scale: 1 = extremely uncharacteristic of me, 5 = extremely characteristic of me. (R) = reverse-scored.", { size: 8.5, color: MUTED, after: 2 });
      QUESTIONS.forEach((q, i) => {
        need(6);
        doc.setFont("helvetica", "normal"); doc.setFontSize(8.6); doc.setTextColor(...INK);
        doc.text(String(i + 1), M, y);
        const ln = doc.splitTextToSize(pdfText(q.text), 118);
        doc.text(ln, M + 7, y);
        doc.setTextColor(...hex(TRAITS[q.sub].color)); doc.text(TRAITS[q.sub].short, M + 128, y);
        doc.setTextColor(...INK); doc.text(`${r.answers[i]}${q.reverse ? " (R)" : ""}`, M + 152, y);
        doc.setFont("helvetica", "bold"); doc.text(String(r.scores[i]), W - M, y, { align: "right" });
        y += ln.length * 3.7 + 1.4;
      });
      text(`Totals: ${TRAIT_ORDER.map((t) => `${TRAITS[t].name} ${r.sums[t]}/${range(t).max}`).join(", ")}. Overall ${r.total}/145.`, { size: 9, bold: true, after: 2 });
    }

    /* Footer */
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...MUTED);
      doc.text(`FBT BPAT  |  Future Business & Technology  |  ${r.code}`, M, 290);
      doc.text(`Page ${i} of ${n}`, W - M, 290, { align: "right" });
    }
    return doc;
  }

  $("#pdfBtn").addEventListener("click", async () => {
    const status = $("#pdfStatus");
    if (!current) return;
    if (!window.jspdf) { status.textContent = "The PDF tool is still loading. Try again in a moment."; return; }
    const doc = buildPdf(current);
    const filename = `FBT BPAT report ${current.name ? current.name.replace(/[^\w ]/g, "") + " " : ""}${new Date(current.date).toISOString().slice(0, 10)}.pdf`;
    if (downloadsNs) {
      try {
        await downloadsNs.save({ filename, data: doc.output("arraybuffer") });
        status.textContent = "Report saved.";
      } catch (e) {
        status.textContent = e && e.code === "declined" ? "Download cancelled." : "The report couldn't be saved here. Open the page in a browser to download it.";
      }
    } else if (!framed) {
      doc.save(filename);
      status.textContent = "Report downloaded.";
    } else {
      status.textContent = "Downloads aren't available in this view. Open the page directly in a browser to save your report.";
    }
  });

  /* =========================================================
     Tools
     ========================================================= */
  /* Box breathing */
  {
    const btn = $("#bBtn"), dot = $("#bDot"), box = dot.parentElement, label = $("#bLabel"), round = $("#bRound");
    const S = 150, o = -9;
    const corners = [[o, o], [S + o, o], [S + o, S + o], [o, S + o]];
    const phases = ["Breathe in", "Hold", "Breathe out", "Hold"];
    let timer = null, tick = 0;
    const stop = (msg) => {
      clearInterval(timer); timer = null;
      dot.style.transition = "none"; dot.style.left = o + "px"; dot.style.top = o + "px";
      box.classList.remove("grow");
      label.textContent = msg || "Ready"; round.textContent = ""; btn.textContent = "Start";
    };
    const step = () => {
      const phase = Math.floor(tick / 4) % 4, r = Math.floor(tick / 16) + 1;
      if (r > 4) { stop("Well done ✓"); return; }
      if (tick % 4 === 0) {
        const [x, y] = corners[(phase + 1) % 4];
        dot.style.transition = "left 4s linear, top 4s linear";
        dot.style.left = x + "px"; dot.style.top = y + "px";
        if (phase === 0) box.classList.add("grow");
        if (phase === 2) box.classList.remove("grow");
      }
      label.textContent = `${phases[phase]} · ${4 - (tick % 4)}`;
      round.textContent = `Round ${r} of 4`;
      tick++;
    };
    btn.addEventListener("click", () => {
      if (timer) { stop(); return; }
      tick = 0; btn.textContent = "Stop"; step(); timer = setInterval(step, 1000);
    });
  }

  /* Thermometer */
  {
    const rng = $("#tRange");
    const paint = () => {
      const v = +rng.value;
      const z = THERMOMETER.find((z) => v <= z.max);
      $("#tVal").textContent = v; $("#tVal").style.color = z.color;
      $("#tLabel").textContent = z.label; $("#tLabel").style.color = z.color;
      $("#tTip").textContent = z.tip;
    };
    rng.addEventListener("input", paint);
    paint();
  }

  /* Anger log */
  $("#lgInt").addEventListener("input", () => { $("#lgIntVal").textContent = $("#lgInt").value; });
  $("#logForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const trig = $("#lgTrig").value.trim();
    if (!trig) { $("#lgTrig").focus(); toast("Add what triggered it first"); return; }
    const log = store.get("bpat.log", []);
    log.unshift({ id: Date.now(), date: new Date().toISOString(), trig, int: +$("#lgInt").value, hot: $("#lgHot").value.trim(), cool: $("#lgCool").value.trim(), did: $("#lgDid").value.trim() });
    store.set("bpat.log", log.slice(0, 200));
    e.target.reset(); $("#lgIntVal").textContent = "5";
    renderLog();
    toast("Entry saved");
  });
  function renderLog() {
    const log = store.get("bpat.log", []);
    const week = log.filter((e) => Date.now() - new Date(e.date) < 7 * 864e5).length;
    const avg = log.length ? (log.reduce((a, e) => a + e.int, 0) / log.length).toFixed(1) : "–";
    const reframed = log.filter((e) => e.cool).length;
    $("#logSummary").innerHTML = `<div><b>${log.length}</b><span>entries</span></div><div><b>${avg}</b><span>average intensity</span></div><div><b>${week}</b><span>this week · ${reframed} reframed</span></div>`;
    $("#logList").innerHTML = log.length
      ? log.map((e) => {
          const z = THERMOMETER.find((z) => e.int <= z.max);
          return `<li><span class="lg-int" style="background:${z.color}">${e.int}</span><div><strong>${esc(e.trig)}</strong><p>${new Date(e.date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}${e.hot ? ` · Hot: “${esc(e.hot)}”` : ""}${e.cool ? ` · <em>Cooler: “${esc(e.cool)}”</em>` : ""}${e.did ? ` · Did: ${esc(e.did)}` : ""}</p></div><button class="log-del" data-id="${e.id}" aria-label="Delete entry">×</button></li>`;
        }).join("")
      : `<li class="empty" style="display:block"><b>No entries yet</b>Your first entry starts the pattern-finding.</li>`;
    $$(".log-del").forEach((b) => b.addEventListener("click", () => {
      store.set("bpat.log", store.get("bpat.log", []).filter((e) => String(e.id) !== b.dataset.id));
      renderLog();
    }));
  }

  /* =========================================================
     Code lookup
     ========================================================= */
  $("#codeInput").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/[^lmhLMH]/g, "").toUpperCase().slice(0, 5); $("#codeError").textContent = ""; });
  $("#codeForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = $("#codeInput").value.trim().toUpperCase();
    if (!/^[LMH]{5}$/.test(code)) { $("#codeError").textContent = "Use five letters, each L, M or H."; return; }
    const saved = store.get("bpat.current", null);
    current = saved && saved.code === code ? saved : resultFromCode(code);
    go("results");
  });

  /* ---------- Boot ---------- */
  {
    const setNavH = () => document.documentElement.style.setProperty("--navh", $(".nav").offsetHeight + "px");
    new ResizeObserver(setNavH).observe($(".nav"));
    setNavH();
    try {
      const h = window.BPAT3D && window.BPAT3D.hero($("#hero3d"));
      if (h) $(".hero-visual").classList.add("has3d");
    } catch (e) { /* 3D not available: the fallback card stays */ }
    applyTilt(document);
    const qp = new URLSearchParams(location.search).get("code");
    if (qp && /^[LMH]{5}$/i.test(qp)) { current = resultFromCode(qp.toUpperCase()); location.hash = "results"; }
    show(location.hash.slice(1) || "home");
  }
}
