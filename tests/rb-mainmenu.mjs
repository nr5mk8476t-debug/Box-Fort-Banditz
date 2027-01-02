// A3: THE SIGNPOST main menu, used like a person would: every sign and card, the keyboard, solo, a room made and
// joined, in and out of a match again and again, the music (never two copies), small and ultrawide screens, reduced
// motion, a hidden tab, and the gags' schedule and clean-up.
// Usage: node tests/rb-mainmenu.mjs <dir>   (preview on 4183 and the signalling server on 2567)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "menu", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const errors = [];
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };
const fresh = async (opts = {}, extra = "") => {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, ...opts });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|WebSocket|ERR_/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}/?test=1&map=city&visit=0&sky=day${extra}`);
  await page.waitForFunction(() => window.__rb?.menu?.state(), null, { timeout: 120000 });
  return page;
};
const shown = (page, id) => page.evaluate((id) => !document.getElementById(id).classList.contains("hidden"), id);
const ms = (page) => page.evaluate(() => window.__rb.musicState());

const PART = process.env.PART; // (signs: the signs, solo and the music; rooms: the rest; both when not given. Run them side by side.)
if (PART !== "rooms") {
// ------------------------------------------------------------------ the signs, the cards, the keyboard
let page = await fresh();
check("the title is up with its seven signs", (await shown(page, "title")) && (await page.locator("#main-menu .sign").count()) === 7);
check("the logo, the note and the build number are there", (await page.locator("#mm-logo .mascot").count()) === 1 && (await page.locator("#mm-note").isVisible()) && /build /.test(await page.textContent("#build")));
const boxOf = (sel) => page.locator(sel).boundingBox();
const play = await boxOf("#m-play"), joinB = await boxOf("#m-join");
check("PLAY is the biggest sign", play.width * play.height > 1.4 * joinB.width * joinB.height);
check("the signs keep to the left third: two thirds of the screen is city", (await page.evaluate(() => Math.max(...[...document.querySelectorAll("#main-menu .sign")].map((b) => b.getBoundingClientRect().right)))) < 1600 * 0.4);
await page.screenshot({ path: join(OUT, "ui-1-the-menu.png") });
await page.hover("#m-play"); await page.waitForTimeout(250);
const hov = await boxOf("#m-play");
check("hovering a sign makes it bigger", hov.width > play.width * 1.03);
await page.screenshot({ path: join(OUT, "ui-2-hover-play.png") });
await page.mouse.move(1200, 500);
await page.focus("#m-play"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown");
check("the arrow keys walk down the post", (await page.evaluate(() => document.activeElement.id)) === "m-custom");
await page.keyboard.press("ArrowUp");
check("and back up", (await page.evaluate(() => document.activeElement.id)) === "m-join");
await page.waitForTimeout(200);
await page.screenshot({ path: join(OUT, "ui-3-keyboard-focus.png") });
check("the focused sign shows a clear ring", (await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)) === "solid");
await page.keyboard.press("Enter"); await page.waitForTimeout(300);
check("Enter opens that sign's card, with the typing box ready", (await shown(page, "card-join")) && (await page.evaluate(() => document.activeElement.id)) === "joincode");
await page.click("#join");
check("JOIN with no code says what to do", /room code/.test(await page.textContent("#err")));
await page.screenshot({ path: join(OUT, "ui-4-join-card.png") });
await page.keyboard.press("Escape");
check("Escape shuts the card and gives the sign back the focus", !(await shown(page, "card-join")) && (await page.evaluate(() => document.activeElement.id)) === "m-join");
for (const [sign, card] of [["m-play", "card-play"], ["m-custom", "card-custom"], ["m-new", "card-new"], ["m-credits", "card-credits"]]) {
  await page.click("#" + sign); await page.waitForTimeout(260);
  const up = await shown(page, card), one = (await page.locator(".mcard:not(.hidden)").count()) === 1;
  if (card !== "card-join") await page.screenshot({ path: join(OUT, `ui-5-${card}.png`) });
  check(`${sign} opens ${card}, and only that`, up && one);
}
await page.click("#card-credits [data-close]");
check("a card's cross shuts it", (await page.locator(".mcard:not(.hidden)").count()) === 0);
await page.click("#m-new"); await page.waitForTimeout(200); // (the taped note itself has gone to the TEST YARD since RB25)
check("the sign opens WHAT'S NEW", await shown(page, "card-new"));
await page.click("#btn-settings"); await page.waitForTimeout(150);
check("SETTINGS opens (and shuts the card)", (await shown(page, "settings")) && !(await shown(page, "card-new")));
await page.screenshot({ path: join(OUT, "ui-6-settings.png") });
await page.click("#btn-settings-close");
await page.click("#btn-how"); await page.waitForTimeout(150);
const how = await shown(page, "how");
await page.click("#btn-how-close");
check("HOW TO PLAY opens and shuts; SETTINGS shut", how && !(await shown(page, "how")) && !(await shown(page, "settings")));

// ------------------------------------------------------------------ the music: once, and only once
await page.waitForTimeout(600);
const m0 = await ms(page);
check("the original title tune is playing", m0.on && m0.wanted && m0.ctx === "running");
await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__rb.music(true); });
const a = await ms(page); await page.waitForTimeout(8000); const b = await ms(page);
const rate = (b.step - a.step) / (b.t - a.t); // (against the AUDIO clock: with no sound card it does not keep wall time)
console.log(`  the tune's steps a second: ${rate.toFixed(2)} (one copy at 104 beats a minute is 6.93; two would be 13.87)`);
check("asked for six more times, it is still ONE copy (under 9: a second copy would make it 13.87)", rate > 5 && rate < 9);
check("it has faded up", b.gate > 0.95);
check("the city's wash is one counted source under it", (await page.evaluate(() => window.__rb.ears().voices)) >= 1);
// (a hidden tab: the audio clock stops)
await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
await page.waitForTimeout(400);
const hid = await ms(page);
await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => false }); document.dispatchEvent(new Event("visibilitychange")); });
await page.waitForTimeout(400);
check("a hidden tab stops the sound; coming back starts it", hid.ctx === "suspended" && (await ms(page)).ctx === "running");

