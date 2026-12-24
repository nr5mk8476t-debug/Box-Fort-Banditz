// THE CARDBOARD BOX (RB30, rewritten): your pockets, your stash, your materials, what you wear and your fort, on one table; and, at the right counter,
// the same table with a till on it (PENNY) or a shredder (STEVE). The host decides every trade: this only asks. The page is rebuilt only when what is IN
// it changes; choosing things just flips a class and redraws the receipt, so a stash of a hundred stays quick.
import { LOOT, MATERIALS, mainMaterial, type Material, type Yield } from "./sim/loot.js";
import { RARITY } from "./sim/rarity.js";
import type { Rec } from "./sim/sim.js";
import type { ClientSession } from "./net/client.js";
import { GEAR } from "./sim/gear.js";
import { FORT } from "./sim/tune.js";
import { payout, stepOf, WEALTH } from "./sim/wealth.js";
import { FORT_MAX } from "./sim/forts.js";
import { icon, matChip, MAT_LABEL, money, rarityIcon } from "./ui/icons.js";
import { lootPic, carryWords } from "./ui/hud.js";
import { fortPic } from "./render/portraits.js";
import { helps, missing, victory, words } from "./ui/guide.js";
import { tradeOffs } from "./ui/counter.js";
import "./box.css";

type Mode = "sell" | "salvage" | "inspect";
type Tab = "me" | "stash" | "parts" | "gear" | "fort";
const TABS: [Tab, string, string][] = [["me", "pocket", "MY POCKETS"], ["stash", "fort", "FORT STASH"], ["parts", "metal", "MATERIALS"], ["gear", "backpack", "EQUIPMENT"], ["fort", "moneybag", "MY FORT"]];
const USES: Record<Material, string> = { wood: "The first two fort upgrades", metal: "Every fort from the Palace up", electronics: "Alarms, lights, the Castle and the Tycoon", rubber: "Not needed yet. Worth a little at the end", fabric: "The Mansion's red carpet, and a padded sling", luxury: "The gold bits of the Tycoon" };
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** what these add up to: the plain price, what PENNY would really pay (the host's own sum), the parts, and whether to ask twice */
export function quote(rows: Rec[], level = 1) {
  const parts: Yield = {}; let guard = false;
  for (const r of rows) { const d = LOOT[r.kind]; guard ||= !!r.favourite || d.rarity === 4; for (const m of MATERIALS) if (d.salvage[m]) parts[m] = (parts[m] ?? 0) + d.salvage[m]!; }
  const pay = payout(rows.map((r) => LOOT[r.kind].cash), level, rows.map((r) => LOOT[r.kind].rarity));
  return { cash: pay.base, pay, parts, guard };
}
const SORTS: [string, string][] = [["cash", "Dearest first"], ["rarity", "Rarest first"], ["type", "How it's carried"], ["material", "Material"], ["new", "Newest first"]];

export function createBox(close: () => void) {
  const el = document.createElement("section"); el.id = "lootbox"; el.hidden = true; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "My loot"); document.body.append(el);
  const chosen = new Set<number>();
  let inspect = 0, sort = "cash", armed = false, armedAt = 0, mode: Mode = "inspect", tab: Tab = "stash", current: ClientSession | undefined, pending = 0, notice = "", timer = 0, place = "", capacity = 4, lastInv: ClientSession["inv"] | undefined, last = "", carried: number[] = [], looking = false;
  const b = (key: string, name: string, cls = "", disabled = false) => `<button type="button" data-do="${key}" class="${cls}" ${disabled ? "disabled" : ""}>${name}</button>`;
  const level = () => current?.forts[current.slot] ?? 1;

  /** the stash, one card a kind */
  function groups(): Map<number, Rec[]> { const g = new Map<number, Rec[]>(); for (const r of current!.inv.bank) (g.get(r.kind) ?? g.set(r.kind, []).get(r.kind)!).push(r); return g; }
  function order(g: Map<number, Rec[]>): number[] {
    const newest = (k: number) => Math.max(...g.get(k)!.map((r) => r.id)), size = { pocket: 0, hands: 1, heave: 2, drag: 3 } as Record<string, number>;
    return [...g.keys()].sort((p, q) => { const x = LOOT[p], y = LOOT[q]; return (sort === "rarity" ? y.rarity - x.rarity : sort === "material" ? mainMaterial(x).localeCompare(mainMaterial(y)) : sort === "type" ? size[x.carry] - size[y.carry] : sort === "new" ? newest(q) - newest(p) : 0) || y.cash - x.cash || x.name.localeCompare(y.name); });
  }
  const card = (k: number, n: number, attrs: string, extra = "") => `<div class="bin r${LOOT[k].rarity}" style="--rare:${RARITY[LOOT[k].rarity].css}" ${attrs}>${lootPic(k)}<span class="gem">${rarityIcon(LOOT[k].rarity)}</span>${n > 1 ? `<span class="many">×${n}</span>` : ""}<b class="nm">${esc(LOOT[k].name)}</b><span class="pr">${money(LOOT[k].cash)}</span>${extra}</div>`;

  function draw() {
    if (!current || el.hidden) return;
    const s = current, v = s.inv, trading = mode !== "inspect", title = mode === "sell" ? "PENNY PINCHER" : mode === "salvage" ? (place === "steve" ? "SCRAPPY STEVE" : "FORT WORKBENCH") : "MY LOOT", scroll = el.querySelector(".bins")?.scrollTop ?? 0;
    if (trading) tab = "stash";
    el.innerHTML = `<article class="${mode}"><i class="tape ta"></i><i class="tape tb"></i>
      <header>${icon(mode === "sell" ? "sell" : mode === "salvage" ? "scrap" : "bag")}<h2>${title}</h2><span class="purse">${icon("cash")}<b>${money(v.cash)}</b></span><span class="purse">${icon("fort")}<b>${level()}</b></span>${b("exit", "✕ <kbd>TAB</kbd>", "shut")}</header>
      ${trading ? `<p class="how">${mode === "sell" ? "Pick what to sell. She pays at once." : "Pick what to shred. You get its materials, not its price."}</p>` : `<nav>${TABS.map(([t, i, n]) => b("tab:" + t, icon(i) + `<span>${n}</span>` + (t === "stash" && v.bank.length ? `<em>${v.bank.length}</em>` : t === "me" && carried.length ? `<em>${carried.length}</em>` : ""), t === tab ? "on" : "")).join("")}</nav>`}
      <div class="tray t-${tab}">${page()}</div>${notice ? `<div class="stamp">${notice}</div>` : ""}</article>`;
    const bins = el.querySelector(".bins"); if (bins) bins.scrollTop = scroll;
    if (tab === "stash" || tab === "me") receipt();
  }
  function page(): string {
    const s = current!, v = s.inv;
    if (tab === "stash") {
      const g = groups(), kinds = order(g);
      return `<main><div class="tools"><label>Sort <select data-sort aria-label="Sort stash">${SORTS.map(([k, n]) => `<option value="${k}" ${k === sort ? "selected" : ""}>${n}</option>`).join("")}</select></label>${mode === "inspect" ? "" : b("all", "Pick all but favourites", "quiet") + b("clear", "Put back", "quiet")}<span class="total">${v.bank.length} safe at home · ${money(v.bank.reduce((n, r) => n + LOOT[r.kind].cash, 0))}</span></div>
        <div class="bins">${kinds.length ? kinds.map((k) => { const a = g.get(k)!; return card(k, a.length, `data-do="view:${k}" data-kind="${k}" tabindex="0" role="button" aria-label="${esc(LOOT[k].name)}"`, (a.some((r) => r.favourite) ? `<span class="fav">${icon("heart")}</span>` : "") + (mode === "inspect" ? "" : `<button type="button" data-do="pick:${k}" class="tick" aria-label="Pick ${esc(LOOT[k].name)}">${icon("tick")}<b></b></button>`)); }).join("") : `<p class="none">${icon("fort")}<b>Nothing here yet.</b>Carry loot home and stay inside your fence for ten seconds.</p>`}</div></main><aside class="receipt"></aside>`;
    }
    if (tab === "me") {
      const hand = current!.items.find((i) => i.id === v.held && v.held > 0)?.kind, slot = (k: number | undefined, name: string) => `<div class="onme"><small>${name}</small>${k === undefined ? `<div class="bin empty">${icon(name === "HANDS" ? "hand" : "pocket")}<b class="nm">empty</b></div>` : card(k, 1, `data-do="look:${k}" data-kind="${k}" tabindex="0" role="button"`)}</div>`;
      return `<main><p class="warnline">${icon("warn")}<b>NOT SAFE YET.</b> Get knocked down and you drop it. Get it home.</p><div class="bins mine">${slot(hand, "HANDS")}${Array.from({ length: capacity }, (_, i) => slot(v.pockets[i], "POCKET " + (i + 1))).join("")}</div></main><aside class="receipt"></aside>`;
    }
    if (tab === "parts") { const m0 = missing({ cash: v.cash, level: level(), mats: v.mats }); return `<main class="parts">${MATERIALS.map((m) => { const want = FORT.parts[level()]?.[m] ?? 0, have = v.mats[m] ?? 0; return `<div class="part">${icon(m)}<div><b>${MAT_LABEL[m]}</b><span class="n">${have}</span><small>${USES[m]}</small>${want ? `<em class="${have >= want ? "ok" : "short"}">${icon(have >= want ? "tick" : "build")}${have >= want ? "Enough for your next fort" : `Next fort needs ${want}: ${want - have} more`}</em>` : ""}</div></div>`; }).join("")}</main><aside class="receipt">${m0.max ? "" : next()}</aside>`; }
    if (tab === "gear") return `<main class="parts">${(["carry", "move"] as const).map((sl) => { const i = GEAR.findIndex((g, k) => g.slot === sl && v.gear & (1 << k)), g = GEAR[i]; return `<div class="part">${icon(g ? g.id : sl === "carry" ? "bag" : "shoes", g ? "" : "faint")}<div><small>${sl === "carry" ? "CARRYING" : "MOVING"} · one at a time</small><b>${g ? g.name : "Nothing"}</b>${g ? `<small>${tradeOffs(g.id).good}</small>${tradeOffs(g.id).bad ? `<em class="short">${tradeOffs(g.id).bad}</em>` : ""}` : `<small>Big Backpack Barry sells it, at the clock tower.</small>`}</div></div>`; }).join("")}<p class="warnline">${icon("cuffs")}Get nicked and your gear goes to the evidence room.</p></main><aside class="receipt"><p>Gear lasts the whole match. Buying another of the same sort replaces it.</p></aside>`;
    return `<main class="myfort"><div class="shotof">${fortPic(level())}<b>${stepOf(level()).name}</b><small>Level ${level()} of ${FORT_MAX}</small></div><ul>${stepOf(level()).gives.map((g) => `<li>${icon("tick")}${g}</li>`).join("")}</ul>${rich()}</main><aside class="receipt">${next()}</aside>`;
  }
  /** YOUR NEXT STEP: what the next fort takes, what you have, and what is missing: the sums done */
  function next(): string {
    const v = current!.inv, lv = level(), m = missing({ cash: v.cash, level: lv, mats: v.mats }); if (m.max) return `<h3>TOP OF THE HEAP</h3><p>There is nothing grander to build.</p>`;
    const need = FORT.parts[lv] ?? {}, row = (ic: string, have: string, want: string, gap: string) => `<tr class="${gap ? "short" : "ok"}"><td>${icon(ic)}</td><td>${have} / ${want}</td><td>${gap ? gap + " more" : icon("tick")}</td></tr>`;
    return `<h3>YOUR NEXT STEP</h3>${fortPic(lv + 1)}<b>${stepOf(lv + 1).name}</b><table>${row("cash", money(v.cash), money(FORT.cost[lv]), m.cash ? money(m.cash) : "")}${(Object.keys(need) as Material[]).map((k) => row(k, String(v.mats[k] ?? 0), String(need[k]), m.parts[k] ? String(m.parts[k]) : "")).join("")}</table><p class="${m.ok ? "ok" : ""}">${m.ok ? "You have it all. Go and see Dodgy Dave." : "Dodgy Dave builds it, at the clock tower."}</p>`;
  }
  function rich(): string { const c = current!.inv.cash, w = victory(c, level()); return `<div class="richbox"><b>${icon("moneybag")} HOW TO WIN: GET FILTHY RICH</b><div class="rich-bar"><i style="width:${w.share * 100}%"></i></div><p>${icon(w.cashOk ? "tick" : "cash")}${money(c)} / ${money(WEALTH.cash)} in cash &nbsp; ${icon(w.levelOk ? "tick" : "fort")}Fort level ${level()} / ${WEALTH.level}</p><p><b>${w.line}</b></p><small>Only cash counts. If time runs out first, the richest bandit wins: cash, stash, materials, some of your gear, and your fort at one and a half times what went into it.</small></div>`; }

  /** the right-hand side: the thing you're looking at, and (at a counter) what the lot comes to. Only this and the ticks change as you pick. */
  function receipt() {
    const s = current!, stash = s.inv.bank, side = el.querySelector(".receipt"); if (!side) return;
    const ids = new Set(stash.map((r) => r.id)); for (const id of [...chosen]) if (!ids.has(id)) chosen.delete(id);
    const rows = stash.filter((r) => chosen.has(r.id)), q = quote(rows, level());
    for (const c of el.querySelectorAll<HTMLElement>(".bin[data-kind]")) { const k = Number(c.dataset.kind), n = rows.filter((r) => r.kind === k).length; c.classList.toggle("focus", k === inspect); c.classList.toggle("picked", n > 0); const t = c.querySelector(".tick b"); if (t) t.textContent = n > 1 ? String(n) : ""; }
    const k = inspect && (tab === "me" || stash.some((r) => r.kind === inspect)) ? inspect : 0, d = k ? LOOT[k] : null, mine = stash.filter((r) => r.kind === k), fav = mine.find((r) => r.favourite);
    const c = k ? carryWords(k) : null, wants = k ? helps([k], level(), s.inv.mats) : {};
    let h = d ? `<div class="piece" style="--rare:${RARITY[d.rarity].css}">${lootPic(k)}</div><h3>${esc(d.name)}</h3><p class="rar">${rarityIcon(d.rarity)}${RARITY[d.rarity].name}<b>${money(d.cash)}</b></p><p>${MATERIALS.filter((m) => d.salvage[m]).map((m) => matChip(m, "×" + d.salvage[m], (wants as Yield)[m] ? "want" : "")).join("")}</p><p>${icon(c!.icon)} ${c!.words}</p>${Object.keys(wants).length ? `<p class="tipline">${icon("build")}Scrap it for ${words(wants)} toward your next fort.</p>` : ""}` : `<p class="none">${icon("eye")}Pick a card to see it properly.</p>`;
    if (tab === "stash" && k) h += `<div class="tools">${b("star", (fav ? icon("heart") : icon("heartOff")) + (fav ? " Favourite" : " Keep safe"), "quiet")}${mode !== "inspect" && mine.length > 1 ? b("one", "+1", "quiet") + b("less", "−1", "quiet") : ""}</div>`;
    if (mode === "inspect") h += tab === "stash" ? `<p class="foot">Sell it at Penny's. Scrap it at Steve's or at your own fort.</p>` : "";
    else if (mode === "sell") h += `<div class="till"><p><span>${rows.length} thing${rows.length === 1 ? "" : "s"}</span><b>${money(q.pay.base)}</b></p><p class="${q.pay.rate ? "good" : "dim"}"><span>${icon("bonus")}Wealth bonus ${q.pay.rate ? "+" + Math.round(q.pay.rate * 100) + "%" : ""}</span><b>${q.pay.rate ? "+" + money(q.pay.bonus) : "from fort level 3"}</b></p>${q.pay.premium ? `<p class="good"><span>${icon("star")}Premium trade</span><b>+${money(q.pay.premium)}</b></p>` : ""}<p class="sum"><span>SHE PAYS</span><b>${money(q.pay.total)}</b></p></div>`;
    else { const use = helps(rows.map((r) => r.kind), level(), s.inv.mats); h += `<div class="till"><p><span>YOU GET</span></p><p class="yield">${MATERIALS.filter((m) => q.parts[m]).map((m) => matChip(m, "×" + q.parts[m], use[m] ? "want" : "")).join("") || "nothing picked"}</p><p class="dim"><span>Price given up</span><b>${money(q.cash)}</b></p>${Object.keys(use).length ? `<p class="good"><span>${icon("build")}Gives the ${words(use)} your next fort needs</span></p>` : ""}</div>`; }
    if (mode !== "inspect") h += (q.guard ? `<p class="warnline">${icon("warn")}There's a favourite or a legendary in there.</p>` : "") + b("trade", rows.length ? (armed ? "REALLY? " : "") + (mode === "sell" ? `SELL FOR ${money(q.pay.total)}` : `SCRAP ${rows.length}`) : mode === "sell" ? "PICK SOMETHING" : "PICK SOMETHING", armed ? "wide danger" : "wide go", !rows.length || pending > 0);
    side.innerHTML = h;
  }
  function flash(msg: string) { clearTimeout(timer); notice = msg; draw(); timer = window.setTimeout(() => { notice = ""; el.querySelector(".stamp")?.remove(); }, 1500); }

  el.onchange = (e) => { const t = e.target as HTMLSelectElement; if (t.hasAttribute("data-sort")) { sort = t.value; draw(); } };
  el.onkeydown = (e) => { const t = e.target as HTMLElement; if ((e.key === "Enter" || e.key === " ") && t.classList.contains("bin")) { e.preventDefault(); t.click(); } };
  el.onclick = (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>("[data-do]"); if (!button || !current || (button as HTMLButtonElement).disabled) return;
    const [op, id] = button.dataset.do!.split(":"), k = Number(id); if (op === "exit") { close(); return; }
    if (op === "tab") { tab = id as Tab; inspect = 0; draw(); return; }
    if (pending) return;
    const stash = current.inv.bank, rows = (kind: number) => stash.filter((r) => r.kind === kind);
    if (op !== "trade") armed = false;
    const add = (list: Rec[]) => { for (const r of list) { if (chosen.size >= 64) { flash("64 things at a time"); return; } chosen.add(r.id); } };
    // (a click on a card looks at it; at a counter it picks it too, or puts it back)
    if (op === "view" || op === "look" || op === "pick") { inspect = k; if (mode !== "inspect" && op !== "look") { const a = rows(k); if (a.every((r) => chosen.has(r.id))) for (const r of a) chosen.delete(r.id); else add(a); } }
    if (op === "one") { const r = rows(inspect).find((x) => !chosen.has(x.id)); if (r) add([r]); }
    if (op === "less") { const r = rows(inspect).filter((x) => chosen.has(x.id)).pop(); if (r) chosen.delete(r.id); }
    if (op === "all") add(stash.filter((r) => !r.favourite && LOOT[r.kind].rarity < 4 && !chosen.has(r.id)).slice(0, 64 - chosen.size));
    if (op === "clear") chosen.clear();
    if (op === "star") { const a = rows(inspect), f = a.find((r) => r.favourite) ?? a[0]; if (f) current.act("favourite", f.id); }
    if (op === "trade" && mode !== "inspect" && chosen.size) {
      const list = stash.filter((r) => chosen.has(r.id)), q = quote(list, level()); if (list.length !== chosen.size) return;
      if (q.guard && !armed) { armedAt = performance.now(); armed = true; receipt(); return; }
      if (armed && performance.now() - armedAt < 350) return; // (a double click isn't a decision)
      pending = performance.now(); current.trade(mode, [...chosen], armed); armed = false;
    }
    receipt();
  };
  return {
    get open() { return !el.hidden; }, get mode() { return mode; }, get tab() { return tab; },
    /** `look`: only looking (TAB), even beside a till or your own workbench */
    show(look = false, first?: Tab) { looking = look; chosen.clear(); inspect = 0; last = ""; armed = false; pending = 0; notice = ""; lastInv = undefined; if (first) tab = first; el.hidden = false; el.classList.add("opening"); setTimeout(() => el.classList.remove("opening"), 260); document.body.classList.add("boxed"); },
    hide() { el.hidden = true; document.body.classList.remove("boxed"); current = undefined; el.replaceChildren(); clearTimeout(timer); },
    /** the host has said yes: the till rings */
    receipt(msg: string) { if (!el.hidden) { chosen.clear(); pending = 0; flash(msg); } },
    update(s: ClientSession, where: Mode, cap: number, on: number[], at = "") {
      if (el.hidden) return;
      if (looking) where = "inspect"; place = at; carried = on;
      const signature = [at, s.inv.held, s.forts[s.slot], where, cap, on.join(".")].join("/"), changed = current !== s || last !== signature || lastInv !== s.inv;
      current = s; capacity = cap;
      if (pending && performance.now() - pending > 2400) { pending = 0; flash("That didn't go through. Try again."); }
      if (!changed) return;
      lastInv = s.inv; last = signature; if (where !== mode) { chosen.clear(); mode = where; armed = false; if (mode === "inspect" && tab === "stash") inspect = 0; }
      draw();
    },
  };
}
