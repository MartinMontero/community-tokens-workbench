/* Community Tokens Workbench. No framework, no network calls beyond this site's own data files. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SVGNS = "http://www.w3.org/2000/svg";
  const CT = "https://communitytokens.org";

  // Element builder: h("div", {class: "x", onclick: fn}, "text", child)
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    setAttrs(el, attrs);
    append(el, kids);
    return el;
  }
  function s(tag, attrs, ...kids) {
    const el = document.createElementNS(SVGNS, tag);
    setAttrs(el, attrs);
    append(el, kids);
    return el;
  }
  function setAttrs(el, attrs) {
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "text") el.textContent = v;
      else el.setAttribute(k, v === true ? "" : String(v));
    }
  }
  function append(el, kids) {
    for (const k of kids.flat(Infinity)) {
      if (k == null || k === false) continue;
      el.append(k instanceof Node ? k : document.createTextNode(String(k)));
    }
  }
  const icon = (id, cls) => { const sv = s("svg", { "aria-hidden": "true", class: cls }); sv.append(s("use", { href: "#i-" + id })); return sv; };
  const ext = (href, label, cls) => h("a", { href, class: cls, target: "_blank", rel: "noopener" }, label, h("span", { class: "sr-only" }, " (opens in a new tab)"));
  const fmt = n => (n == null ? "–" : Number(n).toLocaleString("en-CA"));
  const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

  let D, G; // network data, guide content
  const state = { compare: new Set(), plan: loadPlan() };

  /* ---------- Shared labels ---------- */
  const CAPS = {
    text: "Text chat", images: "Images", speech: "Speech", transcription: "Transcription", video: "Video", tools: "Tools"
  };
  const capChip = c => h("span", { class: "chip k-" + c }, h("span", { class: "dot", "aria-hidden": "true" }), CAPS[c]);
  function boxCaps(b) { const c = [...b.caps]; if ((b.capsListed || "").includes("tools")) c.push("tools"); return c; }
  function shortChip(c) {
    return c.replace(/\(R\)|\(TM\)/g, "").replace(/\s+CPU/, "").replace(/\s*@\s*[\d.]+GHz/, "").replace(/\d+(st|nd|rd|th) Gen\s+/, "").replace(/\s+/g, " ").trim();
  }
  const boxById = id => D.boxes.find(b => b.id === id);
  const statusPill = b => b.status === "online"
    ? h("span", { class: "status on" }, icon("on"), "Online when read")
    : h("span", { class: "status off" }, icon("off"), "Offline when read");
  const usedCalls = b => b.consumerCalls ?? b.calls;
  const vouchesGiven = id => D.boxes.filter(b => b.vouchedBy.includes(id)).length;
  function bestContext(b) {
    const served = b.models.filter(m => m.context && m.contextKind === "served").map(m => m.context);
    const max = b.models.filter(m => m.context && m.contextKind !== "served").map(m => m.context);
    return { served: served.length ? Math.max(...served) : null, max: max.length ? Math.max(...max) : null };
  }
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); }
  async function copy(text, what) {
    try { await navigator.clipboard.writeText(text); toast(`${what} copied`); }
    catch { toast("Copy did not work here. Select the text and copy it."); }
  }
  const copyBtn = (text, what, label = "Copy") => h("button", { type: "button", class: "btn copy", onclick: () => copy(typeof text === "function" ? text() : text, what) }, icon("copy"), label);
  function codeBlock(text, what) {
    const pre = h("pre", { class: "code", tabindex: "0" }, h("code", {}, text));
    return h("div", { class: "codewrap" }, copyBtn(() => pre.textContent, what), pre);
  }
  const inferred = (label = "Our reading") => h("span", { class: "tag", title: "Inferred by this guide, not stated on the source pages" }, label);

  /* ---------- Theme ---------- */
  const THEMES = ["system", "light", "dark"];
  function applyTheme(t) {
    if (t === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", t);
    const b = $("#theme"); b.setAttribute("aria-label", t === "system" ? "Theme: match system. Change theme" : `Theme: ${t}. Change theme`);
    b.title = b.getAttribute("aria-label");
  }
  function initTheme() {
    let t = "system"; try { t = localStorage.getItem("ctw-theme") || "system"; } catch {}
    applyTheme(t);
    $("#theme").addEventListener("click", () => {
      t = THEMES[(THEMES.indexOf(t) + 1) % THEMES.length];
      try { localStorage.setItem("ctw-theme", t); } catch {}
      applyTheme(t); toast(t === "system" ? "Theme matches your system" : `${t[0].toUpperCase()}${t.slice(1)} theme`);
    });
  }

  /* ---------- Plan storage ---------- */
  function loadPlan() { try { return JSON.parse(localStorage.getItem("ctw-plan") || "[]"); } catch { return []; } }
  function savePlan() { try { localStorage.setItem("ctw-plan", JSON.stringify(state.plan)); } catch {} }

  /* ---------- Router ---------- */
  function parse() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [view, qs] = raw.split("?");
    return { view: view || "start", q: new URLSearchParams(qs || "") };
  }
  const go = (view, params) => { const qs = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== "")).toString() : ""; location.hash = `#/${view}${qs ? "?" + qs : ""}`; };
  const VIEWS = { start: renderStart, machines: renderMachines, workbench: renderWorkbench, share: renderShare, learn: renderLearn };
  const TITLES = { start: "Start", machines: "Machines", workbench: "Workbench", share: "Share your computer", learn: "Learn" };
  let lastView = null, pendingFocus = null;
  // Keep the focused element clear of the sticky top bar, section bar, compare bar and bottom navigation.
  function keepFocusClear(e) {
    const el = e.target;
    if (!(el instanceof Element) || el.closest("#sheet, .appbar, .nav, .tray, .subnav, .skip") || el.id === "main") return;
    keepClear(el);
  }
  function keepClear(el) {
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect(); if (!r.height) return;
      let top = 0, bottom = innerHeight;
      for (const b of $$(".appbar, .subnav")) { const q = b.getBoundingClientRect(); if (q.height && q.top <= 1 + top) top = Math.max(top, q.bottom); }
      for (const b of $$(".nav, .tray")) { if (b.hidden) continue; const q = b.getBoundingClientRect(); if (q.height && q.width > innerWidth / 2 && q.bottom >= innerHeight - 120) bottom = Math.min(bottom, q.top); }
      const pad = 12;
      if (r.top < top + pad) window.scrollBy(0, r.top - top - pad);
      else if (r.bottom > bottom - pad) window.scrollBy(0, Math.min(r.bottom - bottom + pad, r.top - top - pad));
    });
  }
  function route() {
    let { view, q } = parse();
    if (!VIEWS[view]) view = "start";
    $$(".nav a").forEach(a => { if (a.dataset.view === view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    const v = $("#view");
    const sameView = view === lastView;
    if (!(sameView && VIEWS[view].keep)) {
      const ae = document.activeElement, key = pendingFocus || (ae && v.contains(ae) ? (ae.dataset.key || ae.id) : null), y = window.scrollY; pendingFocus = null;
      v.replaceChildren(); VIEWS[view](v, q);
      if (sameView) { window.scrollTo(0, y); const back = key && (v.querySelector(`[data-key="${CSS.escape(key)}"]`) || document.getElementById(key)); if (back) back.focus({ preventScroll: true }); }
    } else VIEWS[view].update(v, q);
    document.title = `${TITLES[view]} · Community Tokens Workbench`;
    if (!sameView) { const h1 = $("h1", v); if (h1) { h1.setAttribute("tabindex", "-1"); h1.focus({ preventScroll: true }); } window.scrollTo(0, 0); }
    lastView = view;
  }

  /* ================= START ================= */
  function renderStart(v) {
    const st = D.stats;
    const detail = h("div", { class: "flow-detail callout", id: "flow-detail", "aria-live": "polite" }, h("p", {}, "Choose a stop on the drawing to see what happens there."));
    const flowHost = h("div", {});
    const drawFlow = () => flowHost.replaceChildren(flowSVG(detail));
    drawFlow();
    const mq = matchMedia("(max-width: 899.98px)"); mq.addEventListener?.("change", drawFlow);

    v.append(
      h("section", { class: "hero" },
        h("div", {},
          h("p", { class: "eyebrow" }, "Community Tokens, explained"),
          h("h1", {}, "Free AI, running on computers your neighbours share."),
          h("p", { class: "lead" }, `Volunteers in and around Vancouver share their own computers through communitytokens.org. You get a free key and send work to those machines. This guide shows what each of the ${D.boxes.length} machines can do, which one fits your job, and how to use or share one, step by step.`),
          h("div", { class: "btnrow" },
            h("a", { class: "btn primary", href: "#/workbench" }, "I want to use AI"),
            h("a", { class: "btn", href: "#/share" }, "I want to share my computer"),
            h("a", { class: "btn text", href: "#/machines" }, "Browse the machines"))),
        h("figure", { class: "card", style: "margin:0" },
          h("figcaption", {}, h("h2", { class: "h3", style: "font-size:1.05rem" }, "How one request travels")),
          flowHost, detail)),

      h("section", {},
        h("h2", {}, "The network at a glance"),
        h("p", { class: "muted small" }, `As read on ${D.read.label}. These figures change every few seconds; the dashboard has the live ones.`),
        h("div", { class: "stats" },
          stat(`${st.boxesOnline} of ${st.boxesEnrolled}`, "boxes online"),
          stat(`${st.memoryShared} GB`, `memory shared, of ${st.memoryTotal} GB`),
          stat(fmt(st.tokensAllTime), "tokens served, all time"),
          stat(`${st.images} · ${st.videos}`, "images · videos made"),
          stat(`${(st.secondsTranscribed / 3600).toFixed(1)} h`, "of audio transcribed"),
          stat(fmt(st.keysTotal), "keys issued")),
        h("p", { class: "small" }, ext(`${CT}/dashboard`, "Open the live dashboard"))),

      h("section", { class: "grid g2" },
        h("div", { class: "card" },
          h("h2", {}, "Fastest way to start"),
          h("ol", { class: "steps" },
            h("li", {}, h("h3", {}, "Get a free key"), h("p", { class: "muted" }, "On the home page, read and accept the notice and press Get a key. Copy it: keys are shown once."), ext(`${CT}/#get-an-api-key`, "Get a key")),
            h("li", {}, h("h3", {}, "Open the Messenger"), h("p", { class: "muted" }, "Paste the key into the Key field and press Use key."), ext(`${CT}/messenger`, "Open the Messenger")),
            h("li", {}, h("h3", {}, "Leave the box on Community Pool"), h("p", { class: "muted" }, "Pick an assistant and type. The pool sends your request to whichever machine is free, so you never need to know which one is online.")))),
        h("div", { class: "callout warn" },
          h("h2", {}, "Before you send anything"),
          h("p", {}, "The volunteer's own computer runs the model, and it can read what you send. Tool calls run on an Execution Node whose operator can read, keep and change the results."),
          h("ul", {}, h("li", {}, "Do not send personal or confidential information."), h("li", {}, "The ledger records counts and timings, never your words."), h("li", {}, "For private work, run a model in your own browser with BrowserNode.exe: it needs no key and sends nothing.")),
          h("p", {}, h("a", { href: "#/learn?s=privacy" }, "Read the trust and privacy details")))),

      h("section", {},
        h("h2", {}, "What do you want to do?"),
        h("p", { class: "muted" }, "Pick a job. The workbench shows the best place to do it and builds the request for you."),
        h("div", { class: "tiles" }, G.jobs.map(j => h("a", { class: "tile", href: `#/workbench?job=${j.id}` }, h("b", {}, j.title), h("span", {}, j.plain))))));
  }
  const stat = (b, label) => h("div", { class: "stat" }, h("b", {}, b), h("span", {}, label));

  function flowSVG(detail) {
    const narrow = matchMedia("(max-width: 899.98px)").matches;
    const stops = [
      { id: "you", t: "You", sub: "key + request", ico: "M10 8h16v24H10zM15 28h6", body: "You send a request with your free key: from the Messenger, from Try it on the dashboard, or from code that speaks the OpenAI format." },
      { id: "gw", t: "Gateway", sub: "checks key, limits", ico: "M8 14h20M8 22h20M12 10v16M24 10v16", body: "The Vancouver Community Gateway checks your key and its limits (120 calls a minute, 10,000 a day), then passes the call down the connection the volunteer's computer opened." },
      { id: "box", t: "Volunteer box", sub: "opens no port", ico: "M8 10h20v14H8zM14 28h8M18 24v4", body: "The volunteer's computer runs ct-agent. It dialled out to the gateway, so it opens no port. It can read the prompt it answers." },
      { id: "eng", t: "Engine + model", sub: "on loopback only", ico: "M18 8l9 5v10l-9 5-9-5V13z", body: "The engine (Ollama, LM Studio, vLLM, llama-server and others) runs the model on the box's own loopback address. The answer travels back the same way." }
    ];
    const W = narrow ? 340 : 810, H = narrow ? 470 : 250, bw = narrow ? 176 : 180, bh = 64;
    const pos = stops.map((_, i) => narrow ? { x: 82, y: 20 + i * 112 } : { x: 6 + i * 206, y: 96 });
    const svg = s("svg", { class: "flow" + (narrow ? " vertical" : ""), viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "How one request travels: you, the gateway, the volunteer's box, and the engine. Each stop is a button." });
    const d = narrow
      ? stops.slice(1).map((_, i) => `M${pos[i].x + bw / 2} ${pos[i].y + bh} V${pos[i + 1].y}`).join(" ")
      : stops.slice(1).map((_, i) => `M${pos[i].x + bw} ${pos[i].y + bh / 2} H${pos[i + 1].x}`).join(" ");
    const main = s("path", { class: "path", d, id: "flowpath" });
    svg.append(main);
    if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      const a = pos[0], z = pos[pos.length - 1];
      const run = narrow ? `M${a.x + bw / 2} ${a.y + bh} V${z.y}` : `M${a.x + bw} ${a.y + bh / 2} H${z.x}`;
      const dot = s("circle", { class: "pkt", r: 5 });
      dot.append(s("animateMotion", { dur: "4.5s", repeatCount: "indefinite", path: run }));
      svg.append(dot);
    }
    if (!narrow) {
      svg.append(s("path", { class: "back", d: `M${pos[3].x + bw / 2} ${pos[3].y + bh + 8} V${pos[3].y + bh + 40} H${pos[0].x + bw / 2} V${pos[0].y + bh + 8}` }),
        s("text", { class: "lbl", x: W / 2, y: pos[0].y + bh + 56, "text-anchor": "middle" }, "The answer comes back along the same path"),
        s("rect", { x: pos[1].x + bw / 2 - 60, y: 8, width: 120, height: 40, rx: 10, fill: "none", stroke: "currentColor", "stroke-dasharray": "4 4", class: "back" }),
        s("text", { class: "lbl", x: pos[1].x + bw / 2, y: 25, "text-anchor": "middle" }, "Ledger"),
        s("text", { class: "lbl", x: pos[1].x + bw / 2, y: 40, "text-anchor": "middle" }, "counts, never text"),
        s("path", { class: "back", d: `M${pos[1].x + bw / 2} ${48} V${pos[1].y}` }));
    }
    stops.forEach((st, i) => {
      const p = pos[i];
      const g = s("g", { class: "stop", role: "button", tabindex: "0", "aria-pressed": "false", "aria-label": `${st.t}: ${st.sub}` });
      g.append(s("rect", { x: p.x, y: p.y, width: bw, height: bh, rx: 14 }),
        s("path", { class: "ico", d: st.ico, transform: `translate(${p.x + 6} ${p.y + 14}) scale(0.95)` }),
        s("text", { x: p.x + 48, y: p.y + 28 }, st.t), s("text", { class: "sub", x: p.x + 48, y: p.y + 46 }, st.sub));
      const pick = () => { $$(".stop", svg).forEach(x => x.setAttribute("aria-pressed", "false")); g.setAttribute("aria-pressed", "true"); detail.replaceChildren(h("p", {}, h("b", {}, st.t + ". "), st.body)); };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      svg.append(g);
    });
    return svg;
  }

  /* ================= MACHINES ================= */
  function renderMachines(v, q) {
    const ui = { q: q.get("q") || "", cap: q.get("cap") || "all", online: q.get("online") === "1", sort: q.get("sort") || "busy" };
    const search = h("input", { type: "search", id: "m-q", value: ui.q, placeholder: "Search by name, chip, model, place", "aria-describedby": "m-count" });
    const capRow = h("div", { class: "chips", role: "group", "aria-label": "Filter by what the machine does" },
      ["all", "text", "images", "speech", "transcription", "video", "tools"].map(c => h("button", { type: "button", class: "chip" + (c === "all" ? "" : " k-" + c), "data-cap": c, "aria-pressed": String(ui.cap === c) }, c === "all" ? "Everything" : [h("span", { class: "dot", "aria-hidden": "true" }), CAPS[c]])));
    const onlineBtn = h("button", { type: "button", class: "chip", "aria-pressed": String(ui.online) }, "Online when read");
    const sortSel = h("select", { id: "m-sort", "aria-label": "Sort machines" },
      [["busy", "Busiest first"], ["memory", "Most memory first"], ["hero", "Founding order"], ["new", "Newest first"]].map(([val, l]) => h("option", { value: val, selected: ui.sort === val }, l)));
    const count = h("p", { id: "m-count", class: "muted", role: "status" });
    const grid = h("div", { class: "grid g2", id: "m-grid" });
    const tray = h("div", { class: "tray", hidden: true });

    const apply = () => {
      const t = ui.q.trim().toLowerCase();
      let list = D.boxes.filter(b => {
        if (ui.cap !== "all" && !boxCaps(b).includes(ui.cap)) return false;
        if (ui.online && b.status !== "online") return false;
        if (!t) return true;
        return [b.name, b.id, b.chip, b.os, b.engine, b.location, ...b.models.map(m => m.name)].join(" ").toLowerCase().includes(t);
      });
      const sorters = { busy: (a, b) => (usedCalls(b) || 0) - (usedCalls(a) || 0), memory: (a, b) => b.memoryGB - a.memoryGB, hero: (a, b) => a.hero - b.hero, new: (a, b) => b.hero - a.hero };
      list.sort(sorters[ui.sort]);
      grid.replaceChildren(...(list.length ? list.map(machineCard) : [h("p", { class: "empty" }, "No machine matches. Clear the search or pick Everything.")]));
      count.textContent = `${plural(list.length, "machine", "machines")} shown of ${D.boxes.length}.`;
      const keepBox = parse().q.get("box");
      history.replaceState(null, "", `#/machines?${new URLSearchParams({ ...(keepBox && { box: keepBox }), ...(ui.q && { q: ui.q }), ...(ui.cap !== "all" && { cap: ui.cap }), ...(ui.online && { online: "1" }), ...(ui.sort !== "busy" && { sort: ui.sort }) })}`);
      drawTray();
    };
    const drawTray = () => {
      const n = state.compare.size;
      tray.hidden = n === 0;
      tray.replaceChildren(h("span", { class: "tray-msg" }, n === 1 ? "1 picked. Pick 1 or 2 more." : `${n} machines picked.`),
        h("span", { class: "btnrow" }, h("button", { type: "button", class: "btn text", onclick: () => { state.compare.clear(); apply(); } }, "Clear"),
          h("button", { type: "button", class: "btn primary", disabled: n < 2, onclick: openCompare }, "Compare")));
    };
    renderMachines.refresh = apply;
    search.addEventListener("input", () => { ui.q = search.value; apply(); });
    capRow.addEventListener("click", e => { const b = e.target.closest("button[data-cap]"); if (!b) return; ui.cap = b.dataset.cap; $$("button", capRow).forEach(x => x.setAttribute("aria-pressed", String(x === b))); apply(); });
    onlineBtn.addEventListener("click", () => { ui.online = !ui.online; onlineBtn.setAttribute("aria-pressed", String(ui.online)); apply(); });
    sortSel.addEventListener("change", () => { ui.sort = sortSel.value; apply(); });

    v.append(
      h("section", {},
        h("p", { class: "eyebrow" }, "Reference library"),
        h("h1", {}, "The machines"),
        h("p", { class: "lead" }, `Every box on the network: ${D.boxes.length} founding machines, from an 8 GB Mac mini to a 63 GB workstation. Open a machine for its full profile, or pick two or three to compare.`),
        h("p", { class: "muted small" }, `Status is as read on ${D.read.label}. `, ext(`${CT}/dashboard`, "Check live status")),
        h("div", { class: "toolbar" }, h("label", { class: "field" }, "Search", search), h("label", { class: "field" }, "Sort", sortSel), h("div", {}, onlineBtn)),
        h("h2", { class: "sr-only" }, "All machines"), capRow, count, grid, tray),
      modelsSection(), howToRead());
    apply();
    const open = q.get("box"); if (open && boxById(open)) openBox(open);
  }
  renderMachines.keep = true;
  renderMachines.update = (v, q) => { const open = q.get("box"); if (open && boxById(open) && !$("#sheet").open) openBox(open); };

  function machineCard(b) {
    const top = b.models[0];
    const ctx = bestContext(b);
    const picked = state.compare.has(b.id);
    return h("article", { class: "card mcard" },
      h("header", {}, h("div", {}, h("h3", {}, b.name), h("div", { class: "id" }, `@${b.id} · Founding Hero #${b.hero}${b.location ? " · " + b.location : ""}`)), statusPill(b)),
      h("div", { class: "chips" }, boxCaps(b).map(capChip)),
      h("dl", { class: "facts" },
        h("div", {}, h("dt", {}, "Memory"), h("dd", {}, `${b.memoryGB} GB`)),
        h("div", {}, h("dt", {}, "Chip"), h("dd", {}, shortChip(b.chip))),
        h("div", {}, h("dt", {}, "Calls"), h("dd", {}, fmt(usedCalls(b))))),
      h("p", { class: "model" }, h("span", { class: "muted" }, b.models.length > 1 ? "Models: " : "Model: "), h("span", { class: "mono" }, b.models.map(m => m.name).join(", ")),
        ctx.served ? h("span", { class: "muted" }, ` · holds ${fmt(ctx.served)} tokens`) : null),
      h("p", { class: "small muted" }, `${b.engine} on ${b.os}`),
      h("footer", {},
        h("button", { type: "button", class: "btn tonal", onclick: () => go("machines", { ...Object.fromEntries(parse().q), box: b.id }), "aria-label": `Details for ${b.name}` }, "Details"),
        h("a", { class: "btn", href: `#/workbench?box=${b.id}`, "aria-label": `Use ${b.name} in the workbench` }, "Use"),
        h("button", { type: "button", class: "btn", "aria-pressed": String(picked), "aria-label": `Compare ${b.name}`, onclick: () => {
          if (state.compare.has(b.id)) state.compare.delete(b.id); else if (state.compare.size >= 3) { toast("Compare up to three machines"); return; } else state.compare.add(b.id);
          renderMachines.refresh();
        } }, picked ? "Picked" : "Compare")));
  }

  function openSheet(title, body, onClose) {
    const d = $("#sheet");
    $("#sheet-title").textContent = title;
    const sb = $("#sheet-body"); sb.replaceChildren(); append(sb, [body]);
    d.onclose = onClose || null;
    if (!d.open) d.showModal();
    $("#sheet-body").scrollTop = 0; d.scrollTop = 0;
  }
  function openBox(id) {
    const b = boxById(id);
    const ctx = bestContext(b);
    const given = D.boxes.filter(x => x.vouchedBy.includes(b.id)).map(x => x.name);
    const badgeName = bid => (D.badges.find(x => x.id === bid) || {}).name || bid;
    const badgeRule = bid => (D.badges.find(x => x.id === bid) || {}).rule || "";
    const shows = D.showcase.filter(sc => b.showcase.includes(sc.id));
    const api = `https://${b.id}.communitytokens.org/v1`;
    const body = [
      h("p", {}, statusPill(b), " ", h("span", { class: "muted" }, b.status === "offline" && b.lastSeen ? `Last seen ${b.lastSeen} (time zone not stated).` : "")),
      h("div", { class: "chips" }, boxCaps(b).map(capChip)),
      b.stickerShown ? h("p", { class: "small" }, inferred("Note"), ` Its live sticker read “${b.stickerShown}” at the time of reading; this guide files it by the model it serves.`) : null,
      h("section", {}, h("h3", {}, "Hardware and software"),
        h("dl", { class: "dl" },
          h("dt", {}, "Chip"), h("dd", {}, b.chip),
          h("dt", {}, "Memory"), h("dd", {}, `${b.memoryGB} GB`),
          b.gpuCores ? [h("dt", {}, "GPU cores"), h("dd", {}, String(b.gpuCores))] : null,
          h("dt", {}, "Graphics card"), h("dd", {}, b.gpuReported ? "Reported (GPU Contributor badge)" : "Not reported by the box's card"),
          h("dt", {}, "System"), h("dd", {}, b.os),
          h("dt", {}, "Engine"), h("dd", {}, b.engine),
          b.capsListed ? [h("dt", {}, "Capabilities listed"), h("dd", {}, b.capsListed)] : null,
          b.stack ? [h("dt", {}, "Stack (showcase)"), h("dd", {}, b.stack)] : null)),
      h("section", {}, h("h3", {}, b.models.length > 1 ? "Models" : "Model"),
        h("div", { class: "tablewrap" }, h("table", {},
          h("thead", {}, h("tr", {}, h("th", {}, "Model"), h("th", {}, "Size"), h("th", {}, "Format"), h("th", { class: "num" }, "Context"))),
          h("tbody", {}, b.models.map(m => h("tr", {}, h("td", { class: "mono" }, m.name), h("td", {}, m.params || "–"), h("td", {}, m.quant || "–"),
            h("td", { class: "num" }, m.context ? `${fmt(m.context)} (${m.contextKind})` : "–")))))),
        h("p", { class: "small muted" }, "Context is how much text the model can hold at once. “Served” is what this box offers; “model maximum” is the model's ceiling. A dash means the source did not say.")),
      h("section", {}, h("h3", {}, "Work done"),
        h("dl", { class: "dl" },
          h("dt", {}, "Calls for others"), h("dd", {}, b.consumerCalls != null ? fmt(b.consumerCalls) : "Not on the top-ten leaderboard"),
          h("dt", {}, "Calls on its profile"), h("dd", {}, fmt(b.calls), b.consumerCalls != null && b.consumerCalls !== b.calls ? h("span", { class: "muted" }, " (includes the owner's own calls)") : null),
          h("dt", {}, "Tokens served"), h("dd", {}, fmt(b.tokens), b.consumerTokens && b.consumerTokens !== b.tokens ? h("span", { class: "muted" }, ` (${fmt(b.consumerTokens)} for others)`) : null),
          b.media ? [h("dt", {}, "Media"), h("dd", {}, `${b.media}, counted as ${fmt(b.mediaEq)} equivalent tokens`)] : null,
          h("dt", {}, "Hours online"), h("dd", {}, `${b.hours} h`))),
      h("section", {}, h("h3", {}, "Trust"),
        h("dl", { class: "dl" },
          h("dt", {}, "Vouched for by"), h("dd", {}, b.vouchedBy.length ? b.vouchedBy.map(x => (boxById(x) || {}).name || x).join(", ") : "No one yet (shown as “Community trust”)"),
          h("dt", {}, "Vouches for"), h("dd", {}, given.length ? given.join(", ") : "No other box"),
          h("dt", {}, "Player class"), h("dd", {}, b.cls))),
      h("section", {}, h("h3", {}, "Badges"),
        h("ol", { class: "timeline" }, [...b.badges].sort((a, c) => a.awarded.localeCompare(c.awarded)).map(x => h("li", {}, h("time", { datetime: x.awarded }, new Date(x.awarded + "T12:00:00Z").toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })), h("span", {}, h("b", {}, badgeName(x.id)), h("span", { class: "muted" }, " · " + badgeRule(x.id))))))),
      shows.length ? h("section", {}, h("h3", {}, "Used in the showcase"), h("ul", { class: "notes" }, shows.map(sc => h("li", {}, sc.title, ". ", h("span", { class: "muted" }, sc.lesson))))) : null,
      h("section", {}, h("h3", {}, "Worth knowing"), h("ul", { class: "notes" }, b.notes.map(n => h("li", {}, n.startsWith("Inferred:") ? [inferred(), " ", n.replace(/^Inferred:\s*/, "")] : n)))),
      h("section", {}, h("h3", {}, "Addresses"),
        h("dl", { class: "dl" },
          h("dt", {}, "API address"), h("dd", {}, h("div", { class: "copyline" }, h("span", { class: "mono" }, api), copyBtn(api, "API address"))),
          h("dt", {}, "Chat page"), h("dd", {}, ext(`https://${b.id}.communitytokens.org/`, `${b.id}.communitytokens.org`)),
          h("dt", {}, "Profile"), h("dd", {}, ext(`${CT}/hero/${b.id}`, "Hero profile")),
          h("dt", {}, "Live status"), h("dd", {}, ext(`${CT}/dashboard#${b.id}`, "On the dashboard")))),
      h("div", { class: "btnrow" }, h("a", { class: "btn primary", href: `#/workbench?box=${b.id}`, onclick: () => $("#sheet").close() }, `Use ${b.name}`))
    ];
    openSheet(b.name, body, () => { const { view, q } = parse(); if (view === "machines" && q.get("box")) { q.delete("box"); history.replaceState(null, "", `#/machines${q.toString() ? "?" + q : ""}`); } });
  }

  function openCompare() {
    const boxes = [...state.compare].map(boxById);
    const rows = [
      ["Status when read", b => b.status === "online" ? "Online" : "Offline"],
      ["Does", b => boxCaps(b).map(c => CAPS[c]).join(", ")],
      ["Memory", b => `${b.memoryGB} GB`], ["Chip", b => shortChip(b.chip)], ["System", b => b.os], ["Engine", b => b.engine],
      ["Models", b => b.models.map(m => m.name).join(", ")],
      ["Longest context", b => { const c = bestContext(b); return c.served ? `${fmt(c.served)} served` : c.max ? `${fmt(c.max)} model max` : "–"; }],
      ["Calls for others", b => b.consumerCalls != null ? fmt(b.consumerCalls) : "–"], ["Tokens", b => fmt(b.tokens)], ["Media", b => b.media || "–"],
      ["Hours online", b => `${b.hours} h`], ["Vouched by", b => String(b.vouchedBy.length)], ["Founding Hero", b => `#${b.hero}`]
    ];
    openSheet("Compare machines", [
      h("div", { class: "tablewrap" }, h("table", { class: "cmp", role: "table", style: `--n:${boxes.length}` },
        h("thead", { role: "rowgroup" }, h("tr", { role: "row" }, h("th", { scope: "col", role: "columnheader" }, h("span", { class: "sr-only" }, "Property")), boxes.map(b => h("th", { scope: "col", role: "columnheader" }, b.name)))),
        h("tbody", { role: "rowgroup" }, rows.map(([k, f]) => h("tr", { role: "row" }, h("th", { scope: "row", role: "rowheader" }, k), boxes.map(b => h("td", { role: "cell" }, f(b)))))))),
      h("p", { class: "small muted" }, `As read on ${D.read.label}.`)]);
  }

  function modelsSection() {
    const kindLabel = { text: "Text", images: "Images", video: "Video", transcription: "Transcription", speech: "Speech", multi: "Several" };
    return h("section", {},
      h("h2", {}, "Models on the network"),
      h("p", { class: "muted" }, `${D.models.length} distinct models. Only one runs on more than one machine.`),
      h("div", { class: "tablewrap" }, h("table", { class: "stack", role: "table" },
        h("thead", { role: "rowgroup" }, h("tr", { role: "row" }, ["Model", "Kind", "On", "Worth knowing"].map(t => h("th", { scope: "col", role: "columnheader" }, t)))),
        h("tbody", { role: "rowgroup" }, D.models.map(m => h("tr", { role: "row" }, h("td", { class: "mono name", role: "cell", "data-label": "Model" }, m.name), h("td", { role: "cell", "data-label": "Kind" }, kindLabel[m.kind]),
          h("td", { role: "cell", "data-label": "On" }, m.boxes.map((id, i) => [i ? ", " : "", h("a", { href: `#/machines?box=${id}` }, boxById(id).name)])), h("td", { role: "cell", "data-label": "Worth knowing" }, m.note)))))));
  }
  function howToRead() {
    return h("section", { class: "callout" },
      h("h2", {}, "How to read a machine"),
      h("ul", {},
        h("li", {}, h("b", {}, "Memory"), " sets the biggest model a machine can hold. It matters more than the name of the graphics card."),
        h("li", {}, h("b", {}, "Calls"), " here are calls answered for other people, from the leaderboard. Profile pages also count the owner's own calls, so they can be higher."),
        h("li", {}, h("b", {}, "Context"), " is how much text a model can hold at once. Long documents need a long served context."),
        h("li", {}, h("b", {}, "Online when read"), " is a snapshot. Boxes come and go; the dashboard shows them live.")));
  }

  /* ================= WORKBENCH ================= */
  const VISION_IDS = ["sev", "apr", "sev-mac-mini", "warden"];
  function mediaCount(b, unit) { const m = new RegExp("([\\d,.]+)\\s*" + unit).exec(b.media || ""); return m ? parseFloat(m[1].replace(/,/g, "")) : 0; }
  const MEDIA_UNIT = { images: "image", video: "video", transcription: "s of audio", speech: "s of audio" };
  function boxesForJob(j) {
    if (!j || !j.caps.length) return [];
    let list = D.boxes.filter(b => j.caps.every(c => b.caps.includes(c)));
    if (j.needsTools) list = list.filter(b => (b.capsListed || "").includes("tools"));
    if (j.vision) list = list.filter(b => VISION_IDS.includes(b.id));
    if (j.minContext) list = list.filter(b => { const c = bestContext(b); return (c.served || 0) >= j.minContext || (c.max || 0) >= j.minContext; });
    const ctxScore = b => { const c = bestContext(b); return c.served || (c.max ? 1 : 0); };
    const unit = MEDIA_UNIT[j.caps[0]];
    return list.sort((a, b) => (a.status === b.status ? 0 : a.status === "online" ? -1 : 1) || (j.minContext ? ctxScore(b) - ctxScore(a) : 0) || (unit ? mediaCount(b, unit) - mediaCount(a, unit) : 0) || (usedCalls(b) || 0) - (usedCalls(a) || 0));
  }
  function reasonFor(b, j) {
    const bits = [b.status === "online" ? "Online when read" : "Offline when read"];
    const c = bestContext(b);
    if (j && j.minContext) bits.push(c.served ? `holds ${fmt(c.served)} tokens (served)` : `${fmt(c.max)} tokens is the model maximum, not confirmed as served`);
    if (b.media) bits.push(b.media); else if (usedCalls(b)) bits.push(`${fmt(usedCalls(b))} calls answered`);
    bits.push(`${b.memoryGB} GB`);
    return bits.join(" · ");
  }

  function renderWorkbench(v, q) {
    const job = G.jobs.find(j => j.id === q.get("job"));
    let boxId = q.get("box");
    const preBox = boxId && boxById(boxId);
    const candidates = job ? boxesForJob(job) : [];
    if (job && (!boxId || !candidates.some(b => b.id === boxId))) boxId = candidates[0] ? candidates[0].id : null;
    const box = boxId ? boxById(boxId) : null;
    const lang = q.get("lang") || "powershell";
    const model = box ? (box.models.find(m => m.name === q.get("model")) || pickModel(box, job)) : null;
    const set = (patch, focusKey) => { pendingFocus = focusKey || null; go("workbench", { job: job && job.id, box: boxId, model: model && model.name, lang, ...patch }); };
    const onStep = job ? (box || !candidates.length ? 3 : 2) : 1;

    v.append(
      h("p", { class: "eyebrow" }, "Workbench"),
      h("h1", {}, "Plan a job and build the request"),
      h("p", { class: "lead" }, "Pick what you want to do. The workbench tells you where to do it, which machines fit, and gives you a request you can copy."),
      h("ol", { class: "stepper", "aria-label": "Progress" }, ["Choose a job", "Choose where", "Make the request", "Check and save"].map((t, i) => h("li", { class: i + 1 <= onStep ? "on" : "", "aria-current": i + 1 === onStep ? "step" : null }, h("span", { class: "stepnum" }, String(i + 1)), t))));

    // Step 1
    const tiles = h("div", { class: "tiles", role: "group", "aria-label": "Jobs" }, G.jobs.map(j => {
      const fits = preBox && j.caps.length ? boxesForJob(j).some(b => b.id === preBox.id) : null;
      return h("button", { type: "button", class: "tile", "data-key": "job-" + j.id, "aria-pressed": String(job === j), onclick: () => set({ job: j.id, box: preBox && fits ? preBox.id : null, model: null }, "job-" + j.id) },
        h("b", {}, j.title), h("span", {}, j.plain), preBox && fits ? h("span", { class: "small" }, `✓ ${preBox.name} can do this`) : null);
    }));
    v.append(h("section", { class: "wb-step" }, h("h2", {}, "1. What do you want to do?"),
      preBox && !job ? h("p", { class: "callout good" }, `You picked ${preBox.name}. Jobs it can do are marked.`) : null, tiles));
    if (!job) { v.append(planSection()); return; }

    // Step 2
    const startLabel = { messenger: "Easiest: the Messenger", box: "Best: a specific machine", code: "Best: a small script", browsernode: "Best: your own browser" }[job.start];
    const routeCard = h("div", { class: "card" },
      h("p", { class: "eyebrow" }, startLabel),
      h("p", {}, job.how),
      h("p", { class: job.inferredTip ? "callout warn" : "callout" }, job.inferredTip ? [inferred(), " "] : null, job.tip),
      h("div", { class: "btnrow" },
        job.start === "browsernode" ? ext(`${CT}/browser-node`, "Open BrowserNode.exe", "btn primary") : ext(`${CT}/messenger`, "Open the Messenger", job.start === "messenger" ? "btn primary" : "btn"),
        ext(`${CT}/#get-an-api-key`, "Get a free key", "btn text")));
    const list = h("div", { class: "radiolist", role: "radiogroup", "aria-label": "Machines that fit" },
      candidates.map(b => h("label", { class: "radio" },
        h("input", { type: "radio", name: "wb-box", id: "wb-box-" + b.id, value: b.id, checked: b.id === boxId, onchange: () => set({ box: b.id, model: null }, "wb-box-" + b.id) }),
        h("span", {}, h("b", {}, b.name, " ", h("span", { class: "muted mono small" }, "@" + b.id)), h("span", { class: "muted small" }, reasonFor(b, job))))));
    v.append(h("section", { class: "wb-step" }, h("h2", {}, "2. Where to do it"),
      h("div", { class: "route" }, routeCard,
        h("div", {}, h("h3", {}, candidates.length ? `Machines that fit (${candidates.length})` : "No machine for this"),
          candidates.length ? [h("p", { class: "small muted" }, "Ordered: online first, then ", job.minContext ? "by context length, then " : "", MEDIA_UNIT[job.caps[0]] ? "by how much of this media each has made, then " : "", "by calls answered. ", inferred("Our ordering")), list,
            h("p", { class: "small" }, ext(`${CT}/dashboard`, "Check which are online now"))]
            : h("p", { class: "muted" }, job.id === "private" ? "This job should not go to the network at all." : "No machine on the network listed this at the time of reading.")))));

    // Step 3
    const ep = job.endpoint && G.endpoints[job.endpoint];
    if (box && ep) {
      const prompt = h("textarea", { id: "wb-prompt", "aria-describedby": "wb-prompt-hint" }, q.get("p") || defaultPrompt(job));
      const modelSel = h("select", { id: "wb-model", onchange: () => set({ model: modelSel.value, p: prompt.value }, "wb-model") }, box.models.map(m => h("option", { value: m.name, selected: m === model }, m.name)));
      const tabs = [["powershell", "Windows PowerShell"], ["curl", "macOS or Linux"], ["python", "Python"], ["js", "JavaScript"], ["agent", "Coding agent prompt"]];
      const panel = h("div", { role: "tabpanel", id: "wb-panel", tabindex: "-1" });
      const tablist = h("div", { role: "tablist", "aria-label": "Request format" }, tabs.map(([id, l]) => h("button", { type: "button", role: "tab", id: "tab-" + id, "aria-selected": String(lang === id), "aria-controls": "wb-panel", tabindex: lang === id ? "0" : "-1", "data-lang": id }, l)));
      const draw = () => {
        const cur = tablist.querySelector('[aria-selected="true"]').dataset.lang;
        panel.setAttribute("aria-labelledby", "tab-" + cur);
        panel.replaceChildren(snippetPanel(cur, job, box, model, prompt.value, ep, candidates));
      };
      tablist.addEventListener("click", e => { const t = e.target.closest('[role="tab"]'); if (t) selectTab(t); });
      tablist.addEventListener("keydown", e => {
        const ts = $$('[role="tab"]', tablist); const i = ts.indexOf(document.activeElement);
        const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? ts.length - 1 : null;
        if (n == null || i < 0) return; e.preventDefault(); selectTab(ts[(n + ts.length) % ts.length], true);
      });
      function selectTab(t, focus) {
        $$('[role="tab"]', tablist).forEach(x => { x.setAttribute("aria-selected", String(x === t)); x.tabIndex = x === t ? 0 : -1; });
        if (focus) t.focus();
        history.replaceState(null, "", `#/workbench?${new URLSearchParams({ job: job.id, box: box.id, model: model.name, lang: t.dataset.lang })}`);
        draw();
      }
      prompt.addEventListener("input", () => { clearTimeout(draw.t); draw.t = setTimeout(draw, 150); });
      v.append(h("section", { class: "wb-step" }, h("h2", {}, "3. Make the request"),
        h("p", { class: "muted" }, `This sends your request straight to ${box.name}. In the Messenger you would pick this box in the Box menu instead.`),
        h("div", { class: "grid g2" },
          h("label", { class: "field" }, "Model", modelSel),
          h("label", { class: "field" }, job.endpoint === "transcriptions" ? "Name of your audio file" : job.endpoint === "speech" ? "Text to read aloud" : "Your request", prompt,
            h("span", { class: "hint", id: "wb-prompt-hint" }, job.endpoint === "transcriptions" ? "The file must sit in the folder you run the command from." : "No personal or confidential information."))),
        h("div", { style: "margin-top:16px" }, tablist, panel)));
      draw();
    } else if (box && job.id === "video") {
      v.append(h("section", { class: "wb-step" }, h("h2", {}, "3. Make the request"), h("p", { class: "callout" }, "Use the Messenger for video: type “create video” with a description, or press Video. The pages read do not document a video API, so this workbench does not guess one.")));
    }

    // Step 4
    if (box || job.id === "private") {
      const check = (t) => h("li", {}, h("label", {}, h("input", { type: "checkbox" }), h("span", {}, t)));
      v.append(h("section", { class: "wb-step" }, h("h2", {}, "4. Check and save"),
        h("div", { class: "grid g2" },
          h("div", { class: "card" }, h("h3", {}, "Before you send"),
            h("ul", { class: "checklist" },
              check("Nothing personal or confidential is in the request."),
              box ? check(`${box.name} is online now on the dashboard, or I am using the Community Pool.`) : null,
              check("I will stay under 120 calls a minute and 10,000 a day."),
              check("I will check the answer before I rely on it: small models make mistakes."))),
          h("div", { class: "card" }, h("h3", {}, "Save to my plan"),
            h("p", { class: "muted small" }, "Your plan stays in this browser only. Export it to keep it."),
            h("button", { type: "button", class: "btn primary", onclick: () => {
              state.plan.push({ job: job.id, box: box && box.id, model: model && model.name, at: new Date().toISOString().slice(0, 10) }); savePlan();
              toast("Saved to your plan"); const pl = $("#plan"); if (pl) pl.replaceWith(planSection());
            } }, "Save this job")))));
    }
    v.append(planSection());
  }

  function pickModel(box, job) {
    if (!job) return box.models[0];
    const want = { images: /image/i, speech: /kokoro/i, transcriptions: /whisper/i, chat: /^(?!.*(whisper|kokoro|image|wan-ai))/i }[job.endpoint];
    return (want && box.models.find(m => want.test(m.name))) || box.models[0];
  }
  function defaultPrompt(job) {
    return ({
      chat: "Explain in three short paragraphs what a community compute network is.",
      long: "Summarise the main decisions in the text below, then list open questions.\n\n[paste your text here]",
      code: "Write a short Python script that renames every .jpg file in a folder to its date taken.",
      tools: "Find the boxes on the network that can make images.",
      photos: "Describe this photo in two sentences.",
      images: "A watercolour of a community hall at night, warm windows, rain on the street.",
      speech: "Welcome to the community workshop. We start in five minutes.",
      transcribe: "meeting.mp3",
      batch: "Write a one-line caption for this item."
    })[job.id] || "";
  }

  const psq = t => "'" + String(t).replace(/'/g, "''") + "'";
  const shq = t => "'" + String(t).replace(/'/g, "'\\''") + "'";
  function snippetPanel(lang, job, box, model, prompt, ep, candidates) {
    const base = `https://${box.id}.communitytokens.org/v1`;
    const url = base + ep.path;
    const m = model.name;
    let code = "", note = null;
    const kind = job.endpoint;
    const payload = kind === "chat" ? { model: m, messages: [{ role: "user", content: prompt }] }
      : kind === "images" ? { model: m, prompt, n: 1 }
      : kind === "speech" ? { model: m, input: prompt } : null;
    if (lang === "powershell") {
      if (kind === "transcriptions") {
        code = `$env:CT_KEY = Read-Host "Paste your ctk_ key"\ncurl.exe -sS "${url}" -H "Authorization: Bearer $env:CT_KEY" -F "model=${m}" -F "file=@${prompt.replace(/"/g, "")}"`;
      } else {
        const ps = kind === "chat"
          ? `$body = @{ model = ${psq(m)}; messages = @(@{ role = 'user'; content = ${psq(prompt)} }) } | ConvertTo-Json -Depth 6`
          : kind === "images" ? `$body = @{ model = ${psq(m)}; prompt = ${psq(prompt)}; n = 1 } | ConvertTo-Json`
          : `$body = @{ model = ${psq(m)}; input = ${psq(prompt)} } | ConvertTo-Json`;
        const call = `-Uri "${url}" -Method Post -Headers @{ Authorization = "Bearer $env:CT_KEY" } -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes($body))`;
        const out = kind === "chat" ? `$r = Invoke-RestMethod ${call}\n$r.choices[0].message.content`
          : kind === "images" ? `$r = Invoke-RestMethod ${call}\nif ($r.data[0].b64_json) { [IO.File]::WriteAllBytes("$PWD\\image.png", [Convert]::FromBase64String($r.data[0].b64_json)); "Saved image.png" } else { $r.data[0].url }`
          : `Invoke-WebRequest ${call} -OutFile "$PWD\\speech.mp3"\n"Saved speech.mp3"`;
        code = `$env:CT_KEY = Read-Host "Paste your ctk_ key"\n${ps}\n${out}`;
      }
      note = "Paste into Windows PowerShell. The key is kept only for this window.";
    } else if (lang === "curl") {
      code = kind === "transcriptions"
        ? `read -rsp "Paste your ctk_ key: " CT_KEY; echo\ncurl -sS ${url} \\\n  -H "Authorization: Bearer $CT_KEY" \\\n  -F model=${m} -F file=@${shq(prompt)}`
        : `read -rsp "Paste your ctk_ key: " CT_KEY; echo\ncurl -sS ${url} \\\n  -H "Authorization: Bearer $CT_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d ${shq(JSON.stringify(payload))}${kind === "speech" ? " \\\n  -o speech.mp3" : ""}`;
      note = "Paste into Terminal on macOS or Linux. The key is not saved.";
    } else if (lang === "python") {
      const p = JSON.stringify(prompt);
      code = `# pip install openai   (then set CT_KEY to your ctk_ key before running)\nimport os\nfrom openai import OpenAI\n\nclient = OpenAI(base_url="${base}", api_key=os.environ["CT_KEY"])\n` + (
        kind === "chat" ? `r = client.chat.completions.create(model="${m}", messages=[{"role": "user", "content": ${p}}])\nprint(r.choices[0].message.content)`
        : kind === "images" ? `r = client.images.generate(model="${m}", prompt=${p}, n=1)\nprint(r.data[0].url or "image returned as base64 in r.data[0].b64_json")`
        : kind === "speech" ? `with client.audio.speech.with_streaming_response.create(model="${m}", voice="default", input=${p}) as r:\n    r.stream_to_file("speech.mp3")`
        : `with open(${p}, "rb") as f:\n    r = client.audio.transcriptions.create(model="${m}", file=f)\nprint(r.text)`);
      note = kind === "speech" ? "Uses the openai package, which works with any OpenAI-compatible address. It needs a voice name; \"default\" is a placeholder because the pages read do not list kokoro's voices." : "Uses the openai package, which works with any OpenAI-compatible address.";
    } else if (lang === "js") {
      code = kind === "transcriptions"
        ? `// Node 20+ (save as request.mjs). Set CT_KEY to your ctk_ key first.\nimport { readFile } from "node:fs/promises";\nconst form = new FormData();\nform.append("model", "${m}");\nform.append("file", new Blob([await readFile(${JSON.stringify(prompt)})]), ${JSON.stringify(prompt)});\nconst r = await fetch("${url}", { method: "POST", headers: { Authorization: \`Bearer \${process.env.CT_KEY}\` }, body: form });\nconsole.log(await r.json());`
        : `// Node 20+ (save as request.mjs). Set CT_KEY to your ctk_ key first.\nconst r = await fetch("${url}", {\n  method: "POST",\n  headers: { Authorization: \`Bearer \${process.env.CT_KEY}\`, "Content-Type": "application/json" },\n  body: JSON.stringify(${JSON.stringify(payload, null, 2).replace(/\n/g, "\n  ")})\n});\n` + (
          kind === "chat" ? `const data = await r.json();\nconsole.log(data.choices[0].message.content);`
          : kind === "images" ? `console.log(await r.json());`
          : `import { writeFile } from "node:fs/promises";\nawait writeFile("speech.mp3", Buffer.from(await r.arrayBuffer()));`);
      note = "Runs in Node.js 20 or newer. Do not put a key into a web page: anyone could read it.";
    } else {
      const others = candidates.filter(b => b.id !== box.id).slice(0, 4).map(b => `${b.id} (models: ${b.models.map(x => x.name).join(", ")})`);
      code = [
        `Build a small, reusable tool that sends ${G.endpoints[kind].label.toLowerCase()} requests to the Community Tokens network.`,
        ``,
        `Facts to use:`,
        `- Address: ${url} (OpenAI-compatible; the base is ${base}).`,
        `- Model: ${m}.`,
        `- Authentication: a free key that starts with ctk_, sent as "Authorization: Bearer <key>". Read it from an environment variable named CT_KEY. Never write the key into a file, a log or the code.`,
        `- Limits: 120 calls a minute and 10,000 a day per key. Pause and retry politely when a call fails.`,
        others.length ? `- If ${box.id} does not answer, fall back in this order: ${others.join("; ")}. Their addresses follow the same pattern: https://<box>.communitytokens.org/v1.` : `- If ${box.id} does not answer, stop and say so clearly.`,
        `- Volunteers' computers can read every request, so refuse to send anything that looks like personal or confidential information.`,
        ``,
        `What I want: ${prompt}`,
        ``,
        `Use Python 3 and only its standard library, so it runs on Windows, macOS and Linux with nothing to install. Put it in a new folder named community-tokens-${job.id} inside my usual projects folder, with a short README that explains in plain English how to run it. Test it with one call, show me the answer, then stop.`
      ].join("\n");
      note = "A prompt for a coding agent such as Claude Code. Paste it into the agent, not into a terminal.";
    }
    return h("div", {},
      h("p", { class: "small muted" }, note),
      codeBlock(code, lang === "agent" ? "Prompt" : "Request"),
      lang !== "agent" ? h("p", { class: "small muted", style: "margin-top:8px" }, inferred(), ` The address ${base} and OpenAI compatibility are from the source pages. The path ${ep.path} and the shape of the answer follow the usual OpenAI format and were not confirmed on those pages.`) : null);
  }

  function planSection() {
    const items = state.plan;
    const md = () => ["# My Community Tokens plan", "", ...items.map((p, i) => {
      const j = G.jobs.find(x => x.id === p.job) || { title: p.job }; const b = p.box && boxById(p.box);
      return `${i + 1}. **${j.title}**${b ? ` on ${b.name} (https://${b.id}.communitytokens.org/v1, model ${p.model})` : ""}. Saved ${p.at}.`;
    }), "", `Facts as read from communitytokens.org on ${D.read.label}. Check the dashboard for live status.`].join("\n");
    const download = (name, text, type) => { const a = h("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    return h("section", { class: "card wb-step", id: "plan" },
      h("h2", {}, "My plan"),
      items.length ? [
        h("ul", { class: "plan" }, items.map((p, i) => {
          const j = G.jobs.find(x => x.id === p.job) || { title: p.job }; const b = p.box && boxById(p.box);
          return h("li", {}, h("span", {}, h("a", { href: `#/workbench?job=${p.job}${p.box ? "&box=" + p.box : ""}${p.model ? "&model=" + encodeURIComponent(p.model) : ""}` }, j.title), b ? h("span", { class: "muted" }, ` · ${b.name}`) : null),
            h("button", { type: "button", class: "btn text", "aria-label": `Remove ${j.title} from the plan`, onclick: () => { state.plan.splice(i, 1); savePlan(); $("#plan").replaceWith(planSection()); } }, "Remove"));
        })),
        h("div", { class: "btnrow" }, copyBtn(md, "Plan", "Copy as text"), h("button", { type: "button", class: "btn", onclick: () => download("community-tokens-plan.md", md(), "text/markdown") }, "Download (.md)"),
          h("button", { type: "button", class: "btn", onclick: () => download("community-tokens-plan.json", JSON.stringify(items, null, 2), "application/json") }, "Download (.json)"))
      ] : h("p", { class: "muted" }, "Nothing saved yet. Choose a job, then press Save this job."));
  }

  /* ================= SHARE ================= */
  function renderShare(v, q) {
    const mem = q.get("mem") || "16";
    const buckets = ["8", "16", "20", "31", "48", "63"];
    const memOut = h("div", { "aria-live": "polite" });
    const drawMem = val => {
      const list = D.boxes.filter(b => String(b.memoryGB) === val);
      memOut.replaceChildren(h("div", { class: "grid g2" }, list.map(b => h("div", { class: "card tight" },
        h("p", { style: "margin:0" }, h("b", {}, b.name), " ", h("span", { class: "muted small" }, `${shortChip(b.chip)} · ${b.os}`)),
        h("p", { class: "mono small", style: "margin:4px 0" }, b.models.map(m => m.name + (m.params ? ` (${m.params}${m.quant ? ", " + m.quant : ""})` : "")).join(", ")),
        h("p", { class: "small muted", style: "margin:0" }, `${b.engine} · ${boxCaps(b).map(c => CAPS[c]).join(", ")}`)))));
    };
    const seg = h("div", { class: "seg", role: "group", "aria-label": "Your computer's memory" }, buckets.map(b => h("button", { type: "button", "aria-pressed": String(b === mem), onclick: e => { $$("button", seg).forEach(x => x.setAttribute("aria-pressed", String(x === e.currentTarget))); drawMem(b); history.replaceState(null, "", `#/share?mem=${b}`); } }, `${b} GB`)));
    drawMem(mem);

    const platTabs = [["mac", "macOS or Linux"], ["win", "Windows 10 or 11"]];
    const platPanel = h("div", { role: "tabpanel", id: "plat-panel" });
    const platList = h("div", { role: "tablist", "aria-label": "Your system" }, platTabs.map(([id, l], i) => h("button", { type: "button", role: "tab", id: "plat-" + id, "aria-selected": String(i === 0), tabindex: i === 0 ? "0" : "-1", "aria-controls": "plat-panel", "data-p": id }, l)));
    const drawPlat = id => {
      platPanel.setAttribute("aria-labelledby", "plat-" + id);
      platPanel.replaceChildren(id === "mac"
        ? h("div", {}, h("p", {}, "After you press Get the command, the site gives you the command to paste into Terminal. The README shows its shape:"), codeBlock(G.share.mac, "Command"))
        : h("div", {}, h("p", {}, "The site's own pages still say Mac or Linux, but a Windows agent was added on 18 December 2026. Its guide gives these PowerShell steps. They download the agent, refuse it if its checksum does not match, then enrol and start it."), codeBlock(G.share.windows, "PowerShell steps"),
          h("p", { class: "small" }, "To serve again later:"), codeBlock(G.share.windowsAgain, "Command"), h("p", { class: "small muted" }, "Ctrl-C or Ctrl-Break stops it.")),
        h("p", { class: "callout warn small", style: "margin-top:12px" }, "Replace CODE with your one-time invite code. These lines were copied from the project's own pages on 19 December 2026. Compare them with the ", id === "mac" ? ext(`${CT}/#share-your-computer`, "Share your computer form") : ext("https://github.com/economyofwisdom/communitytokens.org/blob/main/docs/windows.md", "Windows guide"), " before you run them, because they may have changed."));
    };
    platList.addEventListener("click", e => { const t = e.target.closest('[role="tab"]'); if (!t) return; $$('[role="tab"]', platList).forEach(x => { x.setAttribute("aria-selected", String(x === t)); x.tabIndex = x === t ? 0 : -1; }); drawPlat(t.dataset.p); });
    platList.addEventListener("keydown", e => { if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return; const ts = $$('[role="tab"]', platList); const n = ts[(ts.indexOf(document.activeElement) + 1) % 2]; n.click(); n.focus(); });
    drawPlat("mac");

    // Name and place checker
    const nameIn = h("input", { type: "text", id: "box-name", autocomplete: "off", spellcheck: "false", "aria-describedby": "box-name-out" });
    const nameOut = h("p", { id: "box-name-out", class: "hint", "aria-live": "polite" }, "Your box's address will appear here.");
    nameIn.addEventListener("input", () => {
      const n = nameIn.value;
      if (!n) { nameOut.className = "hint"; nameOut.textContent = "Your box's address will appear here."; return; }
      const ok = /^[a-z0-9-]{3,32}$/.test(n); const taken = D.boxes.some(b => b.id === n);
      nameOut.className = ok && !taken ? "valid" : "invalid";
      nameOut.textContent = !ok ? "Use 3 to 32 lowercase letters, digits and hyphens." : taken ? `${n}.communitytokens.org is already a box on the network.` : `${n}.communitytokens.org fits the rules.`;
    });
    const placeIn = h("input", { type: "text", id: "box-place", autocomplete: "off", "aria-describedby": "box-place-out" });
    const placeOut = h("p", { id: "box-place-out", class: "hint", "aria-live": "polite" }, "Optional. Up to 40 letters, spaces, hyphens, apostrophes and periods.");
    placeIn.addEventListener("input", () => {
      const p = placeIn.value; if (!p) { placeOut.className = "hint"; placeOut.textContent = "Optional. Up to 40 letters, spaces, hyphens, apostrophes and periods."; return; }
      const ok = p.length <= 40 && /^[\p{L} .'’-]+$/u.test(p); placeOut.className = ok ? "valid" : "invalid";
      placeOut.textContent = ok ? `Shown on your card and the map as “${p}”.` : "Use only letters, spaces, hyphens, apostrophes and periods, up to 40.";
    });

    // Invite request builder
    const f = { name: h("input", { type: "text", id: "inv-name", autocomplete: "name" }), comp: h("input", { type: "text", id: "inv-comp", placeholder: "For example: MacBook Pro, M4 Pro, 48 GB" }), model: h("input", { type: "text", id: "inv-model", placeholder: "For example: qwen3.5:4b in Ollama" }) };
    const mail = h("a", { class: "btn primary", href: "#" }, "Open in my email app");
    const updMail = () => {
      const body = `Name: ${f.name.value}\r\n\r\nComputer and memory: ${f.comp.value}\r\n\r\nModel I plan to share: ${f.model.value}\r\n\r\nBox name I would like: ${nameIn.value}\r\n`;
      mail.href = `mailto:sev@economyofwisdom.com?subject=${encodeURIComponent("Community Tokens invite request")}&body=${encodeURIComponent(body)}`;
    };
    [f.name, f.comp, f.model, nameIn].forEach(i => i.addEventListener("input", updMail)); updMail();

    const close = Date.UTC(2027, 0, 1, 8, 0, 0); // end of 31 Dec 2026 in Vancouver (PST, UTC-8)
    const days = Math.ceil((close - Date.now()) / 86400000);
    const genesis = days > 0 ? `${plural(days, "day", "days")} left to earn Genesis Member: boxes enrolled by the end of 31 December 2026, Vancouver time.` : "The Genesis Member window closed at the end of 31 December 2026, Vancouver time.";

    v.append(
      h("section", {},
        h("p", { class: "eyebrow" }, "Share"),
        h("h1", {}, "Share your computer"),
        h("p", { class: "lead" }, "Your computer answers other people's requests with a model you choose. It connects out to the network and opens no port. You do not need a graphics card or an engineering background."),
        h("div", { class: "grid g3" },
          h("div", { class: "card" }, h("h2", { style: "font-size:1.15rem" }, "Share a dedicated computer"), h("p", { class: "muted" }, "A Mac, Linux or Windows machine that runs a model and stays on. It appears on the dashboard and can earn badges."), h("button", { type: "button", class: "btn tonal", onclick: () => { const t = $("#share-steps"); t.scrollIntoView(); const hd = $("h2", t); hd.tabIndex = -1; hd.focus({ preventScroll: true }); } }, "See the steps")),
          h("div", { class: "card" }, h("h2", { style: "font-size:1.15rem" }, "Share a browser tab"), h("p", { class: "muted" }, "Open BrowserNode.exe and run a small model in your browser. Testing needs no key; joining the pool needs a peer-vouched key or a box owner key."), ext(`${CT}/browser-node`, "Open BrowserNode.exe", "btn")),
          h("div", { class: "card" }, h("h2", { style: "font-size:1.15rem" }, "Support with money"), h("p", { class: "muted" }, "Voluntary donations fund gateways, hosting, security work and workshops. They confer no ownership, governance rights or compute credits, and no tax receipt."), ext(`${CT}/donate`, "Support Public AI", "btn")))),

      h("section", {},
        h("h2", {}, "What can my computer serve?"),
        h("p", { class: "muted" }, "Pick your computer's memory. These are the machines with that much memory on the network, and what they serve."),
        seg, h("div", { style: "margin-top:16px" }, memOut),
        h("p", { class: "small muted" }, inferred("Rule of thumb"), " At 4-bit, a model needs roughly 0.6 GB of memory for each billion parameters, plus room for its context. A 9B model fits in 16 GB; a 4B model fits in 8 GB.")),

      h("section", { id: "share-steps" },
        h("h2", {}, "The steps"),
        h("ol", { class: "steps" }, G.share.steps.map((st, i) => h("li", {}, h("h3", {}, st.t), h("p", { class: "muted" }, st.d),
          i === 2 ? h("div", { class: "card", style: "margin-top:12px" },
            h("h4", {}, "Write the invite request"),
            h("div", { class: "grid g2" }, h("label", { class: "field" }, "Your name", f.name), h("label", { class: "field" }, "Computer and memory", f.comp), h("label", { class: "field" }, "Model you plan to share", f.model)),
            h("p", { class: "small muted" }, "The box name comes from the checker in the next step. Nothing is sent until you press Send in your own email app."), mail) : null,
          i === 3 ? h("div", { class: "card", style: "margin-top:12px" },
            h("div", { class: "grid g2" }, h("label", { class: "field" }, "Box name", nameIn, nameOut), h("label", { class: "field" }, "Location (optional)", placeIn, placeOut)),
            h("div", { style: "margin-top:16px" }, platList, platPanel)) : null)))),

      h("section", {},
        h("h2", {}, "Badges you can earn"),
        h("p", { class: "callout good" }, genesis),
        ladderSVG(),
        h("p", { class: "small muted" }, "Rule badges are awarded by the gateway from its own records. EoW Founder, EoW Member and Community Builder are granted by the Foundation. ", ext(`${CT}/badges`, "See all badges"))),

      h("section", { class: "callout" },
        h("h2", {}, "Before you share"),
        h("ul", {},
          h("li", {}, "Your computer will read the prompts it answers. Treat them with care and keep no copies."),
          h("li", {}, "The agent connects out over a secure connection; the engine listens only on your computer's own loopback address (127.0.0.1)."),
          h("li", {}, "The box serves only while ct-agent runs. Stop it with Ctrl-C."),
          h("li", {}, "The ledger counts what your box answers for others; your own calls show on your profile but not on the leaderboard."))));
  }

  function ladderSVG() {
    const rungs = D.badges.filter(b => b.type === "rule").sort((a, b) => a.step - b.step || (a.deadline ? -1 : 1));
    const labels = { "genesis-member": "When you enrol", "gpu-contributor": "When you enrol", "compute-provider": "First answered call", "network-node": "24 hours online", "public-ai-supporter": "100 calls answered", "friend-bringer": "A friend's box answers" };
    const W = 360, rowH = 66, H = rungs.length * rowH + 10;
    const svg = s("svg", { class: "ladder", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": "ladder-t" });
    svg.append(s("title", { id: "ladder-t" }, "Badge ladder: " + rungs.map(r => `${r.name}, ${labels[r.id]}`).join("; ")));
    svg.append(s("path", { class: "line", d: `M24 ${rowH / 2} V${H - rowH / 2 - 4}` }));
    rungs.forEach((r, i) => {
      const y = i * rowH + 6;
      svg.append(s("circle", { class: "num", cx: 24, cy: y + 24, r: 14 }), s("text", { class: "numt", x: 24, y: y + 28, "text-anchor": "middle" }, String(i + 1)),
        s("rect", { class: "rung" + (r.deadline ? " time" : ""), x: 50, y, width: W - 54, height: 54, rx: 12 }),
        s("text", { x: 64, y: y + 22 }, r.name), s("text", { class: "sub", x: 64, y: y + 41 }, labels[r.id] + (r.deadline ? " · until 31 Dec 2026" : "")));
    });
    return h("div", { class: "card", style: "max-width:480px" }, svg);
  }

  /* ================= LEARN ================= */
  function renderLearn(v, q) {
    const secs = [["patterns", "Patterns"], ["system", "System map"], ["built", "What people built"], ["privacy", "Trust and privacy"], ["rules", "Rules and numbers"], ["glossary", "Glossary"], ["resources", "Resources"], ["about", "About this guide"]];
    v.append(
      h("p", { class: "eyebrow" }, "Learn"),
      h("h1", {}, "How the network works, and what it shows"),
      h("p", { class: "lead" }, "Patterns found in the data, the system as a map, the rules in plain words, and every resource in one place."),
      h("nav", { class: "subnav", "aria-label": "On this page" }, h("div", { class: "chips" }, secs.map(([id, l]) => h("a", { class: "chip", href: `#/learn?s=${id}` }, l)))),
      patternsSec(), systemSec(), builtSec(), privacySec(), rulesSec(), glossarySec(), resourcesSec(), aboutSec());
    learnScroll(q);
  }
  renderLearn.keep = true;
  renderLearn.update = (v, q) => learnScroll(q);
  function learnScroll(q) {
    const id = q.get("s"); if (!id) return;
    const el = document.getElementById("l-" + id); if (!el) return;
    el.scrollIntoView({ block: "start" }); const hd = $("h2", el); if (hd) { hd.tabIndex = -1; hd.focus({ preventScroll: true }); }
  }
  const sec = (id, title, ...kids) => h("section", { id: "l-" + id, class: "block" }, h("h2", {}, title), ...kids);

  function patternsSec() {
    return sec("patterns", "Patterns in the network",
      h("p", { class: "muted" }, `Twelve findings from the figures read on ${D.read.label}. Open one for the evidence and what it means for you.`),
      h("div", { class: "grid" }, G.patterns.map((p, i) => h("details", { class: "card pattern", open: i < 2 },
        h("summary", {}, h("span", {}, h("span", { class: "kind" }, p.kind), h("h3", {}, p.title)), icon("chev", "chev")),
        h("p", {}, p.body),
        p.evidence.length ? h("p", { class: "small" }, h("span", { class: "muted" }, "Machines: "), p.evidence.map((id, k) => [k ? ", " : "", h("a", { href: `#/machines?box=${id}` }, boxById(id).name)])) : null,
        h("p", { class: "use callout good" }, h("b", {}, "What it means for you. "), p.use)))));
  }

  function systemSec() {
    const S = G.system;
    const detail = h("div", { class: "callout", "aria-live": "polite" }, h("p", {}, "Choose a part of the map to read what it does."));
    const W = 1100, H = 340, bw = 196, bh = 54;
    const svg = s("svg", { class: "sysmap", viewBox: `-10 -10 ${W + 20} ${H + 10}`, role: "group", "aria-label": "System map of Community Tokens. Each part is a button." });
    const defs = s("defs", {}); const mk = s("marker", { id: "arr", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }); mk.append(s("path", { d: "M0 0 10 5 0 10z" })); defs.append(mk); svg.append(defs);
    const N = Object.fromEntries(S.nodes.map(n => [n.id, n]));
    const cx = n => n.x + bw / 2, cy = n => n.y + bh / 2;
    function edgePt(a, b) {
      const dx = cx(b) - cx(a), dy = cy(b) - cy(a);
      const tx = dx ? (bw / 2) / Math.abs(dx) : Infinity, ty = dy ? (bh / 2) / Math.abs(dy) : Infinity; const t = Math.min(tx, ty);
      return [cx(a) + dx * t, cy(a) + dy * t];
    }
    S.edges.forEach(([a, b, l]) => {
      const A = N[a], B = N[b]; const [x1, y1] = edgePt(A, B), [x2, y2] = edgePt(B, A);
      const vert = Math.abs(x2 - x1) < Math.abs(y2 - y1); svg.append(s("line", { class: "edge", x1, y1, x2, y2, "marker-end": "url(#arr)" }), s("text", { class: "elbl", x: (x1 + x2) / 2 + (vert ? 8 : 0), y: (y1 + y2) / 2 + (vert ? 4 : -7), "text-anchor": vert ? "start" : "middle" }, l));
    });
    const outs = id => S.edges.filter(e => e[0] === id).map(([, b, l]) => `${l} → ${N[b].label}`);
    const listHost = h("ul", { class: "maplist", role: "list" }, S.nodes.map(n => {
      const body = h("div", { class: "mapbody", id: "mapbody-" + n.id, hidden: true }, h("p", {}, n.body));
      const b = h("button", { type: "button", class: "mapitem", "aria-expanded": "false", "aria-controls": body.id }, h("b", {}, n.label), h("span", { class: "small muted" }, n.sub),
        outs(n.id).length ? h("span", { class: "small" }, outs(n.id).join(" · ")) : null);
      b.addEventListener("click", () => {
        const open = b.getAttribute("aria-expanded") !== "true";
        $$(".mapitem", listHost).forEach(x => x.setAttribute("aria-expanded", "false")); $$(".mapbody", listHost).forEach(x => { x.hidden = true; });
        b.setAttribute("aria-expanded", String(open)); body.hidden = !open;
        if (open) { detail.replaceChildren(h("p", {}, h("b", {}, n.label + ". "), n.body)); keepClear(b.parentElement); }
      });
      return h("li", {}, b, body);
    }));
    S.nodes.forEach(n => {
      const g = s("g", { class: "node", role: "button", tabindex: "0", "aria-pressed": "false", "aria-label": `${n.label}: ${n.sub}` });
      g.append(s("rect", { x: n.x, y: n.y, width: bw, height: bh, rx: 12 }), s("text", { x: n.x + 12, y: n.y + 23 }, n.label), s("text", { class: "sub", x: n.x + 12, y: n.y + 41 }, n.sub));
      const pick = () => { $$(".node", svg).forEach(x => x.setAttribute("aria-pressed", "false")); g.setAttribute("aria-pressed", "true"); detail.replaceChildren(h("p", {}, h("b", {}, n.label + ". "), n.body)); };
      g.addEventListener("click", pick); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      svg.append(g);
    });
    return sec("system", "The system as a map",
      h("p", { class: "muted" }, "Who does what, and what flows between them. Arrows show the direction of each flow."),
      h("div", { class: "card mapwide", style: "overflow-x:auto" }, h("div", { style: "min-width:760px" }, svg)), h("div", { class: "mapnarrow" }, h("p", { class: "small muted" }, "Each part, with the arrows that leave it. Tap a part to read what it does."), listHost), h("div", { class: "mapwide" }, detail),
      h("h3", { style: "margin-top:24px" }, "The loops that keep it going, or hold it back"),
      h("div", { class: "loops" }, S.loops.map(l => h("div", { class: "card tight loop" }, h("b", {}, `${l.id} · ${l.name}`), h("span", { class: "small muted" }, l.kind === "reinforcing" ? "Reinforcing: grows on itself" : "Balancing: limits growth"), h("p", { class: "small", style: "margin:8px 0 0" }, l.text)))),
      h("p", { class: "small muted", style: "margin-top:12px" }, inferred(), " The loops are this guide's systems reading of the parts described on the source pages."),
      h("details", { class: "card", style: "margin-top:16px" }, h("summary", {}, "Read the map as a list"), h("dl", { class: "gloss" }, S.nodes.map(n => h("div", {}, h("dt", {}, n.label), h("dd", {}, n.body))))));
  }

  function builtSec() {
    return sec("built", "What people built with it",
      h("p", { class: "muted" }, "The six live builds on the showcase, and what each one teaches."),
      h("div", { class: "grid g2" }, D.showcase.map(sc => h("article", { class: "card" },
        h("h3", {}, sc.title), h("p", { class: "muted" }, sc.summary),
        h("p", { class: "small" }, h("b", {}, "Ran on: "), sc.split.map(([id, n, m], i) => [i ? "; " : "", h("a", { href: `#/machines?box=${id}` }, boxById(id).name), n ? ` ${fmt(n)} tasks` : "", ` (${m})`])),
        h("p", { class: "callout good small" }, sc.lesson),
        h("div", { class: "btnrow" }, ext(`${CT}/api/showcase/${sc.id}/preview`, "Open preview", "btn text"))))));
  }

  function privacySec() {
    return sec("privacy", "Trust and privacy",
      h("div", { class: "grid g2" },
        h("div", { class: "card" }, h("h3", {}, "What the key notice says"), h("blockquote", { class: "muted", style: "margin:0" }, "“Your prompts are processed on the producer's own computer, which can read them. Tool calls run on an Execution Node, whose operator can read and keep the arguments and results and can change the results. Do not send personal or confidential information. Use is subject to fair-use limits and may be logged as counts, never as text.”"), h("p", { class: "small" }, ext(`${CT}/#get-an-api-key`, "Source"))),
        h("div", { class: "card" }, h("h3", {}, "What the Messenger says"), h("blockquote", { class: "muted", style: "margin:0" }, "“This conversation stays in this tab; saved files stay on your device, hold the conversation, and leave out your API key. The ledger records token counts only.”"), h("p", { class: "small" }, ext(`${CT}/messenger`, "Source"))),
        h("div", { class: "card" }, h("h3", {}, "Who can see what"),
          h("dl", { class: "dl" },
            h("dt", {}, "The volunteer's computer"), h("dd", {}, "Your prompt and its answer."),
            h("dt", {}, "Execution Node operator"), h("dd", {}, "Tool arguments and results, and can change results."),
            h("dt", {}, "The ledger"), h("dd", {}, "Box, model, tokens in and out, time to first token, duration. No text."),
            h("dt", {}, "Your browser tab"), h("dd", {}, "With BrowserNode's local test, everything stays on your device."))),
        h("div", { class: "card" }, h("h3", {}, "How access is earned"),
          h("ol", { class: "notes" },
            h("li", {}, "Anyone can get a key and use the boxes."),
            h("li", {}, "Sharing a box needs an invite code from the Foundation."),
            h("li", {}, "Box owners vouch for keys and boxes they trust."),
            h("li", {}, "A vouched key unlocks approved community tools on /mcp and lets a browser tab join the pool."),
            h("li", {}, "A revoked key or vouch disconnects a browser tab at once."))),
        h("div", { class: "card" }, h("h3", {}, "What this guide keeps"), h("p", { class: "muted" }, "Your saved plan and theme choice, in this browser's local storage. Nothing is sent anywhere. Clearing your browser's site data removes them."))));
  }

  function rulesSec() {
    return sec("rules", "Rules and numbers", h("div", { class: "card" }, h("dl", { class: "dl" }, G.rules.map(r => [h("dt", {}, r.k), h("dd", {}, r.v)]))));
  }
  function glossarySec() {
    const qIn = h("input", { type: "search", placeholder: "Find a term", "aria-label": "Find a term in the glossary" });
    const dl = h("dl", { class: "gloss" });
    const draw = () => { const t = qIn.value.toLowerCase(); dl.replaceChildren(...G.glossary.filter(g => !t || (g.t + g.d).toLowerCase().includes(t)).map(g => h("div", {}, h("dt", {}, g.t), h("dd", {}, g.d.startsWith("Our reading:") ? [inferred(), " ", g.d.replace(/^Our reading:\s*/, "")] : g.d)))); };
    qIn.addEventListener("input", draw); draw();
    return sec("glossary", "Glossary", h("p", { class: "muted" }, "The words you will meet on the site, in plain English."), h("div", { style: "max-width:420px;margin-bottom:12px" }, qIn), dl);
  }
  function resourcesSec() {
    return sec("resources", "Every resource in one place",
      h("div", { class: "grid g2" }, G.resources.map(g => h("div", { class: "card" }, h("h3", {}, g.group),
        h("ul", { class: "reslist" }, g.items.map(r => h("li", {}, ext(r.u, r.t), h("p", { class: "small muted", style: "margin:2px 0 0" }, r.d))))))));
  }
  function aboutSec() {
    return sec("about", "About this guide",
      h("div", { class: "grid g2" },
        h("div", { class: "card" }, h("h3", {}, "Where the facts come from"),
          h("p", { class: "muted" }, `Every page below was read in full on ${D.read.label}, as rendered in a browser. Notes marked `, inferred(), " are this guide's own reading."),
          h("ul", { class: "reslist" }, D.sources.map(src => h("li", {}, ext(src.url, src.title)))),
          h("p", { class: "small muted" }, "Also read: the twelve hero profiles at communitytokens.org/hero/<box>.")),
        h("div", { class: "card" }, h("h3", {}, "What could not be confirmed"), h("ul", { class: "notes" }, G.unconfirmed.map(u => h("li", {}, u)))),
        h("div", { class: "card" }, h("h3", {}, "Independence and licences"),
          h("p", { class: "muted" }, "This is an independent guide, not an official Community Tokens page. Community Tokens' code is under AGPL-3.0; its artwork, mascots, badges and branding are under CC BY-NC-ND 4.0, so this guide uses none of them. Its drawings and icons are original."),
          h("p", { class: "muted" }, "The guide is a static site: it makes no requests to communitytokens.org or anyone else, and it does not send your requests anywhere. You copy a request and run it yourself."))));
  }

  /* ---------- Boot ---------- */
  async function boot() {
    initTheme();
    $("#sheet").addEventListener("click", e => { if (e.target.closest("[data-close]") || e.target === e.currentTarget) $("#sheet").close(); });
    try {
      const [n, g] = await Promise.all([fetch("data/network.json").then(r => r.json()), fetch("data/guide.json").then(r => r.json())]);
      D = n; G = g;
    } catch (e) {
      $("#view").replaceChildren(h("p", { class: "empty" }, "The guide's data did not load. Reload the page to try again."));
      return;
    }
    $("#readlabel").textContent = D.read.label;
    $(".skip").addEventListener("click", e => { e.preventDefault(); const m = $("#main"); m.focus({ preventScroll: true }); m.scrollIntoView({ block: "start" }); });
    document.addEventListener("focusin", keepFocusClear);
    window.addEventListener("hashchange", route);
    route();
  }
  boot();
})();