// ------------------------------------------------------------------ solo, and back, again and again
const solo = async (p) => {
  await p.click("#m-play"); await p.fill("#name", "Blake"); await p.click("#solo");
  await p.waitForFunction(() => window.__rb.status() === "live", null, { timeout: 60000 });
  // ("live" comes before the loading curtain lifts: on a slow machine that can be seconds. It must lift, and the time is printed.)
  const t = Date.now(), covered = await p.evaluate(() => !document.getElementById("loading").classList.contains("hidden") || document.getElementById("title").classList.contains("hidden"));
  await p.waitForFunction(() => document.getElementById("title").classList.contains("hidden"), null, { timeout: 30000 });
  console.log(`  (the curtain lifted ${Date.now() - t} ms after the match was live${covered ? "" : "; the menu could still be seen meanwhile"})`);
};
for (let i = 0; i < 3; i++) {
  await solo(page);
  await page.waitForFunction(() => !window.__rb.musicState().on, null, { timeout: 8000 }).catch(() => {}); // (it fades out)
  const st = await page.evaluate(() => ({ menu: window.__rb.menu.state(), title: !document.getElementById("title").classList.contains("hidden"), hud: !document.getElementById("hud").classList.contains("hidden"), music: window.__rb.musicState(), meshes: window.__rb.meshes?.().filter((m) => /cardboard boxes/.test(m.name) && m.visible).length ?? 0 }));
  check(`solo ${i + 1}: in the match, the menu and its scene are gone`, !st.title && st.hud && st.menu === null && st.meshes === 0);
  check(`solo ${i + 1}: the music has stopped`, !st.music.wanted && !st.music.on);
  if (i === 0) { const name = await page.evaluate(() => document.getElementById("roster").textContent); check("the name typed on the card is the player's name", /Blake/.test(name)); }
  // back to the menu (LEAVE reloads the page)
  await page.goto(`${BASE}/?test=1&map=city&visit=${i + 1}&sky=day`);
  await page.waitForFunction(() => window.__rb?.menu?.state(), null, { timeout: 120000 });
  await page.mouse.click(1200, 450); await page.waitForTimeout(3500); /* (not while the page is still loading: a tune that was held up catches up, and that counted as two of them) */
  const back = await ms(page); await page.waitForTimeout(6000); const b2 = await ms(page), r2 = (b2.step - back.step) / (b2.t - back.t);
  check(`back at the menu ${i + 1}: the tune is on again, once (${r2.toFixed(2)} steps a second)`, back.on && r2 > 5 && r2 < 9);
}
await page.context().close();
if (PART === "signs") { check("no errors on any page", errors.length === 0); await browser.close(); console.log(ok ? "MAIN MENU (signs): ALL OK" : "MAIN MENU (signs): FAILED"); process.exit(ok ? 0 : 1); }
}
// ------------------------------------------------------------------ a room made from the menu, and joined from another
const host = await fresh(), guest = await fresh();
await host.click("#m-play"); await host.fill("#name", "Hosty"); await host.click("#host");
await host.waitForFunction(() => window.__rb.status() === "live" && window.__rb.code, null, { timeout: 90000 });
const code = await host.evaluate(() => window.__rb.code);
check(`CREATE ROOM makes a room with a code (${code})`, /^[A-Z0-9]{4,6}$/.test(code));
await guest.click("#m-join"); await guest.fill("#joincode", code); await guest.click("#join");
await guest.waitForFunction(() => window.__rb.status() === "live", null, { timeout: 90000 });
for (const p of [host, guest]) await p.waitForFunction(() => document.querySelectorAll("#roster li").length === 2, null, { timeout: 25000 }).catch(() => {}); // (drawn in software, the loading curtain can take seconds to lift after "live")
check("JOIN GAME with that code puts a second bandit in it", (await host.locator("#roster li").count()) === 2 && (await guest.locator("#roster li").count()) === 2);
await guest.context().close(); await host.context().close();
// an invite link
const inv = await fresh({}, "&room=ABCD");
check("an invite link opens the invitation card", (await shown(inv, "invite")) && (await inv.textContent("#invite-code")) === "ABCD");
await inv.screenshot({ path: join(OUT, "ui-7-invited.png") });
await inv.click("#btn-decline");
check("declining it leaves the menu", !(await shown(inv, "invite")) && (await shown(inv, "title")));
await inv.context().close();

