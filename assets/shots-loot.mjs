// Screenshots of the loot: one sheet per shop tier (every item close up, grouped by shop) and the first-batch line-up.
// Start `npx vite preview --port 4180` in assets/viewer first (after `npm run build`), or set PORT.
//   node assets/shots-loot.mjs <out dir>
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const out = path.resolve(process.argv[2] || "shots");
const port = process.env.PORT || 4180;
fs.mkdirSync(out, { recursive: true });
const table = JSON.parse(fs.readFileSync(new URL("./viewer/public/models/loot/loot.json", import.meta.url)));
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 380, height: 320 } });
p.on("pageerror", (e) => console.log("pageerror:", e.message));
const tmp = fs.mkdtempSync(path.join(out, ".items-"));
for (const id of Object.keys(table)) {
  await p.goto(`http://localhost:${port}/?scene=loot&shot=1&item=${id}`);
  await p.waitForFunction("window.__ready === true", null, { timeout: 30000 });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${tmp}/${id}.png` });
}
const shops = {};
for (const [id, d] of Object.entries(table)) (shops[d.shop] ??= { name: d.shopName || "STREET JUNK (bins, yards, alleys)", tier: d.shopTier || "street", ids: [] }).ids.push(id);
const order = ["pocket", "hands", "heave", "drag"];
for (const tier of ["low", "mid", "high", "street"]) {
  const rows = Object.values(shops).filter((s) => s.tier === tier);
  if (!rows.length) continue;
  const html = `<body style="margin:0;padding:10px;background:#16161c;font:700 22px system-ui;color:#fff;width:${6 * 384}px">` + rows.map((s) =>
    `<div style="margin:14px 0 6px">${s.name} <span style="opacity:.6;font-weight:400">${tier === "street" ? "" : tier + "-end"}</span></div>
     <div style="display:flex;flex-wrap:wrap;gap:4px">${s.ids.sort((a, c) => order.indexOf(table[a].tier) - order.indexOf(table[c].tier))
      .map((id) => `<img src="${id}.png" style="${table[id].centrepiece ? "outline:4px solid #ffd23f;outline-offset:-4px" : ""}">`).join("")}</div>`).join("") + "</body>";
  fs.writeFileSync(`${tmp}/s.html`, html);
  await p.setViewportSize({ width: 6 * 384 + 20, height: 400 });
  await p.goto(`file://${tmp}/s.html`);
  await p.screenshot({ path: `${out}/loot-${tier}.png`, fullPage: true });
}
fs.rmSync(tmp, { recursive: true });
await b.close();
console.log(Object.keys(table).length, "items");
