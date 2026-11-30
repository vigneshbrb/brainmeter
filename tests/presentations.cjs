// Preview-mode test of Presentations: create by copying, weekly isolation, history results, CSV export.
// Run: node tests/presentations.cjs
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const DIST = path.join(__dirname, '../dist/brainmeter.html');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const res = []; const check = (n, ok, d) => res.push([ok ? "PASS" : "FAIL", n, d == null ? "" : String(d)]);
  await p.goto('file://' + DIST); await p.waitForTimeout(500);
  // Week 1: answer the quiz correctly
  await p.click('.chip-q >> text=Quick quiz'); await p.waitForTimeout(300);
  await p.click('#tab-join'); await p.waitForTimeout(300);
  await p.click('#btn-skip'); await p.waitForTimeout(300); await p.click('#qz-1'); await p.waitForTimeout(200);
  await p.click('#tab-present'); await p.waitForTimeout(200); await p.click('#tg-end'); await p.waitForTimeout(300);
  // Presentations tab
  await p.click('#tab-history'); await p.waitForTimeout(300);
  check("list shows week 1 as live", /Preview presentation\s*Live/.test(await p.textContent('#hist-list')));
  await p.fill('#np-name', 'Week 2 · AI Quiz'); await p.fill('#np-date', '2026-12-07');
  await p.selectOption('#np-from', { label: 'Copy questions from Preview presentation' });
  await p.click('#np-create'); await p.waitForTimeout(600);
  check("new presentation goes live on Present", (await p.textContent('#stage-top')).includes('Week 2 · AI Quiz'));
  check("questions copied (6)", (await p.$$eval('.chip-q', (e) => e.length)) === 6);
  await p.click('.chip-q >> text=Quick quiz'); await p.waitForTimeout(300); await p.click('#tg-end'); await p.waitForTimeout(300);
  check("week 2 quiz starts with 0 responses", (await p.textContent('#c-resp')) === "0", await p.textContent('#c-resp'));
  await p.click('#tab-history'); await p.waitForTimeout(400);
  const listTxt = await p.textContent('#hist-list');
  check("history lists both weeks, newest first", listTxt.indexOf('Week 2') < listTxt.indexOf('Preview presentation'), listTxt);
  check("week 1 keeps its player", /Preview presentation.*1 player/.test(listTxt));
  check("week 2 has 0 players", /Week 2 · AI Quiz.*0 players/.test(listTxt));
  // Week 1 results
  await p.click('.qitem:has-text("Preview presentation") >> text=Results'); await p.waitForTimeout(400);
  const det = await p.textContent('#hist-detail');
  check("week 1 results show leaderboard row", /1Shown in the live artifact—1\/1\d+/.test(det.replace(/\s/g, "")) || det.includes('1/1'), det.slice(0, 200));
  check("week 1 quiz result with tick", (await p.$$eval('#hist-detail .tick', (e) => e.length)) === 1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btn-csv')]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  check("CSV filename", dl.suggestedFilename().startsWith('brainmeter-preview-presentation-'), dl.suggestedFilename());
  check("CSV has leaderboard + results", csv.includes('Rank,Name,Nickname,Correct,Answered,Points') && csv.includes('Mercury,1,100%,Yes'), csv.split('\r\n').slice(0, 12).join(' | '));
  await p.screenshot({ path: path.join(require('os').tmpdir(), 'bm-history.png'), fullPage: true });
  // Rename
  await p.fill('#hd-name', 'Week 1 · Kickoff'); await p.click('#hist-detail >> text=Rename'); await p.waitForTimeout(400);
  check("rename updates list", (await p.textContent('#hist-list')).includes('Week 1 · Kickoff'));
  // Switch live back
  await p.click('.qitem:has-text("Week 1 · Kickoff") >> text=Make live'); await p.click('#hist-list >> text=Go live'); await p.waitForTimeout(500);
  check("make live switches stage", (await p.textContent('#stage-top')).includes('Week 1 · Kickoff'));
  check("no page errors", !errs.length, errs.join(" | "));
  res.forEach((r) => console.log(r.join("  ")));
  await b.close();
})();