// ------------------------------------------------------------------ screens
for (const [w, h, name] of [[1024, 576, "small"], [1280, 720, "720p"], [1920, 1080, "1080p"], [3440, 1440, "ultrawide"], [1280, 1024, "5-to-4"]]) {
  const p = await fresh({ viewport: { width: w, height: h } });
  await p.waitForTimeout(1100); // (the logo has dropped in)
  await p.waitForFunction(() => [...document.querySelectorAll("#mm-logo span")].every((e) => e.getBoundingClientRect().top >= 0), null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400); // (the logo drops in from above: it is measured once it has landed)
  const r = await p.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()); const all = [...q("#main-menu .sign"), ...q("#mm-logo span")]; const note = q("#mm-note")[0]; return { left: Math.min(...all.map((b) => b.left)), right: Math.max(...all.map((b) => b.right)), top: Math.min(...all.map((b) => b.top)), bottom: Math.max(...q("#main-menu .sign").map((b) => b.bottom)), noteLeft: note.width ? note.left : 1e9, w: innerWidth, h: innerHeight }; });
  check(`${name} (${w} x ${h}): the logo and every sign are on screen, clear of the note`, r.left >= 0 && r.top >= 0 && r.bottom <= r.h && r.right < r.noteLeft && r.right <= r.w);
  if (name !== "ultrawide") check(`${name}: at least half the width is city`, r.right < r.w * 0.5 || name === "5-to-4");
  else check("ultrawide: over two thirds of the width is city", r.right < r.w * 0.34);
  await p.click("#m-play"); await p.waitForTimeout(250);
  const c = await p.locator("#card-play").boundingBox();
  check(`${name}: the PLAY card is on screen`, c.x >= 0 && c.y >= 0 && c.x + c.width <= w && c.y + c.height <= h);
  await p.screenshot({ path: join(OUT, `screen-${name}.png`) });
  await p.context().close();
}

