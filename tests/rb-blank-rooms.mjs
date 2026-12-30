// Does the game ever show an empty frame? Stands in room after room of the police station (and turns about), and after each
// step reads the drawn picture back from the graphics card in the same breath as the frame, AND takes a screenshot. An empty
// frame in the first is the game's fault; one only in the second is the camera's.
//   node tests/rb-blank-rooms.mjs [rounds]          (vite preview on 4183, or BASE=...)
import { chromium } from "playwright";
const N = Number(process.argv[2] ?? 4), BASE = process.env.BASE ?? "http://localhost:4183";
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), page = await b.newPage({ viewport: { width: 1600, height: 900 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.goto(`${BASE}/?map=city&test=1&solo&bots=0&clock=manual`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
await page.evaluate(() => window.__rb.advance(30));
const st = (await page.evaluate(() => window.__rb.map())).shops.find((s) => s.id === "police");
const X = (v) => st.door[0] - 1.5 - v, Z = (u) => st.door[1] + (u - 12);
const SPOTS = [[12, -11, 12, 0], [12, 0.8, 12, 6], [11.5, 9.2, 4, 18], [14.9, 9, 21, 12], [10.2, 13, 12.6, 7.6], [9, 7, 15.5, 0.2], [15.2, 17.9, 22, 18.5], [22, 20.6, 17.5, 15.2], [14.9, 17.9, 22, 18.5]];
let looks = 0, empty = 0, shot = 0;
for (let r = 0; r < N; r++) for (const [u, v, tu, tv] of SPOTS) {
  const x = X(v), z = Z(u), yaw = Math.atan2(X(tv) - x, Z(tu) - z);
  await page.evaluate(([a, c, y]) => { window.__rb.place(window.__rb.slot(), a, c, 0); window.__rb.look(y, 0); window.__rb.drive({ yaw: y, pitch: 0 }); }, [x, z, yaw]);
  for (let k = 0; k < 3; k++) {
    const kinds = await page.evaluate(() => {
      window.__rb.advance(4);
      const c = document.getElementById("view");
      const t = document.createElement("canvas"); t.width = 64; t.height = 36; const g = t.getContext("2d"); g.drawImage(c, 0, 0, 64, 36);
      const d = g.getImageData(0, 0, 64, 36).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
      return s.size;
    });
    const png = await page.screenshot({ clip: { x: 500, y: 200, width: 600, height: 300 } }); looks++;
    if (kinds < 4) { empty++; console.log("GAME drew nothing", r, u, v, "colours", kinds, "size", png.length); }
    if (png.length < 1500) { shot++; console.log("small screenshot", r, u, v, png.length, "colours drawn", kinds); }
  }
}
console.log(`${looks} looks: ${empty} empty frames from the game, ${shot} empty screenshots`);
await b.close();
