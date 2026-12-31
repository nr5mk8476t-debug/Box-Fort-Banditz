// THE CARDBOARD FOLDER (RB31; the box of RB30 before it). TAB opens it: MY STUFF, MY FORT, HOW TO WIN (ui/folder.ts). At PENNY's or a shredder the same
// folder has a till in it. The host decides every trade: this only asks. The page is rebuilt only when what is IN it changes; picking things at a till
// just flips a class and redraws the receipt, so a stash of a hundred stays quick. One listener for the whole window, however often it is redrawn.
import { GATES } from "./sim/gates.js";
import { LOOT, MATERIALS, type Yield } from "./sim/loot.js";
import { RARITY } from "./sim/rarity.js";
import type { Rec } from "./sim/sim.js";
import type { ClientSession } from "./net/client.js";
import { offer as paysFor } from "./sim/wealth.js";
import { settings } from "./settings.js";
import { SLING } from "./sim/claw.js";
import { icon, matChip, MAT_LABEL, money, rarityIcon } from "./ui/icons.js";
import { bigPic, lootPic } from "./render/portraits.js";
import type { Place } from "./ui/guide.js";
import { shapeOf, tabPath, TABS_AT } from "./render/boardart.js";
import { costsFort, starry, sums, wanted, type Track } from "./ui/track.js";
import { bankingText, SEW, btn, esc, firstSel, short, fortPage, group, inspect, needs, sorted, SORTS, still, stuffPage, TABS, thing, pict, title, winPage, type From, type Sel, type Stand, type Tab } from "./ui/folder.js";
import { nice } from "./ui/quips.js";
import "./box.css";

type Mode = "sell" | "salvage" | "inspect";

/** what these add up to: the plain price, what PENNY would really pay (the host's own sum), the parts, and whether to ask twice */
export function quote(rows: Rec[], level = 1) {
  const parts: Yield = {}; let guard = false;
  for (const r of rows) { const d = LOOT[r.kind]; guard ||= !!r.favourite || d.rarity === 4; for (const m of MATERIALS) if (d.salvage[m]) parts[m] = (parts[m] ?? 0) + d.salvage[m]!; }
  const pay = paysFor(rows, level);
  return { cash: pay.base, pay, parts, guard, kinds: rows.map((r) => r.kind) };
}
/** what the folder needs from the game round it */
export interface Desk { close(): void; /** (RB37) put gear on or take it off ("" = asked; else why not); have STEVE sew a sling */ wear(id: string, on: boolean): string; sew(): void; craft(): void; track(): Track; setTrack(t: Track): void; /** a page turned, a thing looked at, something pressed */ sound(what: "page" | "pick" | "track"): void }

/** the drawings, fetched and unpacked while the menu is up, so the first TAB never shows a gap where one should be */
const DRAWINGS = import.meta.glob<string>("./art/{fort[1-6],broke,page,quote,squared,pocket,ticket,card-green,card-gold,duct,backpack,castle,trophy,banknote,rocket,podium,chest,crate}.webp", { eager: true, import: "default", query: "?url" }), kept: HTMLImageElement[] = [];
/** the player asked for still hands (settings), or their computer did: nothing on the page moves either */
const quietPage = () => settings.stillHands;

