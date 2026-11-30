// Mock live session: 50 players answer the 10 AI quiz questions (tests/ai-quiz.json) against the built page
// with a fake db/user/room backend; checks scoring, leaderboard, Winners panel and phones. Run: node tests/mock50.cjs
const { chromium } = require('playwright');
const path = require('path');
const SP = process.argv[2] || require('os').tmpdir(), DIST = process.argv[3] || path.join(__dirname, '../dist/brainmeter.html');
const QS = require(path.join(__dirname, 'ai-quiz.json'));
// Deterministic RNG
let seed = 42; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const NICKS = ["PromptQueen","GPTeaTime","NeuralNed","Captain Token","404 Brain Not Found","Overfit Olivia","Hallucination Hal","Sydney's Ex","Glue Pizza Fan","StrawbeRRRy","Byte Me","Deep Fried Learning","Clippy Returns","LLaMA Drama","TensorTina","<img src=x onerror=alert(1)>","A very very long nickname that exceeds limits","🤖 Robo Rita","Gradient Gary","Token Ring"];
const users = [];
for (let i = 1; i <= 50; i++) {
  const id = "u_mock" + String(i).padStart(18, "0");
  const skill = 0.25 + rnd() * 0.7, speed = 0.1 + rnd() * 0.85;
  const nick = rnd() < 0.7 ? NICKS[(i - 1) % NICKS.length] + (i > 20 ? " " + i : "") : null;
  const answers = {};
  QS.forEach((q, k) => {
    if (i % 17 === 0 && k % 3 === 0) return;              // a few players miss some questions
    const ok = rnd() < skill;
    const v = ok ? q.correct : (q.correct + 1 + Math.floor(rnd() * 3)) % 4;
    let ms = Math.round(q.limit * 1000 * Math.min(1, speed * (0.5 + rnd())));
    if (i === 50 && k === 0) ms = q.limit * 1000 + 5000;  // one late tamper attempt: must score 0
    answers[q.id] = { v, round: 1, at: Date.now(), ms };
  });
  users.push({ id, real: "Mock User " + String(i).padStart(2, "0"), doc: Object.assign({ answers, asks: {}, votes: {}, at: Date.now() }, nick ? { name: nick } : {}) });
}
// Independent expected leaderboard
const pts = (q, a) => { if (!a || a.v !== q.correct) return 0; const lim = q.limit * 1000; if (a.ms > lim + 1000) return 0; return Math.round(1000 - 500 * Math.min(Math.max(a.ms, 0), lim) / lim); };
const exp = users.map((u) => { let p = 0, ms = 0, c = 0; QS.forEach((q) => { const a = u.doc.answers[q.id]; const x = pts(q, a); if (x) { p += x; ms += a.ms; c++; } }); return { id: u.id, p, ms, c, nick: u.doc.name ? u.doc.name.slice(0, 24).replace(/\s+/g, " ").trim() : "Anonymous player", real: u.real }; })
  .sort((a, b) => b.p - a.p || a.ms - b.ms);
const questions = [
  ...QS.map((q, k) => ({ id: q.id, type: "quiz", prompt: q.prompt, options: q.options, scale: null, quiz: { correct: q.correct, limit: q.limit }, order: 10 + k, round: 1 })),
  { id: "aiboard", type: "leaderboard", prompt: "AI Quiz Leaderboard", options: [], scale: null, quiz: null, order: 20, round: 1 }
];

function initMock(cfg) {
  const st = { docs: { "meta/session": { title: "AI Quiz", activeId: null, locked: false, hidden: false, showResults: true } }, subs: [] };
  cfg.questions.forEach((q) => { const b = Object.assign({}, q); delete b.id; st.docs["questions/" + q.id] = b; });
  const coll = (c) => Object.keys(st.docs).filter((k) => k.startsWith(c + "/") && k.split("/").length === 2).map((k) => ({ id: k.split("/")[1], data: () => JSON.parse(JSON.stringify(st.docs[k])) }));
  const fire = () => st.subs.forEach((s) => s());
  window.__mock = { push: (id, doc) => { st.docs["responses/" + id] = doc; fire(); }, st, alerts: 0 };
  window.alert = () => { window.__mock.alerts++; };
  const db = {
    doc: (p) => ({
      onSnapshot: (cb) => { const f = () => cb({ exists: !!st.docs[p], data: () => JSON.parse(JSON.stringify(st.docs[p] || {})) }); st.subs.push(f); setTimeout(f, 0); return () => {}; },
      set: async (d) => { st.docs[p] = JSON.parse(JSON.stringify(d)); setTimeout(fire, 5); },
      delete: async () => { delete st.docs[p]; setTimeout(fire, 5); }
    }),
    collection: (c) => {
      const q = { orderBy: () => q, limit: () => q, onSnapshot: (cb) => { const f = () => { let docs = coll(c); if (c === "questions") docs.sort((a, b) => a.data().order - b.data().order); cb({ docs }); }; st.subs.push(f); setTimeout(f, 0); return () => {}; } };
      return q;
    }
  };
  const user = { id: async () => cfg.uid, canEdit: async () => cfg.canEdit, profiles: async (ids) => Object.fromEntries((Array.isArray(ids) ? ids : [ids]).map((i) => [i, { id: i, name: cfg.real[i] || "" }])) };
  const room = { presence: async () => {}, onPeers: (cb) => { setTimeout(() => cb({ peers: Array.from({ length: 51 }, () => ({ kind: "viewer" })) }), 0); return () => {}; }, on: () => () => {}, emit: async () => {} };
  window.claude = { use: async (n) => (n === "db" ? db : n === "user" ? user : n === "room" ? room : null) };
}

