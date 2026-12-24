// (RB31) THE FOLDER'S OWN DRAWINGS: made in code like the icons (thick ink, flat colour, one highlight), so they are sharp at any size, weigh a few
// hundred bytes and need no loading. Each is drawn on a 320 x 200 card. Put in the page once each and only when the page they belong to is open.
const K = "#1b1420";
const card = (sky: string, inside: string, cls = "") => `<svg class="scene ${cls}" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${sky}" d="M0 0h320v200H0z"/><g stroke="${K}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${inside}</g></svg>`;
/** drawn smaller round the middle: a wide, low card shows the strip between y = 32 and y = 168 */
const mid = (inside: string, k = 0.74) => `<g transform="translate(160 100) scale(${k}) translate(-160 -100)">${inside}</g>`;
const g = (x: number, y: number, s: number, inside: string, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${inside}</g>`;
/** rays behind the important thing */
const rays = (x: number, y: number, col: string) => `<g fill="${col}" stroke="none">${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, b = a + 0.24; return `<path d="M${x} ${y}L${(x + Math.cos(a) * 340).toFixed(0)} ${(y + Math.sin(a) * 340).toFixed(0)}L${(x + Math.cos(b) * 340).toFixed(0)} ${(y + Math.sin(b) * 340).toFixed(0)}z"/>`; }).join("")}</g>`;
const ridges = (x: number, y: number, w: number, h: number, step = 9) => `<path fill="none" stroke="rgba(90,50,10,.28)" stroke-width="2" d="${Array.from({ length: Math.floor(w / step) - 1 }, (_, i) => `M${x + (i + 1) * step} ${y + 3}v${h - 6}`).join("")}"/>`;
const tape = (x: number, y: number, w: number, turn: number) => `<path transform="translate(${x} ${y}) rotate(${turn})" fill="#f7efcf" stroke-width="2.5" d="M0 0h${w}v11H0z"/>`;

const bag = `<path fill="#c9955b" d="M-16 -14c-14 10-20 26-16 40 4 12 60 12 64 0 4-14-2-30-16-40z"/><path fill="#e6b97c" d="M-18 -30l9 6 9-8 9 8 9-6-4 16h-28z"/><text x="0" y="22" font-family="Bungee, Impact, sans-serif" font-size="34" text-anchor="middle" fill="#59b368" stroke-width="3" paint-order="stroke">$</text>`;
const wad = `<path fill="#3f8f4e" d="M-24 0h48v16h-48z"/><path fill="#59b368" d="M-24 -9h48V6h-48z"/><path fill="#f7efcf" d="M-6 -9H6V16H-6z" stroke-width="3"/>`;
const coin = `<circle fill="#ffcf2e" r="12"/><circle fill="#ffe88a" r="6" stroke-width="2.500"/>`;
const pile = [[-16, 0], [14, 1], [0, -9], [30, 2], [-32, 3]].map(([x, y]) => g(x, y, 0.8, coin)).join("");

/** heaped in front of the mansion's photograph */
export const loot = `<svg class="heap" viewBox="0 0 320 90" aria-hidden="true"><g stroke="${K}" stroke-width="5" stroke-linejoin="round">${g(48, 52, 1.05, bag, -6)}${g(276, 50, 1.15, bag, 7)}${g(112, 66, 1, wad, -5)}${g(112, 46, 1, wad, 4)}${g(212, 68, 1, wad, 5)}${g(162, 72, 1, pile)}${g(236, 78, 0.8, pile)}${g(80, 80, 0.8, pile)}</g></svg>`;

export const rocket = card("#5fb0e6", `${rays(150, 110, "#7cc4f0")}${mid(`
  <g fill="#fff7dc"><circle cx="96" cy="184" r="24"/><circle cx="206" cy="186" r="26"/><circle cx="128" cy="192" r="26"/><circle cx="172" cy="194" r="28"/><circle cx="60" cy="196" r="20"/><circle cx="246" cy="198" r="22"/></g>
  <path fill="#ff8a1f" d="M128 146h46l-8 34-9-13-7 24-9-25-7 13z"/><path fill="#ffd838" d="M139 148h24l-7 22-5 8-6-9z" stroke-width="3"/>
  <g transform="rotate(5 150 90)"><path fill="#ff4a34" d="M120 98 88 142l34 2zM182 98l32 44-34 2z"/><path fill="#d3a468" d="M118 62c2-28 16-44 32-52 16 8 30 24 32 52v84h-64z"/>${ridges(118, 62, 64, 84)}<path fill="#ff4a34" d="M122 48c4-20 16-32 28-38 12 6 24 18 28 38z"/><circle fill="#9fd4ee" cx="150" cy="78" r="16"/><path fill="none" stroke="#fff" stroke-width="4" d="M141 74c2-5 6-7 10-7"/>${tape(112, 112, 46, -12)}${tape(146, 128, 42, 9)}<path fill="#a97843" d="M114 144h72v12h-72z"/></g>
  <text x="246" y="70" font-family="Bungee, Impact, sans-serif" font-size="20" fill="#fff7dc" stroke-width="5" paint-order="stroke" transform="rotate(9 246 70)" text-anchor="middle">THIS SIDE</text><text x="246" y="92" font-family="Bungee, Impact, sans-serif" font-size="20" fill="#fff7dc" stroke-width="5" paint-order="stroke" transform="rotate(9 246 92)" text-anchor="middle">UP</text>`)}`);

const flag = (x: number, c: string) => `<path fill="${c}" d="M${x} 22h24l-12 24z" stroke-width="3.500"/>`;
export const mayor = card("#7a5fc4", `${rays(160, 90, "#8d73d6")}${mid(`
  <path fill="none" d="M-90 14c110 18 390 18 500 0"/>${[-62, -28, 6, 40, 74, 108, 142, 176, 210, 244, 278, 312, 346].map((x, i) => flag(x, ["#ff5a3c", "#fff7dc", "#4a9be0"][i % 3])).join("")}
  <path fill="#b3242c" d="M-90 156h500v90H-90z"/><path fill="#ffcf2e" d="M-90 156h500v10H-90z" stroke-width="3.500"/>
  <path fill="#d3a468" d="M108 92h104l-10 92h-84z"/>${ridges(116, 94, 88, 88)}<path fill="#a97843" d="M98 78h124v18H98z"/>
  <path fill="#ffcf2e" d="M160 104l9 18 20 3-15 14 4 20-18-10-18 10 4-20-15-14 20-3z"/>${tape(104, 162, 40, -8)}
  <path fill="none" stroke-width="8" d="M160 78V58"/><path fill="#4b5563" d="M146 26c0-18 28-18 28 0v20c0 16-28 16-28 0z"/><path fill="none" stroke="#9fb4c4" stroke-width="3" d="M147 30h26M147 38h26"/>
  <g transform="rotate(-6 48 122)"><path fill="#fff7dc" d="M8 96h80v44H8z"/><text x="48" y="116" font-family="Bungee, Impact, sans-serif" font-size="15" fill="${K}" stroke="none" text-anchor="middle">VOTE</text><text x="48" y="133" font-family="Bungee, Impact, sans-serif" font-size="15" fill="#d8341f" stroke="none" text-anchor="middle">BANDIT</text></g>
  <g transform="rotate(7 272 122)"><path fill="#ffe88a" d="M234 98h76v40h-76z"/><text x="272" y="115" font-family="Bungee, Impact, sans-serif" font-size="12" fill="${K}" stroke="none" text-anchor="middle">MOSTLY</text><text x="272" y="130" font-family="Bungee, Impact, sans-serif" font-size="12" fill="${K}" stroke="none" text-anchor="middle">HONEST</text></g>`)}`);

const gem = (c: string, l: string) => `<path fill="${c}" d="M-14 -10h28l9 11-23 20-23-20z"/><path fill="${l}" d="M-14 -10H0l-6 11h-17z" stroke-width="2.500"/>`;
export const chest = card("#1f7f78", `${rays(160, 110, "#2a948b")}${mid(`
  <path fill="#8a5a2e" d="M72 78c0-44 176-44 176 0v14H72z"/><path fill="#d3a468" d="M82 74c4-32 152-32 156 0z"/>${ridges(90, 50, 140, 26, 12)}<path fill="#ffcf2e" d="M66 86h188v12H66z"/>
  <path fill="#ffe88a" d="M80 118c12-26 40-30 58-22 20-18 50-12 58 4 22-6 38 2 46 18z"/>
  ${g(100, 110, 0.95, coin)}${g(128, 100, 0.95, coin)}${g(222, 108, 0.95, coin)}${g(152, 106, 0.95, coin)}${g(192, 84, 1.15, gem("#ff5ab0", "#ffb3dc"), 12)}${g(118, 80, 0.95, gem("#4aa8ff", "#b8e0ff"), -14)}${g(214, 112, 0.7, gem("#59d36a", "#c9f2c6"), 20)}
  <path fill="#ffd838" d="M150 86c2-6 9-4 14-5-7-8-3-22 9-22 10 0 14 8 11 15 10 2 14 11 11 20-4 10-34 11-42 1-3-3-3-6-3-9z"/><path fill="#ff8a1f" d="M162 68l-13 2 11 7z" stroke-width="3"/><circle fill="${K}" cx="172" cy="68" r="2.500" stroke="none"/>
  <path fill="#a97843" d="M70 116h180v62H70z"/>${ridges(76, 116, 168, 62, 12)}<path fill="#ffcf2e" d="M70 116h16v62H70zM234 116h16v62h-16zM146 108h28v32h-28z"/><circle fill="${K}" cx="160" cy="121" r="4" stroke="none"/><path d="M160 121v9" stroke-width="4"/>${tape(94, 150, 42, -9)}`, 0.8)}`);

/** nothing in your pockets: trousers turned out, and a moth */
export const noLoot = card("#f3dfb0", `${mid(`<path fill="#4a78b8" d="M92 18h136l12 170h-62l-18-96-18 96H80z"/><path fill="#7ba3d8" d="M90 18h140l2 22H88z"/><path fill="none" stroke="#ffcf3a" stroke-width="3" stroke-dasharray="7 6" d="M160 44v36"/>
  <path fill="#fff7dc" d="M94 50c-34-2-46 16-40 40 14 6 34-4 44-22zM226 50c34-2 46 16 40 40-14 6-34-4-44-22z"/><path fill="none" stroke-width="3" d="M66 66l8 10M254 66l-8 10"/>
  <g transform="rotate(-14 280 38)"><path fill="#c9b88e" d="M280 40c-16-22-32-12-24 4 4 8 14 8 24-4zM280 40c16-22 32-12 24 4-4 8-14 8-24-4z" stroke-width="3.500"/><path stroke-width="5" d="M280 32v18"/></g><path fill="none" stroke-width="3" stroke-dasharray="2 9" d="M262 60c-8 8-10 14-8 22"/>`, 0.8)}`);
/** an empty fort: a cardboard box with a rat looking out */
export const noStash = card("#bfe0ee", `${mid(`<path fill="#8fc46a" d="M-90 158h500v90H-90z"/><path fill="#a97843" d="M74 76h172v96H74z"/>${ridges(76, 76, 168, 96, 11)}<path fill="#d3a468" d="M74 76 44 46h86l30 30zM246 76l30-30h-86l-30 30z"/>
  <path fill="${K}" d="M126 172v-34c0-24 68-24 68 0v34z"/><path fill="#9a92a8" d="M138 172c-2-30 44-30 44 0z"/><circle fill="#c9b8c8" cx="142" cy="146" r="8"/><circle fill="#c9b8c8" cx="178" cy="146" r="8"/><circle fill="#fff" cx="152" cy="160" r="4.500" stroke-width="2.500"/><circle fill="#fff" cx="168" cy="160" r="4.500" stroke-width="2.500"/>
  <g transform="rotate(-5 210 104)"><path fill="#fff7dc" d="M176 88h64v28h-64z" stroke-width="4"/><text x="208" y="108" font-family="Bungee, Impact, sans-serif" font-size="15" fill="${K}" stroke="none" text-anchor="middle">TO LET</text></g>${tape(84, 96, 44, -8)}`, 0.85)}`);

/** (RB31.3) sky, a cloud and some bushes, behind a photograph */
export const hills = `<svg class="hills" viewBox="0 0 320 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#4aa9ef" d="M0 0h320v190H0z"/><g fill="#eaf6ff"><path d="M-6 128c4-18 26-20 34-8 12-12 34-4 34 10 12 0 16 12 8 18H-6zM246 66c4-16 24-18 32-6 12-10 32-2 32 10h16v16h-82c-10-4-8-18 2-20z"/></g><g fill="#5fae3c"><circle cx="8" cy="176" r="26"/><circle cx="42" cy="186" r="24"/><circle cx="76" cy="196" r="20"/><circle cx="312" cy="172" r="28"/><circle cx="276" cy="184" r="25"/><circle cx="240" cy="196" r="20"/></g><g fill="#7cc653"><circle cx="2" cy="168" r="14"/><circle cx="38" cy="178" r="12"/><circle cx="318" cy="162" r="15"/><circle cx="280" cy="175" r="12"/></g></svg>`;
