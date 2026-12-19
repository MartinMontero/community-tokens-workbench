// Checks WCAG 2.2 contrast for every colour pair the stylesheet uses, in light and dark themes.
// Usage: node tools/contrast.mjs site/public/app.css
import { readFileSync } from "node:fs";
const css = readFileSync(process.argv[2], "utf8");
const block = sel => { const i = css.indexOf(sel); const start = css.indexOf("{", i) + 1; let depth = 1, j = start; while (depth) { if (css[j] === "{") depth++; if (css[j] === "}") depth--; j++; } return css.slice(start, j - 1); };
const vars = txt => Object.fromEntries([...txt.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map(m => [m[1], m[2]]));
const light = vars(block(":root {"));
const dark = { ...light, ...vars(block(':root[data-theme="dark"]')) };
const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const TEXT = 4.5, UI = 3;
const pairs = [
  ["text", "bg", TEXT], ["text", "surface", TEXT], ["text", "surface-2", TEXT], ["text", "surface-3", TEXT],
  ["text-2", "bg", TEXT], ["text-2", "surface", TEXT], ["text-2", "surface-2", TEXT], ["text-2", "surface-3", TEXT],
  ["accent", "bg", TEXT], ["accent", "surface", TEXT], ["on-accent", "accent", TEXT], ["on-accent-soft", "accent-soft", TEXT],
  ["link", "bg", TEXT], ["link", "surface", TEXT], ["on-info-soft", "info-soft", TEXT], ["on-warn-soft", "warn-soft", TEXT],
  ["code-text", "code-bg", TEXT], ["off", "surface", TEXT], ["bg", "text", TEXT],
  ["line-strong", "surface", UI], ["line-strong", "bg", UI], ["line-strong", "surface-2", UI], ["accent", "accent-soft", UI], ["accent", "surface-2", UI],
  ["focus", "surface", UI], ["focus", "bg", UI], ["focus", "accent-soft", UI],
  ["k-text", "surface-2", UI], ["k-images", "surface-2", UI], ["k-speech", "surface-2", UI], ["k-transcription", "surface-2", UI], ["k-video", "surface-2", UI], ["text-2", "surface-2", UI]
];
let bad = 0;
for (const [name, theme] of [["light", light], ["dark", dark]]) {
  console.log(`\n${name} theme`);
  for (const [fg, bg, min] of pairs) {
    const r = ratio(theme[fg], theme[bg]); const ok = r >= min; if (!ok) bad++;
    console.log(`${ok ? "ok  " : "FAIL"} ${fg.padEnd(16)} on ${bg.padEnd(12)} ${r.toFixed(2)}:1 (needs ${min}:1)`);
  }
}
console.log(bad ? `\n${bad} pair(s) fail` : "\nAll pairs pass WCAG 2.2 AA");
process.exit(bad ? 1 : 0);