export function createBox(desk: Desk) {
  const el = document.createElement("section"); el.id = "lootbox"; el.hidden = true; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "My stuff"); document.body.append(el);
  const chosen = new Set<number>();
  let on = false, sel: Sel | null = null, view = 0, peek = 0, more = false, only = false, sort = "cash", armed = false, armedAt = 0, mode: Mode = "inspect", tab: Tab = "stuff";
  let current: ClientSession | undefined, stand: Stand | undefined, pending = 0, notice = "", timer = 0, shutting = 0, place = "", last = "", lastInv: ClientSession["inv"] | undefined, looking = false, draws = 0;

  /** the board in the bandit's hands, in the window's pixels: this page lies exactly on it */
  let shape = shapeOf(innerWidth, innerHeight);
  const where = () => `left:${shape.x}px;top:${shape.y}px;width:${shape.w}px;height:${shape.h}px;--fold:${(Math.min(shape.w / 82, shape.bh / 48.5) * Math.max(0.9, Math.min(1, Number(document.documentElement.style.getPropertyValue("--ui-scale")) || 1))).toFixed(2)}px;--top:${shape.top}px;--rim:${shape.rim}px;--tag:${shape.tag}px`;
  const holder = () => el.querySelector<HTMLElement>("article");
  function draw() {
    if (!current || !stand || !on) return; draws++;
    const s = stand, trading = mode !== "inspect", bins = el.querySelector(".bins")?.scrollTop ?? 0, side = el.querySelector("aside")?.scrollTop ?? 0, had = (document.activeElement as HTMLElement | null)?.dataset?.do;
    const money$ = `<span class="purse" title="Cash you can spend">${icon("cash")}<b>${money(s.cash)}</b></span>`;
    if (trading) el.innerHTML = `<article class="till-open ${mode}" tabindex="-1" style="${where()}"><header>${icon(mode === "sell" ? "sell" : "scrap")}<div><h2>${mode === "sell" ? (place === "cousin" ? "Penny's Cousin" : "Penny Pincher") : "Scrappy Steve"}</h2><p>${mode === "sell" ? (place === "cousin" ? "Definitely not Penny. Ignore the moustache. Pays what she pays." : "Pick what to sell. She pays at once.") : "Pick what to shred. You get its materials, not its price."}</p></div>${mode === "salvage" && s.sew ? btn("sew", `${icon("sling")}Sew a padded sling <b>${Math.min(s.mats.fabric ?? 0, SEW)}/${SEW} fabric</b>`, "quiet", (s.mats.fabric ?? 0) < SEW) : ""}${mode === "salvage" && s.bend ? btn("craft", `${icon("lockpick")}Make a lockpick <b>${Math.min(s.mats.metal ?? 0, GATES.craft.metal)}/${GATES.craft.metal} metal, ${Math.min(s.mats.electronics ?? 0, GATES.craft.electronics)}/${GATES.craft.electronics} electronics</b>`, "quiet", (s.mats.metal ?? 0) < GATES.craft.metal || (s.mats.electronics ?? 0) < GATES.craft.electronics) : ""}${money$}</header><div class="sheet">${counter()}</div>${btn("exit", "<kbd>TAB</kbd> Close", "shut", false, "Close")}${stamp()}</article>`;
    else {
      if (sel && !still(s, sel)) sel = null; if (!sel && tab === "stuff") sel = firstSel(s);
      const S = shape, tab$ = (i: number) => { const [a, z] = TABS_AT[i], w = (z - a) * S.w, h = S.top + 8; return `style="left:${a * S.w}px;width:${w}px;height:${h}px"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${tabPath(w, h)}"/></svg`; };
      el.innerHTML = `<article class="folder" tabindex="-1" style="${where()}"><nav role="tablist">${TABS.map((t, i) => `<button type="button" role="tab" aria-selected="${t.id === tab}" data-do="tab:${t.id}" class="${t.id === tab ? "on" : ""}" ${tab$(i)}>${pict(t.icon)}<span>${t.name}</span></button>`).join("")}</nav><div class="sheet p-${tab}" role="tabpanel">${tab === "stuff" ? stuffPage(s, sel, sort) : tab === "fort" ? fortPage(s, peek) : winPage(s, more)}</div>${btn("exit", "<kbd>TAB</kbd> Close", "shut", false, "Close")}${stamp()}</article>`;
    }
    const b = el.querySelector(".bins"), a = el.querySelector("aside"); if (b) b.scrollTop = bins; if (a && last === lastDrawn) a.scrollTop = side; lastDrawn = last;
    // (the page has just been rebuilt under a keyboard: put them back where they were)
    if (had) el.querySelector<HTMLElement>(`[data-do="${had}"]`)?.focus({ preventScroll: true }); else holder()?.focus({ preventScroll: true });
    if (trading) receipt();
  }
  let lastDrawn = "";
  const stamp = () => (notice ? `<div class="stamp">${notice}</div>` : "");

  // ---- the two tills
  function counter(): string {
    const s = stand!, list = needs(s), m = group(s.bank), kinds = sorted(m, sort, list).filter((k) => !only || starry(k, list)), useful = [...m.keys()].some((k) => starry(k, list));
    if (only && !useful) only = false;
    return `<div class="two"><main><div class="tools"><select data-sort aria-label="Sort">${SORTS.map(([k, n]) => `<option value="${k}" ${k === sort ? "selected" : ""}>${n}</option>`).join("")}</select>${btn("all", "Pick all unprotected", "quiet")}${btn("clear", "Put back", "quiet")}${useful ? btn("only", `${icon("star")}${only ? "Showing what your fort needs" : "What my fort needs"}`, `quiet ${only ? "on" : ""}`) : ""}</div>
      <div class="bins">${kinds.length ? kinds.map((k) => { const a = m.get(k)!; return thing(k, { op: `view:${k}`, many: a.length, star: starry(k, list), fav: a.some((r) => r.favourite), nights: a.filter((r) => r.night).length, extra: `<button type="button" data-do="pick:${k}" class="tick" aria-label="Pick ${esc(LOOT[k].name)}">${icon("tick")}<b></b></button>` }); }).join("") : `<p class="none">${icon("fort")}<b>Nothing in your stash.</b>Carry loot home and stay inside your fence for ten seconds.</p>`}</div></main><aside class="receipt"></aside></div>`;
  }
  /** the right-hand side of a till: the thing you're looking at, and what the lot comes to. Only this and the ticks change as you pick. */
  function receipt() {
    const s = stand!, stash = s.bank, side = el.querySelector(".receipt"); if (!side) return;
    const ids = new Set(stash.map((r) => r.id)); for (const id of [...chosen]) if (!ids.has(id)) chosen.delete(id);
    const rows = stash.filter((r) => chosen.has(r.id)), q = quote(rows, s.level), list = needs(s);
    for (const c of el.querySelectorAll<HTMLElement>(".bin[data-kind]")) { const k = Number(c.dataset.kind), n = rows.filter((r) => r.kind === k).length; c.classList.toggle("focus", k === view); c.classList.toggle("picked", n > 0); const t = c.querySelector(".tick b"); if (t) t.textContent = n > 1 ? String(n) : ""; }
    const k = view && stash.some((r) => r.kind === view) ? view : 0, d = k ? LOOT[k] : null, mine = stash.filter((r) => r.kind === k), fav = mine.find((r) => r.favourite), use = k ? wanted(k, list) : [];
    let h = "";
    if (d) {
      const big = bigPic(k, (url) => { for (const x of el.querySelectorAll<HTMLElement>(`[data-big="${k}"]`)) { x.style.backgroundImage = `url(${url})`; x.classList.add("sharp"); } });
      h = `<div class="piece" style="--rare:${RARITY[d.rarity].css}"><div class="bigpic ${big ? "sharp" : ""}" data-big="${k}" ${big ? `style="background-image:url(${big})"` : ""}>${big ? "" : lootPic(k)}</div><div><h3>${esc(short(k))}</h3><p class="rar">${rarityIcon(d.rarity)}${nice(RARITY[d.rarity].name)}<b>${money(d.cash)}</b></p><p>${MATERIALS.filter((m) => d.salvage[m]).map((m) => matChip(m, d.salvage[m]!, use.includes(m) ? "want" : "")).join("")}</p></div></div>
        ${use.length && mode === "sell" ? `<p class="quest">${icon("star")}<span><b>Your fort needs this</b>This ${title(k)} has ${use.map((m) => MAT_LABEL[m]).join(" and ")} in it. Steve would scrap it.</span></p>` : ""}
        <div class="tools">${btn("star", `${icon(fav ? "heart" : "heartOff")}${fav ? "Not for sale" : "Mark not for sale"}`, "quiet")}${mine.length > 1 ? btn("one", "+1", "quiet") + btn("less", "−1", "quiet") : ""}</div>`;
    } else h = `<p class="none">${icon("eye")}<b>Click a card to pick it.</b></p>`;
    if (mode === "sell") { const night = q.pay.base - rows.reduce((n, r) => n + LOOT[r.kind].cash, 0); h += `<div class="till"><p><span>${rows.length} thing${rows.length === 1 ? "" : "s"}</span><b>${money(q.pay.base - night)}</b></p>${night ? `<p class="good"><span>${icon("moon")}Night bonus</span><b>+${money(night)}</b></p>` : ""}<p class="${q.pay.rate ? "good" : "dim"}"><span>${icon("bonus")}Fort bonus ${q.pay.rate ? "+" + Math.round(q.pay.rate * 100) + "%" : ""}</span><b>${q.pay.rate ? "+" + money(q.pay.bonus) : "from fort level 3"}</b></p>${q.pay.premium ? `<p class="good"><span>${icon("star")}Premium trade</span><b>+${money(q.pay.premium)}</b></p>` : ""}<p class="sum"><span>She pays</span><b>${money(q.pay.total)}</b></p></div>`; }
    else { const l = sums(s.mats, q.parts, list); h += `<div class="till sums">${l.length ? l.map((x) => `<p class="${x.finishes ? "good" : x.want ? "" : "dim"}">${icon(x.id)}<span>${MAT_LABEL[x.id]}</span><b>${x.have} + ${x.plus} = ${x.total}</b><small>${x.finishes ? `${icon("tick")}that's all you need` : x.want > x.total ? `${x.want} needed` : x.want ? "enough already" : "spare"}</small></p>`).join("") : `<p class="dim"><span>You get: nothing yet</span></p>`}${rows.length ? `<p class="dim given"><span>Price given up</span><b>${money(q.cash)}</b></p>` : ""}</div>`; }
    h += (rows.length && costsFort(rows.map((r) => r.kind), s.bank.map((r) => r.kind), s.level) ? `<p class="warnline">${icon("fort")}Dave needs one of those WHOLE for your next fort.</p>` : "") + (q.guard ? `<p class="warnline">${icon("warn")}Something not for sale, or a legendary, is in there.</p>` : "") + btn("trade", rows.length ? (armed ? "Really? " : "") + (mode === "sell" ? `Sell for ${money(q.pay.total)}` : `Scrap ${rows.length}`) : "Pick something", armed ? "main wide danger" : "main wide", !rows.length || pending > 0);
    side.innerHTML = h;
  }
  function flash(msg: string) { clearTimeout(timer); notice = msg; draw(); timer = window.setTimeout(() => { notice = ""; el.querySelector(".stamp")?.remove(); }, 1500); }

  // ---- clicks (one listener for everything)
  el.onchange = (e) => { const t = e.target as HTMLSelectElement; if (t.hasAttribute("data-sort")) { sort = t.value; draw(); } };
  el.onclick = (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>("[data-do]"); if (!button || !current || !stand || (button as HTMLButtonElement).disabled) return;
    const [op, a, c] = button.dataset.do!.split(":"), t = desk.track();
    if (op === "exit") { desk.close(); return; }
    if (op === "sew") { desk.sew(); return; } if (op === "craft") { desk.craft(); return; }
    if (op === "wear" || op === "unwear") { const no = desk.wear(a, op === "wear"); if (!no) desk.sound("track"); return; }
    if (op === "tab") { if (tab !== a) desk.sound("page"); tab = a as Tab; peek = 0; more = false; draw(); el.querySelector(".sheet")?.classList.add("turned"); return; }
    if (op === "soon") return; // (a path to come: its line shows while it has the focus)
    if (op === "see") { sel = { from: a as From, id: a === "gear" ? c : Number(c) }; desk.sound("pick");
      // (only the card on the right changes: the page, and a stash of a hundred, stay as they are)
      const side = el.querySelector("aside.inspect"); if (!side) { draw(); return; }
      side.innerHTML = inspect(stand, sel, needs(stand)); side.scrollTop = 0; for (const x of el.querySelectorAll<HTMLElement>(".focus")) x.classList.remove("focus"); button.classList.add("focus"); return; }
    if (op === "peek") { const L = Number(a); peek = L === stand.level + 1 ? 0 : L; desk.sound("pick"); draw(); return; }
    if (op === "ends") { more = !more; desk.sound("page"); draw(); return; }
    if (op === "trackfort") { desk.setTrack({ ...t, fort: !t.fort, folded: false }); desk.sound("track"); return; }
    if (op === "trackgoal") { desk.setTrack({ ...t, goal: !t.goal, folded: false }); desk.sound("track"); return; }
    // (FIND ...: the way is on the HUD, so the folder shuts and off they go. Pressed again, it stops.)
    if (op === "go") { const p = a as Place, off = t.errand === p; desk.setTrack({ ...t, errand: off ? null : p }); desk.sound("track"); if (!off) desk.close(); return; }
    if (pending) return;
    const stash = stand.bank, rows = (kind: number) => stash.filter((r) => r.kind === kind).sort((a, b) => Number(!!a.safe) - Number(!!b.safe) || (Number(!!b.night) - Number(!!a.night)) * (mode === "sell" ? 1 : -1)), /* (RB37: night loot is the first sold and the last scrapped) */ /* (what is loose goes to the till before what is locked up) */ k = Number(a);
    if (op !== "trade") armed = false;
    const add = (list: readonly Rec[]) => { for (const r of list) { if (chosen.size >= 64) { flash("64 things at a time"); return; } chosen.add(r.id); } };
    if (op === "only") { only = !only; draw(); return; }
    // (a click on a card at a till looks at it and picks it, or puts it back)
    if (op === "view" || op === "pick") { view = k; const l = rows(k); if (l.every((r) => chosen.has(r.id))) for (const r of l) chosen.delete(r.id); else add(l); }
    if (op === "one") { const r = rows(view).find((x) => !chosen.has(x.id)); if (r) add([r]); }
    if (op === "less") { const r = rows(view).filter((x) => chosen.has(x.id)).pop(); if (r) chosen.delete(r.id); }
    if (op === "all") add(stash.filter((r) => !r.favourite && !r.safe && LOOT[r.kind].rarity < 4 && !chosen.has(r.id)).slice(0, 64 - chosen.size));
    if (op === "clear") chosen.clear();
    if (op === "safe" || op === "unsafe") { const r = rows(Number(sel?.id)).find((x) => !!x.safe === (op === "unsafe")); if (r) { current.act(op, r.id); desk.sound("pick"); } }
    if (op === "star") { const l = rows(mode === "inspect" ? Number(sel?.id) : view), f = l.find((r) => r.favourite) ?? l[0]; if (f) current.act("favourite", f.id); }
    if (op === "trade" && mode !== "inspect" && chosen.size) {
      const list = stash.filter((r) => chosen.has(r.id)), q = quote(list, stand.level); if (list.length !== chosen.size) return;
      if ((q.guard || costsFort(q.kinds, stand!.bank.map((r) => r.kind), stand!.level)) && !armed) { armedAt = performance.now(); armed = true; receipt(); return; }
      if (armed && performance.now() - armedAt < 350) return; // (a double click isn't a decision)
      pending = performance.now(); current.trade(mode, [...chosen], armed); armed = false;
    }
    if (mode !== "inspect") receipt();
  };
  /** keys, while it is open (main.ts shuts it on TAB and Escape): 1 to 3 turn to a page; the arrows move about; Enter presses */
  function key(e: KeyboardEvent) {
    const at = document.activeElement as HTMLElement | null; if (at?.tagName === "SELECT") return;
    const n = /^Digit([1-3])$/.exec(e.code); if (n && mode === "inspect" && !e.repeat) { el.querySelector<HTMLElement>(`[data-do="tab:${TABS[Number(n[1]) - 1].id}"]`)?.click(); return; }
    if ((e.key === "Enter" || e.key === " ") && at?.dataset.do && at.tagName !== "BUTTON") { e.preventDefault(); if (!e.repeat) at.click(); return; }
    const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (!way) return; e.preventDefault();
    const all = [...el.querySelectorAll<HTMLElement>("[data-do]:not(:disabled)")].filter((x) => !x.classList.contains("tick")), mid = (x: HTMLElement) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    if (!at || !el.contains(at) || !at.dataset.do) { (el.querySelector<HTMLElement>("nav .on") ?? all[0])?.focus(); return; }
    const [x, y] = mid(at); let best: HTMLElement | null = null, bd = Infinity;
    for (const o of all) { if (o === at) continue; const [ox, oy] = mid(o), along = (ox - x) * way[0] + (oy - y) * way[1], off = Math.abs((ox - x) * way[1]) + Math.abs((oy - y) * way[0]); if (along > 4 && along + off * 2.2 < bd) { bd = along + off * 2.2; best = o; } }
    best?.focus(); best?.scrollIntoView({ block: "nearest" });
  }
  return {
    /** how much of the page may be seen: the board under it decides (render/held.ts) */ reveal(v: number) { el.style.opacity = String(v); el.style.pointerEvents = on && v > 0.5 ? "" : "none"; },
    get open() { return on; }, get mode() { return mode; }, get tab() { return tab; }, /** how often the page has been rebuilt (a test watches this) */ get draws() { return draws; }, key,
    /** `look`: only looking (TAB), even beside a till or your own workbench */
    show(look = false, first: Tab = "stuff") {
      clearTimeout(shutting); looking = look; chosen.clear(); view = 0; sel = null; peek = 0; more = only = false; last = ""; armed = false; pending = 0; notice = ""; lastInv = undefined; tab = first; on = true;
      el.hidden = false; el.className = quietPage() ? "still" : ""; el.style.opacity = "0"; shape = shapeOf(innerWidth, innerHeight);
    },
    hide() {
      if (!on) return; on = false; current = undefined; stand = undefined; clearTimeout(timer);
      // (it drops out of sight over a tenth of a second, but it is shut from this moment: nothing in it can be pressed)
      el.className = "closing"; shutting = window.setTimeout(() => { el.hidden = true; el.className = quietPage() ? "still" : ""; el.replaceChildren(); }, 130);
    },
    /** the three pages, built once and thrown away while the menu is up: the first TAB of a match is as quick as the second */
    warm() { if (!kept.length) for (const u of Object.values(DRAWINGS)) { const i = new Image(); i.src = u; void i.decode().catch(() => {}); kept.push(i); } const s: Stand = { cash: 0, level: 2, building: false, mats: {}, pockets: [1], cap: 4, held: 0, cart: null, bank: LOOT.slice(1, 40).map((_, i) => ({ id: i + 1, kind: i + 1, serial: 0 })), gear: 1, sling: false, rounds: 6, track: desk.track() }, d = document.createElement("template"); for (let i = 0; i < 4; i++) for (const h of [stuffPage(s, { from: "gear", id: "backpack" }, "need"), fortPage(s, 0), winPage(s, false)]) d.innerHTML = h; d.innerHTML = "";
      // (and really laid out, unseen, one page at a time with its lettering loaded: the first time the browser meets a page's styles costs it several frames)
      const pages = [stuffPage(s, { from: "bank", id: 5 }, "need"), stuffPage(s, null, "need"), fortPage(s, 0), winPage(s, false)]; let i = 0; const lay = () => { if (on || i >= pages.length) return; el.hidden = false; el.style.opacity = "0"; el.style.pointerEvents = "none"; el.innerHTML = `<article class="folder" style="${where()}"><div class="sheet">${pages[i++]}</div></article>`; void el.getBoundingClientRect().height; void el.querySelector<HTMLElement>("article")!.offsetHeight; setTimeout(() => { if (on) return; el.hidden = true; el.replaceChildren(); lay(); }, 60); };
      void Promise.all(["500", "600", "800"].map((w) => document.fonts.load(`${w} 20px "Fira Sans Extra Condensed"`)).concat(document.fonts.load('400 20px "Covered By Your Grace"'))).then(lay, lay); },
    /** the window has changed size: so has the board */
    fit() { if (on) { shape = shapeOf(innerWidth, innerHeight); last = ""; } },
    /** the host has said yes: the till rings */
    receipt(msg: string) { if (on) { chosen.clear(); pending = 0; flash(msg); } },
    /** something outside changed (tracking): draw it again */
    refresh() { last = ""; },
    update(s: ClientSession, where: Mode, st: Omit<Stand, "track">, at = "") {
      if (!on) return;
      if (looking) where = "inspect"; place = at;
      const t = desk.track(), signature = [at, where, st.held, st.level, st.building, st.cap, st.gear, st.owned, st.sew, st.bend, st.pockets.join("."), st.home, st.queue?.join("."), st.cart?.kinds.join("."), t.fort, t.goal, t.errand].join("/"), changed = current !== s || last !== signature || lastInv !== s.inv;
      current = s; stand = { ...st, track: t };
      if (pending && performance.now() - pending > 2400) { pending = 0; flash("That didn't go through. Try again."); }
      if (!changed) { const b = el.querySelector<HTMLElement>("[data-banking]"); if (b) { const say = bankingText(st.banking); if (b.textContent !== say) b.textContent = say; } return; }
      lastInv = s.inv; last = signature; if (where !== mode) { chosen.clear(); mode = where; armed = false; view = 0; }
      draw();
    },
  };
}
export const slingOn = (gear: number) => (gear & SLING) !== 0;
