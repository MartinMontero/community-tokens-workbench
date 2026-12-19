// Checks the two data files before deploy. Run: node scripts/validate.mjs
// Exits with code 1 and lists every problem if anything is wrong.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "data");
const N = JSON.parse(readFileSync(join(root, "network.json"), "utf8"));
const G = JSON.parse(readFileSync(join(root, "guide.json"), "utf8"));
const problems = [];
const CAPS = new Set(["text", "images", "speech", "transcription", "video"]);
const ids = new Set();
for (const b of N.boxes) {
  const at = `box ${b.id}`;
  if (!/^[a-z0-9-]{3,32}$/.test(b.id)) problems.push(`${at}: id breaks the box-name rule`);
  if (ids.has(b.id)) problems.push(`${at}: duplicate id`); ids.add(b.id);
  for (const f of ["name", "chip", "os", "engine", "status", "cls"]) if (!b[f]) problems.push(`${at}: missing ${f}`);
  if (!["online", "offline"].includes(b.status)) problems.push(`${at}: status must be online or offline`);
  if (typeof b.memoryGB !== "number") problems.push(`${at}: memoryGB must be a number`);
  if (!b.models?.length) problems.push(`${at}: needs at least one model`);
  for (const c of b.caps || []) if (!CAPS.has(c)) problems.push(`${at}: unknown capability ${c}`);
  if (!b.notes?.length) problems.push(`${at}: needs notes`);
  for (const bd of b.badges || []) if (!/^\d{4}-\d{2}-\d{2}$/.test(bd.awarded)) problems.push(`${at}: badge ${bd.id} date must be YYYY-MM-DD`);
}
const badgeIds = new Set(N.badges.map(b => b.id));
for (const b of N.boxes) {
  for (const v of b.vouchedBy) if (!ids.has(v)) problems.push(`box ${b.id}: vouchedBy ${v} is not a box`);
  for (const bd of b.badges) if (!badgeIds.has(bd.id)) problems.push(`box ${b.id}: unknown badge ${bd.id}`);
}
const scIds = new Set(N.showcase.map(s => s.id));
for (const b of N.boxes) for (const s of b.showcase) if (!scIds.has(s)) problems.push(`box ${b.id}: unknown showcase ${s}`);
for (const s of N.showcase) for (const [id] of s.split) if (!ids.has(id)) problems.push(`showcase ${s.id}: ${id} is not a box`);
for (const m of N.models) for (const id of m.boxes) {
  if (!ids.has(id)) problems.push(`model ${m.name}: ${id} is not a box`);
  else if (!N.boxes.find(b => b.id === id).models.some(x => x.name === m.name)) problems.push(`model ${m.name}: box ${id} does not list it`);
}
const listed = new Set(N.boxes.flatMap(b => b.models.map(m => m.name)));
for (const name of listed) if (!N.models.some(m => m.name === name)) problems.push(`model ${name} is on a box but missing from the models list`);
const mem = N.boxes.reduce((a, b) => a + b.memoryGB, 0);
if (mem !== N.stats.memoryTotal) problems.push(`memory total ${mem} does not match stats.memoryTotal ${N.stats.memoryTotal}`);
const online = N.boxes.filter(b => b.status === "online");
if (online.length !== N.stats.boxesOnline) problems.push(`online count ${online.length} does not match stats.boxesOnline`);
for (const s of N.sources) if (!/^https:\/\//.test(s.url)) problems.push(`source ${s.id}: url must be https`);

const endpoints = new Set(Object.keys(G.endpoints));
const jobIds = new Set();
for (const j of G.jobs) {
  if (jobIds.has(j.id)) problems.push(`job ${j.id}: duplicate`); jobIds.add(j.id);
  for (const c of j.caps) if (!CAPS.has(c)) problems.push(`job ${j.id}: unknown capability ${c}`);
  if (j.endpoint && !endpoints.has(j.endpoint)) problems.push(`job ${j.id}: unknown endpoint ${j.endpoint}`);
  for (const f of ["title", "plain", "how", "tip", "start"]) if (!j[f]) problems.push(`job ${j.id}: missing ${f}`);
}
for (const p of G.patterns) for (const id of p.evidence) if (!ids.has(id)) problems.push(`pattern ${p.id}: ${id} is not a box`);
const nodes = new Set(G.system.nodes.map(n => n.id));
for (const [a, b] of G.system.edges) if (!nodes.has(a) || !nodes.has(b)) problems.push(`system edge ${a}→${b}: unknown node`);
for (const g of G.resources) for (const r of g.items) if (!/^https:\/\//.test(r.u)) problems.push(`resource ${r.t}: url must be https`);
const all = JSON.stringify([N, G]);
if (/localhost|127\.0\.0\.1:\d/.test(all)) problems.push("data mentions a localhost address");

if (problems.length) { console.error(problems.join("\n")); console.error(`\n${problems.length} problem(s).`); process.exit(1); }
console.log(`OK: ${N.boxes.length} machines, ${N.models.length} models, ${G.jobs.length} jobs, ${G.patterns.length} patterns, ${N.showcase.length} showcase builds.`);