// ------------------------------------------------------------------ reduced motion
const calm = await fresh({ reducedMotion: "reduce" });
const c0 = (await calm.evaluate(() => window.__rb.menu.state())).cam; await calm.waitForTimeout(1500);
const c1 = (await calm.evaluate(() => window.__rb.menu.state())).cam;
check("reduced motion: the camera holds still", c0.every((v, i) => Math.abs(v - c1[i]) < 1e-6));
check("reduced motion: nothing on the menu is animated", await calm.evaluate(() => [".mm-logo", ".mascot .eyes", ".mascot .crown", ".sign"].every((s) => { const cs = getComputedStyle(document.querySelector(s)); return cs.animationName === "none" && (s !== ".sign" || cs.transitionDuration === "0s"); })));
await calm.click("#m-play");
check("reduced motion: the menu still works", await shown(calm, "card-play"));
await calm.context().close();
const moving = await fresh();
// (reduced motion has been the default since RB23.4: this is someone who has switched it off)
await moving.evaluate(() => { const k = "bfb.rb.settings.v1", s = JSON.parse(localStorage.getItem(k) ?? "{}"); localStorage.setItem(k, JSON.stringify({ ...s, reducedMotion: false, cameraRevision: 2 })); });
await moving.reload(); await moving.waitForFunction(() => window.__rb?.menu?.state(), null, { timeout: 120000 });
const dt0 = await moving.evaluate(() => window.__rb.menu.state()), d0 = dt0.cam; await moving.waitForFunction((t) => window.__rb.menu.state().shotT > t + 1.5, dt0.shotT, { timeout: 60000 }); // (a second and a half on the scene's own clock)
const d1 = (await moving.evaluate(() => window.__rb.menu.state())).cam;
check("otherwise the camera drifts, slowly", Math.hypot(d1[0] - d0[0], d1[2] - d0[2]) > 0.01 && Math.hypot(d1[0] - d0[0], d1[2] - d0[2]) < 2);
await moving.context().close();

// ------------------------------------------------------------------ the gags' schedule, on a clock the test turns by hand
const man = await fresh({}, "&clock=manual");
const log = await man.evaluate(async () => {
  const seen = [], gaps = [], rb = window.__rb; let was = -1, quiet = 0, worstActors = 0, leftAfter = 0, cuts = 0, shot = rb.menu.state().shot;
  for (let f = 0; f < 60 * 150; f += 6) {
    rb.menu.run(6);
    const s = rb.menu.state();
    if (s.shot !== shot) { shot = s.shot; cuts++; if (s.props > 0 && s.gag < 0) leftAfter++; }
    if (s.gag >= 0) worstActors = Math.max(worstActors, s.actors);
    if (s.gag !== was) { if (s.gag >= 0) { seen.push(s.gagName); gaps.push(quiet / 10); } else quiet = 0; was = s.gag; }
    if (s.gag < 0) { quiet++; if (s.actors > 0) leftAfter++; }
  }
  return { seen, gaps, worstActors, leftAfter, cuts, played: rb.menu.state().played };
});
console.log(`  150 s of menu: ${log.seen.length} gags (${log.seen.join(", ")}); quiet before each: ${log.gaps.map((g) => g.toFixed(0)).join(", ")} s; ${log.cuts} camera cuts`);
check("several gags in 150 seconds", log.seen.length >= 3 && log.seen.length <= 8);
check("never the same gag twice running", log.seen.every((g, i) => i === 0 || g !== log.seen[i - 1]));
check("the first comes within ten seconds; then 15 to 30 seconds of quiet (longer across a far shot)", log.gaps[0] <= 10 && log.gaps.slice(1).every((g) => g >= 14.5 && g <= 70));
check("never more than four actors", log.worstActors >= 1 && log.worstActors <= 4);
check("when a gag ends its actors are gone, and a camera cut clears what it left lying about", log.leftAfter === 0);
await man.context().close();

check("no errors on any page", errors.length === 0);
if (errors.length) console.log([...new Set(errors)].slice(0, 6).join("\n"));
await browser.close();
console.log(ok ? "MAIN MENU: ALL OK" : "MAIN MENU: FAILED");
process.exit(ok ? 0 : 1);
