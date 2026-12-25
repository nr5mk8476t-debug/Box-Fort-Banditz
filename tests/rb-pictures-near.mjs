// RB36: a place's own picture is only full size near it (render/picture.ts). Does it come, go, and look the same? OLD=<another build> also saves its views, to compare with rb-same-look.py.
// node tests/rb-pictures-near.mjs <dir>   (preview on 4183)
import { chromium } from "playwright"; import { mkdirSync } from "node:fs";
const OUT = process.argv[2] ?? "pics", b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); let bad = 0;
const ok = (c, n) => { console.log(`  ${c ? "ok  " : "FAIL"} ${n}`); if (!c) bad++; };
async function run(base, name, fresh) { const dir = `${OUT}/${name}`; mkdirSync(dir, { recursive: true }); const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), errs = []; p.setDefaultTimeout(150000); p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/404|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto(`${base}/?solo&test=1&map=city&clock=manual&bots=0&rounds=0&hour=10&name=B&sight=0`); await p.waitForFunction(() => window.__rb?.status() === "live" && __rb.warmed()); await p.addStyleTag({ content: "#hud,#perf,#banner,#label,#clock,#hint{display:none!important}" });
  const pics = () => p.evaluate(() => __rb.pictures()), settle = async (k, want) => { for (let i = 0; i < 60; i++) { await p.evaluate(() => __rb.advance(1)); if ((await pics())[k].state === want) return true; await p.waitForTimeout(40); } return false; };
  if (fresh) { const l = await pics(); ok(l.length === 2, `two places with a picture of their own (${l.length})`); }
  const which = { bearly: 0, bowl: 1 };
  for (const id of ["bearly", "bowl"]) { const s = await p.evaluate((id) => __rb.shopSite(id), id), at = (u, v) => [s.x0 + s.ux * u + s.vx * v, s.z0 + s.uz * u + s.vz * v], mid = at(11, 1);
    for (const [n, v, h, full] of [["near", -9, 3, true], ["over-the-road", -50, 14, true], ["far", -100, 24, false]]) { const [x, z] = at(11, v); await p.evaluate((c) => __rb.spectate(c), [x, h, z, mid[0], 3, mid[1], n === "far" ? 20 : 60]); await p.evaluate(() => __rb.advance(2));
      if (fresh) { const got = await settle(which[id], full ? "full" : "small"), l = await pics(); ok(got, `${id}, ${n}: ${l.map((q) => q.state).join(" / ")}, ${l.reduce((a, q) => a + q.mb, 0).toFixed(1)} MB`); }
      await p.evaluate(() => __rb.advance(1)); await p.screenshot({ path: `${dir}/${id}-${n}.png` }); } }
  if (!fresh) console.log("  (the old build's own warnings: " + [...new Set(errs)].slice(0, 3).join(" | ") + ")");
  if (fresh) { const l = await pics(); console.log("  its worst frame on this machine:", l.map((q) => q.worst.toFixed(1) + " ms").join(", ")); const mine = errs.filter((e) => !/already non-indexed/.test(e)); /* (that one is older than this: see the old build's) */ ok(!mine.length, "no errors " + [...new Set(mine)].slice(0, 3).join(" | ")); } }
await Promise.all([run(process.env.BASE ?? "http://localhost:4183", "new", true), process.env.OLD && run(process.env.OLD, "old", false)]);
await b.close(); console.log(bad ? "SOMETHING FAILED" : "ALL OK"); process.exit(bad ? 1 : 0);