(async () => {
  const b = await chromium.launch();
  const real = Object.fromEntries(users.map((u) => [u.id, u.real]));
  const results = []; const check = (name, ok, detail) => results.push([ok ? "PASS" : "FAIL", name, detail || ""]);
  // ---------- Presenter ----------
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(initMock, { questions, uid: "u_presenter0000000000000", canEdit: true, real });
  await p.goto('file://' + DIST + '#present'); await p.waitForTimeout(600);
  check("10 quizzes + leaderboard in run of show", (await p.$$eval('.chip-q', (e) => e.length)) === 11);
  // Q1 live: answers stream in during the countdown
  await p.click('.chip-q >> nth=0'); await p.waitForTimeout(400);
  check("countdown visible", !!(await p.$('.quiz-live')));
  for (let i = 0; i < 50; i += 5) { await p.evaluate((batch) => batch.forEach(([id, d]) => window.__mock.push(id, d)), users.slice(i, i + 5).map((u) => [u.id, u.doc])); await p.waitForTimeout(150); }
  await p.waitForTimeout(300);
  const q1n = users.filter((u) => u.doc.answers[QS[0].id]).length; // players 17 and 34 skip Q1 on purpose
  check("response counter counts every live answer", (await p.textContent('#c-resp')) === String(q1n), await p.textContent('#c-resp') + "/" + q1n);
  check("options hidden from stage until reveal", !(await p.$('.bars')));
  await p.click('#tg-end'); await p.waitForTimeout(800);
  const pcts = await p.$$eval('.bar-val', (e) => e.map((x) => x.textContent));
  const q1 = QS[0]; const cnt = [0, 0, 0, 0]; users.forEach((u) => { const a = u.doc.answers[q1.id]; if (a) cnt[a.v]++; });
  const n1 = cnt.reduce((a, c) => a + c, 0);
  check("Q1 reveal percentages match", JSON.stringify(pcts) === JSON.stringify(cnt.map((c) => Math.round(c / n1 * 100) + "%")), pcts.join(" "));
  check("correct answer ticked", (await p.$$eval('.bar-row.lead .tick', (e) => e.length)) === 1);
  await p.screenshot({ path: SP + '/m1-reveal.png' });
  // Leaderboard slide
  await p.click('.chip-q >> nth=10'); await p.waitForTimeout(900);
  const stage = await p.$$eval('.lb-row', (rows) => rows.map((r) => [r.querySelector('.lb-rank').textContent, r.querySelector('.lb-name').textContent, r.querySelector('.lb-pts').textContent]));
  const expTop = exp.slice(0, 10).map((e) => [e.nick, e.p.toLocaleString()]);
  check("stage shows top 10", stage.length === 10, stage.length);
  check("stage order + points match independent scoring", JSON.stringify(stage.map((r) => [r[1], r[2]])) === JSON.stringify(expTop), JSON.stringify(stage.slice(0, 3)));
  check("players counter = 50", (await p.textContent('#c-resp')) === "50");
  await p.waitForTimeout(300);
  const win = await p.$$eval('#winners tbody tr', (rows) => rows.map((r) => [...r.children].map((c) => c.textContent)));
  check("winners panel lists 20", win.length === 20, win.length);
  check("winners real names match ranking", JSON.stringify(win.map((r) => r[1])) === JSON.stringify(exp.slice(0, 20).map((e) => e.real)), JSON.stringify(win.slice(0, 3)));
  const late = exp.find((e) => e.id === users[49].id);
  check("late answer (tamper) scored 0 for Q1", pts(QS[0], users[49].doc.answers[QS[0].id]) === 0 && late !== undefined);
  check("no script injection from nicknames", (await p.evaluate(() => window.__mock.alerts)) === 0 && !(await p.$('.lb-name img')));
  await p.screenshot({ path: SP + '/m2-board.png', fullPage: true });
  // ---------- 3 audience phones ----------
  for (const idx of [0, 24, 49]) {
    const u = users[idx], ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const ph = await ctx.newPage();
    ph.on('pageerror', (e) => errs.push(e.message));
    await ph.addInitScript(initMock, { questions, uid: u.id, canEdit: false, real });
    await ph.goto('file://' + DIST); await ph.waitForTimeout(300);
    await ph.evaluate((all) => { all.forEach(([id, d]) => window.__mock.push(id, d)); const s = window.__mock.st.docs["meta/session"]; s.activeId = "aiboard"; window.__mock.push("__tick", {}); }, users.map((x) => [x.id, x.doc]));
    await ph.waitForTimeout(600);
    const rank = exp.findIndex((e) => e.id === u.id);
    const r = exp[rank]; const expRank = exp.findIndex((e) => e.p === r.p) + 1;
    const t = await ph.textContent('#st-title');
    check(`phone of player ${idx + 1} shows own rank`, t === `You're #${expRank} of 50`, t);
    check(`phone of player ${idx + 1} hides real names`, !(await ph.textContent('body')).includes("Mock User"));
    if (idx === 24) await ph.screenshot({ path: SP + '/m3-phone.png' });
    await ctx.close();
  }
  check("no page errors", errs.length === 0, errs.join(" | "));
  results.forEach((r) => console.log(r.join("  ")));
  console.log("\nExpected top 5:", exp.slice(0, 5).map((e) => `${e.nick} (${e.real}) ${e.p}`).join(" | "));
  console.log("Score spread:", exp[0].p, "→", exp[49].p, "| no-nickname players:", users.filter((u) => !u.doc.name).length);
  await b.close();
})();
