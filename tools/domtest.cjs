// DOM and accessibility test. Usage: node tools/domtest.cjs <path-to-site/public>
// Needs jsdom and axe-core (npm install jsdom axe-core in a scratch folder; set NODE_PATH to its node_modules).
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const pub = process.argv[2];
const html = fs.readFileSync(path.join(pub, "index.html"), "utf8").replace('<script src="app.js"></script>', "");
const vc = new (require("jsdom").VirtualConsole)(); vc.on("jsdomError", e => { if (!/getContext/.test(e.message)) console.error(e.message); });
const dom = new JSDOM(html, { url: "https://x.test/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window; const errs = []; const fails = [];
w.addEventListener("error", e => errs.push(String(e.error && e.error.stack || e.message)));
w.matchMedia = q => ({ matches: /no-preference/.test(q), media: q, addEventListener() {}, removeEventListener() {} });
w.fetch = u => Promise.resolve({ json: () => Promise.resolve(JSON.parse(fs.readFileSync(path.join(pub, u), "utf8"))) });
w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event("close")); };
w.Element.prototype.scrollIntoView = function () {};
w.scrollTo = () => {};
w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
Object.defineProperty(w.navigator, "clipboard", { value: { writeText: t => { w.__copied = t; return Promise.resolve(); } } });
if (!w.CSS) w.CSS = {}; w.CSS.escape = s => String(s).replace(/["\\]/g, "\\$&");
try { w.eval(fs.readFileSync(path.join(pub, "app.js"), "utf8")); } catch (e) { errs.push(e.stack); }
w.eval(fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"));
const tick = (ms = 30) => new Promise(r => setTimeout(r, ms));
const d = w.document;
const log = (...a) => console.log(...a);
const expect = (cond, msg) => { if (!cond) fails.push(msg); log((cond ? "ok   " : "FAIL ") + msg); };
const nav = async h => { w.location.hash = h; await tick(); };
async function axe(label) {
  const r = await w.axe.run(d, { rules: { "color-contrast": { enabled: false } } });
  const v = r.violations.map(x => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map(n => n.target.join(" ")).join(" | ")}`);
  expect(v.length === 0, `axe ${label}: ${v.length ? v.join("; ") : "no violations"}`);
}

(async () => {
  await tick(80);
  // Start
  expect(d.querySelector("h1").textContent.includes("Free AI"), "start: headline renders");
  expect(d.querySelectorAll(".stat").length === 6, "start: six stats");
  expect(d.querySelectorAll(".tiles .tile").length === 11, "start: eleven job tiles");
  const stop = d.querySelectorAll(".flow .stop")[1]; stop.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  expect(d.querySelector("#flow-detail").textContent.includes("Gateway"), "start: flow stop reveals its explanation");
  stop.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  expect(d.querySelector('.nav a[aria-current="page"]').dataset.view === "start", "start: nav marks the current view");
  await axe("start");

  // Machines
  await nav("#/machines");
  expect(d.querySelectorAll("#m-grid .mcard").length === 12, "machines: 12 cards");
  const q = d.querySelector("#m-q"); q.value = "whisper"; q.dispatchEvent(new w.Event("input"));
  expect(d.querySelectorAll("#m-grid .mcard").length === 2, "machines: search 'whisper' finds 2");
  q.value = ""; q.dispatchEvent(new w.Event("input"));
  d.querySelector('button[data-cap="video"]').click();
  expect(d.querySelectorAll("#m-grid .mcard").length === 2, "machines: video filter finds 2");
  d.querySelector('button[data-cap="all"]').click();
  const onlineBtn = [...d.querySelectorAll(".toolbar button.chip")].find(b => b.textContent.includes("Online"));
  onlineBtn.click(); expect(d.querySelectorAll("#m-grid .mcard").length === 10, "machines: online filter finds 10"); onlineBtn.click();
  const sort = d.querySelector("#m-sort"); sort.value = "memory"; sort.dispatchEvent(new w.Event("change"));
  expect(d.querySelector("#m-grid .mcard h3").textContent === "warden", "machines: memory sort puts warden first");
  const cmp = [...d.querySelectorAll("#m-grid .mcard button")].filter(b => b.textContent === "Compare");
  cmp[0].click(); [...d.querySelectorAll("#m-grid .mcard button")].filter(b => b.textContent === "Compare")[0].click();
  const tray = d.querySelector(".tray"); expect(!tray.hidden && tray.textContent.includes("2 machines"), "machines: compare tray shows 2");
  [...tray.querySelectorAll("button")].find(b => b.textContent === "Compare").click();
  expect(d.querySelector("#sheet").open && d.querySelectorAll("#sheet-body tbody tr").length === 14, "machines: compare sheet with 14 rows");
  expect(d.querySelector("#sheet-body table.cmp").getAttribute("role") === "table" && d.querySelector("#sheet-body table.cmp").style.getPropertyValue("--n") === "2", "machines: compare table keeps table roles and knows its column count");
  await axe("machines + compare sheet");
  d.querySelector("#sheet").close();
  [...d.querySelectorAll("#m-grid .mcard button")].find(b => b.textContent === "Details").click(); await tick();
  expect(d.querySelector("#sheet").open && d.querySelector("#sheet-title").textContent === "warden", "machines: details sheet opens for warden");
  expect(w.location.hash.includes("box=warden"), "machines: details deep link in address");
  [...d.querySelectorAll("#sheet-body button")].find(b => b.textContent.includes("Copy")).click(); await tick();
  expect(w.__copied === "https://warden.communitytokens.org/v1", "machines: copy API address");
  await axe("machine details sheet");
  d.querySelector("#sheet").close(); await tick();
  expect(!w.location.hash.includes("box="), "machines: closing the sheet clears the deep link");
  expect(d.querySelectorAll("table").length >= 1, "machines: models table");
  // Regression checks for the faults found in the live visual check of 19 Dec 2026
  const nullBoxes = [];
  for (const id of [...d.querySelectorAll("#m-grid .mcard")].map(c => c.querySelector("h3").textContent)) {
    const btn = d.querySelector(`[aria-label="Details for ${id}"]`); if (!btn) continue;
    btn.click(); await tick();
    const walker = d.createTreeWalker(d.querySelector("#sheet-body"), w.NodeFilter.SHOW_TEXT); let n, bad = false;
    while ((n = walker.nextNode())) if (/\b(null|undefined|NaN)\b/.test(n.textContent)) bad = true;
    if (bad) nullBoxes.push(id);
    d.querySelector("#sheet").close(); await tick();
  }
  expect(nullBoxes.length === 0, `machines: no "null", "undefined" or "NaN" in any details sheet${nullBoxes.length ? " (found in " + nullBoxes.join(", ") + ")" : ""}`);
  [...d.querySelectorAll(".tray button")].find(b => b.textContent === "Clear").click(); await tick();
  expect(d.querySelector(".tray").hidden, "machines: compare tray hidden with 0 picked");

  // Deep link to a machine
  await nav("#/start"); await nav("#/machines?box=kk-m2");
  expect(d.querySelector("#sheet").open && d.querySelector("#sheet-title").textContent === "M2", "deep link opens M2");
  expect(d.querySelector("#sheet-body").textContent.includes("Last seen 2026-12-17 00:15:27"), "M2 sheet shows last seen");
  d.querySelector("#sheet").close();

  // Workbench
  await nav("#/workbench");
  expect(d.querySelectorAll(".tiles .tile").length === 11 && !d.querySelector("#wb-panel"), "workbench: step 1 only");
  await axe("workbench step 1");
  d.querySelector('[data-key="job-images"]').click(); await tick();
  expect(d.querySelectorAll('input[name="wb-box"]').length === 2, "workbench images: 2 machines");
  expect(d.querySelector('input[name="wb-box"]:checked').value === "kk-macbook", "workbench images: kk-macbook picked first");
  expect(d.activeElement && d.activeElement.dataset.key === "job-images", "workbench: focus returns to the chosen tile");
  expect(d.querySelector("#wb-panel pre").textContent.includes("https://kk-macbook.communitytokens.org/v1/images/generations"), "workbench images: PowerShell request to kk-macbook");
  const tabs = [...d.querySelectorAll('[role="tab"]')];
  tabs[1].click(); expect(d.querySelector("#wb-panel pre").textContent.startsWith("read -rsp"), "workbench: macOS tab");
  tabs[1].dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  tabs[1].focus(); tabs[1].dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  expect(d.querySelector('[role="tab"][aria-selected="true"]').textContent === "Python", "workbench: arrow key moves to Python tab");
  await axe("workbench images");
  await nav("#/workbench?job=chat&box=apr&lang=powershell");
  const pr = d.querySelector("#wb-prompt"); pr.value = "It's a test"; pr.dispatchEvent(new w.Event("input")); await tick(200);
  const ps = d.querySelector("#wb-panel pre").textContent;
  expect(ps.includes("content = 'It''s a test'") && ps.includes("apr.communitytokens.org/v1/chat/completions"), "workbench chat: PowerShell quoting and address");
  await nav("#/workbench?job=chat&box=apr&lang=curl"); const pr2 = d.querySelector("#wb-prompt"); pr2.value = "It's"; pr2.dispatchEvent(new w.Event("input")); await tick(200);
  expect(d.querySelector("#wb-panel pre").textContent.includes(`'\\''`), "workbench chat: shell quoting");
  await nav("#/workbench?job=transcribe");
  expect(d.querySelector('input[name="wb-box"]:checked').value === "transcription", "workbench transcribe: online whisper box first");
  expect(d.querySelector("#wb-panel pre").textContent.includes('curl.exe -sS "https://transcription.communitytokens.org/v1/audio/transcriptions"'), "workbench transcribe: curl.exe request");
  await nav("#/workbench?job=long");
  expect([...d.querySelectorAll('input[name="wb-box"]')].map(i => i.value).join(",") === "warden,sev,dread-pirate-roberts,sev-mac-mini,athena-mac-mini", "workbench long: ordered by context");
  await nav("#/workbench?job=video"); expect(!d.querySelector("#wb-panel") && d.body.textContent.includes("does not guess one"), "workbench video: no invented API");
  await nav("#/workbench?job=private"); expect(d.querySelectorAll('input[name="wb-box"]').length === 0 && d.body.textContent.includes("BrowserNode"), "workbench private: no machine, BrowserNode route");
  await nav("#/workbench?job=tools&lang=agent");
  expect(d.querySelector("#wb-panel pre").textContent.includes("CT_KEY") && d.querySelector("#wb-panel pre").textContent.includes("sev.communitytokens.org"), "workbench agent prompt");
  [...d.querySelectorAll("button")].find(b => b.textContent === "Save this job").click(); await tick();
  expect(d.querySelectorAll("#plan .plan li").length === 1, "workbench: saved to plan");
  [...d.querySelectorAll("#plan button")].find(b => b.textContent.includes("Copy as text")).click(); await tick();
  expect(w.__copied.includes("Let a model use tools") && w.__copied.includes("Sev's MacBook"), "workbench: plan copies as text");
  expect(JSON.parse(w.localStorage.getItem("ctw-plan")).length === 1, "workbench: plan stored locally");
  await nav("#/workbench?box=krugpalace");
  expect(d.body.textContent.includes("You picked RTX 3090") && d.querySelectorAll(".tile .small").length === 4, "workbench: machine-first marks 4 jobs for RTX 3090");
  await axe("workbench machine-first");

  // Share
  await nav("#/share");
  expect(d.querySelectorAll(".seg button").length === 6, "share: memory picker");
  [...d.querySelectorAll(".seg button")].find(b => b.textContent === "8 GB").click();
  expect(d.querySelector('[aria-live="polite"] .grid').children.length === 2, "share: 8 GB shows 2 machines");
  const name = d.querySelector("#box-name");
  name.value = "sev"; name.dispatchEvent(new w.Event("input")); expect(d.querySelector("#box-name-out").textContent.includes("already"), "share: taken name flagged");
  name.value = "My Box"; name.dispatchEvent(new w.Event("input")); expect(d.querySelector("#box-name-out").className === "invalid", "share: bad name flagged");
  name.value = "nanaimo-node"; name.dispatchEvent(new w.Event("input")); expect(d.querySelector("#box-name-out").className === "valid", "share: good name accepted");
  const place = d.querySelector("#box-place"); place.value = "Montréal"; place.dispatchEvent(new w.Event("input")); expect(d.querySelector("#box-place-out").className === "valid", "share: accented city accepted");
  const mail = [...d.querySelectorAll("a")].find(a => a.textContent === "Open in my email app");
  expect(decodeURIComponent(mail.href).includes("Box name I would like: nanaimo-node"), "share: invite email carries the box name");
  [...d.querySelectorAll('[role="tab"]')].find(t => t.textContent.startsWith("Windows")).click();
  expect(d.querySelector("#plat-panel pre").textContent.includes("ct-agent-windows-$arch.exe"), "share: Windows steps");
  expect(d.querySelectorAll(".ladder .rung").length === 6, "share: badge ladder has 6 rungs");
  expect(/days? left|closed/.test(d.body.textContent), "share: Genesis deadline line");
  await axe("share");

  // Learn
  await nav("#/learn");
  expect(d.querySelectorAll(".pattern").length === 12, "learn: 12 patterns");
  expect(d.querySelectorAll(".sysmap .node").length === 9, "learn: 9 map nodes");
  d.querySelectorAll(".sysmap .node")[1].dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  expect([...d.querySelectorAll(".callout")].some(c => c.textContent.startsWith("Gateway.")), "learn: map node explains itself");
  const gq = d.querySelector('input[aria-label="Find a term in the glossary"]'); gq.value = "loopback"; gq.dispatchEvent(new w.Event("input"));
  expect(d.querySelectorAll(".gloss > div").length >= 1, "learn: glossary search");
  await nav("#/learn?s=rules"); expect(d.activeElement && d.activeElement.textContent === "Rules and numbers", "learn: section link moves focus");
  await axe("learn");

  // Theme
  d.querySelector("#theme").click(); expect(d.documentElement.dataset.theme === "light", "theme: light");
  d.querySelector("#theme").click(); expect(d.documentElement.dataset.theme === "dark", "theme: dark");
  d.querySelector("#theme").click(); expect(!d.documentElement.dataset.theme, "theme: back to system");

  // Links: every external link opens safely
  await nav("#/learn");
  const ext = [...d.querySelectorAll('a[target="_blank"]')];
  expect(ext.every(a => a.rel.includes("noopener") && a.href.startsWith("https://")), `links: ${ext.length} external links use https and noopener`);
  expect(errs.length === 0, "no script errors" + (errs.length ? ": " + errs.join(" | ") : ""));
  await nav("#/learn");
  const before = w.location.hash; d.querySelector(".skip").click(); await tick();
  expect(w.location.hash === before && d.activeElement === d.querySelector("#main"), "skip link keeps the page and focuses the main area");
  await nav("#/share?mem=8");
  expect(d.querySelector("#share-steps").textContent.includes("memory picker above"), "share: step 1 points to the picker above");
  const css = fs.readFileSync(path.join(pub, "app.css"), "utf8");
  expect(/\[hidden\]\s*\{\s*display:\s*none\s*!important/.test(css), "css: hidden attribute always hides");
  expect(css.includes("html:has(.subnav)") && css.includes("html:has(.tray:not([hidden]))"), "css: scroll room for section bar and compare bar");
  // Regression checks for the five layout issues found in the recheck of 19 Dec 2026
  await nav("#/learn");
  expect(d.querySelectorAll(".maplist .mapitem").length === 9, "learn: phone list of the map has 9 parts");
  d.querySelectorAll(".maplist .mapitem")[1].click(); await tick();
  const mi = d.querySelectorAll(".maplist .mapitem")[1], mb = d.getElementById(mi.getAttribute("aria-controls"));
  expect(mi.getAttribute("aria-expanded") === "true" && mb && !mb.hidden && mi.parentElement.contains(mb), "learn: tapping a part in the phone list opens its explanation right under it");
  mi.click(); await tick(); expect(mb.hidden && mi.getAttribute("aria-expanded") === "false", "learn: tapping it again closes it");
  await nav("#/machines");
  expect(d.querySelector("table.stack") && [...d.querySelectorAll("table.stack td")].every(td => td.dataset.label), "machines: models table cells carry labels for the phone layout");
  expect(css.includes(".facts dd { margin: 0; font-weight: 650; font-variant-numeric: tabular-nums; overflow-wrap: break-word;") && css.includes(".tablewrap table.cmp tbody th:first-child { grid-column: 1 / -1; width: auto;"), "css: chip names and compare labels do not break inside words");
  expect(css.includes(".facts { display: flex; flex-wrap: wrap;") && css.includes(".facts > div { flex: 1 1 auto; }"), "css: machine card facts fill their rows with no empty gap");
  expect(fs.readFileSync(path.join(pub, "app.js"), "utf8").includes("keepClear(b.parentElement)"), "learn: opening a part on a phone keeps it clear of the bottom bar");
  expect(/\.g3 \{ grid-template-columns: repeat\(auto-fit/.test(css) && css.includes(".card > .btn { white-space: nowrap; }"), "css: three cards share a row and card buttons stay on one line");
  expect(css.includes("grid-template-columns: repeat(var(--n, 2), minmax(0, 1fr))") && !/table\.cmp[^}]*overflow-wrap: anywhere/.test(css), "css: phone compare table stacks labels and does not break inside words");
  expect(css.includes(".tray .btnrow { flex-wrap: nowrap;"), "css: compare bar buttons stay on one row");
  expect(css.includes(".flow.vertical { max-width: 400px; }"), "css: start drawing switches to the tall layout below 900 px");
  console.log(`\n${fails.length ? fails.length + " FAILED" : "ALL PASSED"}`);
  process.exit(fails.length ? 1 : 0);
})();
