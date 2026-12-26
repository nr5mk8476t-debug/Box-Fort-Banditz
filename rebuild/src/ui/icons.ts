// (RB30) THE GAME'S OWN ICONS: one drawn set, used everywhere (never the computer's emoji). Each is a small picture on a 64 x 64 square: a thick ink
// outline, flat colour, one highlight. The whole sheet goes into the page once; `icon("wood")` is then only a reference to it, so a hundred of them
// cost nothing to make. A new icon: add it here and it exists everywhere.
import type { Material } from "../sim/loot.js";

const INK = "#1b1420";
const S: Record<string, string> = {
  // ---- the six materials
  wood: `<path fill="#c98a4b" d="M6 36 48 25l10 8v12L16 57 6 49z"/><path fill="#e6ad6b" d="M6 20 46 9l12 8v11L18 40 6 32z"/><path fill="none" stroke-width="2.5" d="M18 28 58 17M18 28v12M27 22l11-3M30 33l16-4"/><path fill="none" stroke-width="2.5" d="M16 46 58 34M16 46v11"/>`,
  metal: `<path fill="#dbe5ea" d="M4 20 44 6l16 7-40 15z"/><path fill="#8fa1ae" d="M4 20l16 8v7l-5-2v10l5 2v8L4 45v-7l4 2V30l-4-2z"/><path fill="#aebdc8" d="M20 28l40-15v7l-7 3v11l7-3v8L20 53v-8l8-3V32l-8 3z"/><path fill="#6f828f" stroke-width="2.5" d="M28 32l25-9v11l-25 8z"/>`,
  electronics: `<path fill="none" stroke="#e8b83a" stroke-width="5" d="M10 22H3M10 33H3M10 44H3M61 20h-7M61 31h-7M61 42h-7M20 10V4M32 10V4M44 10V4M20 60v-7M32 60v-7M44 60v-7"/><path fill="#2f9e4b" d="M10 10h44v44H10z"/><path fill="#1c6b33" stroke-width="3" d="M21 21h22v22H21z"/><path fill="none" stroke="#a8ecb0" stroke-width="2.500" d="M15 17h7M42 49h7M15 47h5v-5M49 17h-5v5"/><path fill="#58c86e" stroke="none" d="M25 25h8v4h-8z"/>`,
  rubber: `<path fill="#3b3644" d="M32 4l7 3 7-1 4 6 7 3v7l4 6-3 6 1 7-5 5-3 7-7 1-5 5-7-2-7 2-5-5-7-1-3-7-5-5 1-7-3-6 4-6v-7l7-3 4-6 7 1z"/><circle fill="#5b5566" cx="32" cy="32" r="18"/><circle fill="#d8dde3" cx="32" cy="32" r="10"/><circle fill="${INK}" cx="32" cy="32" r="3"/>`,
  fabric: `<path fill="#e0489a" d="M20 16 58 8v34L20 54z"/><path fill="#ffb3dc" d="M30 14v37l8-2V12zM48 10v35l6-2V9z" stroke="none"/><path fill="none" d="M20 16 58 8v34L20 54z"/><ellipse fill="#b52f79" cx="17" cy="35" rx="11" ry="20"/><path fill="none" stroke="#ffb3dc" stroke-width="3" d="M17 23c6 3 6 21 0 24-5-4-5-15 0-17"/>`,
  luxury: `<path fill="#ffcf2e" d="M16 10h32l13 17-29 31L3 27z"/><path fill="#fff1a6" d="M16 10h16l-9 17H3z"/><path fill="#e59b14" d="M41 27h20L32 58z"/><path fill="none" stroke-width="3" d="M3 27h58M16 10l7 17 9 31 9-31 7-17M23 27l9-17 9 17"/>`,
  // ---- money and winning
  coins: `<path fill="#e09a12" d="M8 40v9c0 7 34 7 34 0v-9z"/><ellipse fill="#ffcf2e" cx="25" cy="40" rx="17" ry="7"/><path fill="#e09a12" d="M20 21v11c0 8 38 8 38 0V21z"/><path fill="none" stroke-width="3" d="M20 27c0 8 38 8 38 0"/><ellipse fill="#ffdc4a" cx="39" cy="20" rx="19" ry="8"/><path fill="none" stroke="#fff3b8" stroke-width="3" d="M28 19c3-3 8-4 13-4"/>`,
  cash: `<path fill="#59b368" d="M4 16h56v34H4z" transform="rotate(-6 32 33)"/><path fill="none" stroke="#c9f2c6" stroke-width="2.5" d="M10 22h44v22H10z" transform="rotate(-6 32 33)"/><circle fill="#c9f2c6" cx="32" cy="33" r="10"/><path fill="none" stroke-width="3.5" d="M36 28c-6-4-10 2-5 4.500 6 2.500 2 9-5 5M31.500 25v16"/>`,
  moneybag: `<path fill="#c9955b" d="M22 20c-12 8-18 20-15 31 2 8 48 8 50 0 3-11-3-23-15-31z"/><path fill="#e6b97c" d="M20 6l7 5 5-6 5 6 7-5-3 14H23z"/><path fill="none" stroke="#7a2f1e" stroke-width="5" d="M21 20h22"/><path fill="none" stroke="#1f6b35" stroke-width="5" d="M38 34c-7-5-13 1-7 5 8 4 4 12-6 7M32 29v22"/>`,
  coin: `<circle fill="#ffcf2e" cx="32" cy="32" r="26"/><circle fill="#ffe88a" cx="32" cy="32" r="18" stroke-width="3"/><path fill="none" stroke-width="5" d="M39 25c-8-5-15 1-7 6s4 13-8 7M32 19v26"/>`,
  bonus: `<circle fill="#ffcf2e" cx="26" cy="36" r="22"/><path fill="none" stroke-width="4.500" d="M32 30c-7-4-12 1-6 5s3 11-7 6M26 25v23"/><path fill="#59d36a" d="M46 3h9v9h8v9h-8v9h-9v-9h-9v-9h9z"/>`,
  crown: `<path fill="#ffcf2e" d="M8 52 4 18l16 12L32 8l12 22 16-12-4 34z"/><path fill="#fff1a6" d="M10 45h44l-1 7H9z" stroke-width="3"/><circle fill="#ff5a3c" cx="32" cy="36" r="4" stroke-width="3"/>`,
  trophy: `<path fill="#ffcf2e" d="M16 6h32v16c0 12-7 19-16 19S16 34 16 22z"/><path fill="none" stroke-width="5" d="M16 12H6c0 12 4 16 12 17M48 12h10c0 12-4 16-12 17"/><path fill="#c98a4b" d="M27 40h10v9h9v9H18v-9h9z"/>`,
  // ---- the fort, by level
  fort: `<path fill="#d3a468" d="M6 58V28h8v-8h9v8h18v-8h9v8h8v30z"/><path fill="#1b1420" d="M25 58V44c0-9 14-9 14 0v14z"/><path fill="#ff5a3c" d="M32 26V5l16 6-16 6"/>`,
  hammer: `<path fill="#c98a4b" d="M27 26h10v33H27z"/><path fill="#9fb4c4" d="M12 8h30c8 0 13 5 13 12H42v7H12z"/>`,
  board: `<path fill="#e6b97c" d="M8 6h48v36H8z"/><path fill="none" stroke-width="4" d="M16 16h30M16 24h22M16 32h26"/><path fill="#c98a4b" d="M18 42h8v18h-8zM38 42h8v18h-8z"/>`,
  // ---- the clock
  sun: `<path fill="#ff9d2e" d="M32 2l6 11 12-4-1 13 13 4-9 8 7 11-13 1-1 13-11-6-9 9-5-12-13 2 4-12L2 32l10-8-5-12 13 1z"/><circle fill="#ffd838" cx="32" cy="32" r="14"/>`,
  moon: `<path fill="#c9d6ff" d="M42 6a27 27 0 1 0 15 40A23 23 0 0 1 42 6z"/><path fill="#ffe88a" d="M50 12l2.500 6 6 .500-5 4 2 6-5.500-3.500-5.500 3.500 2-6-5-4 6-.500z" stroke-width="3"/>`,
  prep: `<path fill="#e6b97c" d="M14 4h36v9L36 32l14 19v9H14v-9l14-19-14-19z"/><path fill="#ffd838" d="M22 52l10-12 10 12v3H22zM22 14h20l-7 10h-6z" stroke-width="2.500"/>`,
  clock: `<circle fill="#fff7dc" cx="32" cy="34" r="25"/><path fill="none" stroke-width="5" d="M32 19v16l10 6"/><path fill="#ff5a3c" d="M26 3h12v7H26z"/>`,
  // ---- you
  hand: `<path fill="#fff7dc" d="M18 36V15c0-7 8-7 8 0v-5c0-7 9-7 9 0v4c0-6 8-6 8 0v6c0-5 8-5 8 0v20c0 14-7 20-18 20-10 0-14-4-19-13l-8-13c-3-6 4-9 7-5z"/><path fill="none" stroke-width="3" d="M26 15v15M35 14v16M43 20v11"/>`,
  hands2: `<path fill="#d3a468" d="M12 8h40v26H12z"/><path fill="none" stroke-width="3" d="M12 16h40M32 8v8"/><path fill="#fff7dc" d="M4 32c0-6 8-6 8 0v5h11c6 0 6 8 0 8h-4v10H9c-4-4-5-12-5-23zM60 32c0-6-8-6-8 0v5H41c-6 0-6 8 0 8h4v10h10c4-4 5-12 5-23z"/>`,
  drag: `<path fill="#d3a468" d="M28 14h32v32H28z"/><path fill="none" stroke-width="3" d="M28 24h32M44 14v10"/><path fill="none" stroke-width="5" d="M28 38 6 28M6 28l6 13M6 28l12-3"/><path fill="none" stroke-width="3.500" d="M30 54h28M22 54h2"/>`,
  pocket: `<path fill="#4a78b8" d="M8 12h48v28c0 12-10 18-24 18S8 52 8 40z"/><path fill="#7ba3d8" d="M8 12h48v10H8z"/><path fill="none" stroke="#ffcf3a" stroke-width="2.500" stroke-dasharray="5 4" d="M14 28v12c0 8 7 12 18 12s18-4 18-12V28"/>`,
  bolt: `<path fill="#ffd838" d="M37 3 10 36h16l-5 25 33-36H35z"/>`,
  fist: `<path fill="#fff7dc" d="M12 26c-2-10 8-12 10-6 0-8 10-8 11-1 1-7 10-6 10 1 2-5 10-3 9 3v16c0 11-7 19-19 19-13 0-21-8-21-20z"/><path fill="none" stroke-width="3.500" d="M22 21v12M33 20v12M43 21v12M12 38h20"/>`,
  dizzy: `<circle fill="#ffd838" cx="32" cy="36" r="22"/><path fill="none" stroke-width="4" d="M20 28l9 8M29 28l-9 8M36 28l9 8M45 28l-9 8M24 48c5-4 11-4 16 0"/><path fill="#fff1a6" d="M10 5l2 5 5 1-4 4 1 5-4-3-5 3 1-5-4-4 5-1zM54 3l2 5 5 1-4 4 1 5-4-3-5 3 1-5-4-4 5-1z" stroke-width="2.500"/>`,
  slow: `<path fill="#8fc46a" d="M12 42c0-16 10-25 21-25s20 9 20 25z"/><path fill="none" stroke-width="3" d="M20 42l5-14h15l5 14M32 28V18"/><path fill="#c9e6a4" d="M50 34c0-8 11-8 11 1s-6 10-11 9zM14 42h10v9H14zM40 42h10v9H40z"/>`,
  star: `<path fill="#ffd838" d="M32 4l9 18 20 3-15 14 4 20-18-10-18 10 4-20L3 25l20-3z"/>`,
  starOff: `<path fill="#6d6472" d="M32 4l9 18 20 3-15 14 4 20-18-10-18 10 4-20L3 25l20-3z"/>`,
  cuffs: `<circle fill="none" stroke-width="13" cx="18" cy="40" r="12"/><circle fill="none" stroke-width="13" cx="46" cy="40" r="12"/><circle fill="none" stroke="#b9c8d4" stroke-width="6" cx="18" cy="40" r="12"/><circle fill="none" stroke="#b9c8d4" stroke-width="6" cx="46" cy="40" r="12"/><path fill="none" stroke-width="10" d="M20 25c4-14 20-14 24 0"/><path fill="none" stroke="#b9c8d4" stroke-width="4" stroke-dasharray="6 3" d="M20 25c4-14 20-14 24 0"/>`,
  police: `<path fill="#3f6fd0" d="M8 30c0-16 48-16 48 0v8H8z"/><path fill="${INK}" d="M4 38h56l-6 12H10z"/><path fill="#ffd838" d="M32 20l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" stroke-width="2.500"/>`,
  // ---- places and people
  shop: `<path fill="#e6b97c" d="M9 28h46v30H9z"/><path fill="#ff5a3c" d="M8 8h48l6 20H2z"/><path fill="#fff7dc" d="M18 8h9l-1 20h-9zM37 8h9l2 20h-9z" stroke="none"/><path fill="none" d="M8 8h48l6 20H2z"/><path fill="#7a4a2a" d="M34 38h13v20H34z"/><path fill="#9fd4ee" d="M15 36h13v12H15z"/>`,
  sell: `<path fill="#ff8fc7" d="M8 30c0-14 12-20 26-20 6-5 10-5 13-3l-2 7c6 3 9 8 9 14l6 2v11h-7l-7 6v11H37v-7H25v7H14V46C10 42 8 37 8 30z"/><circle fill="${INK}" cx="46" cy="26" r="2.500" stroke="none"/><path fill="none" stroke-width="5" d="M26 14h11"/><circle fill="#ffcf2e" cx="31" cy="6" r="5" stroke-width="3"/>`,
  scrap: `<path fill="#e8792a" d="M10 6h44l-6 18H16z"/><path fill="#9fb4c4" d="M8 24h48v20H8z"/><path fill="#fff7dc" d="M12 24l5 8 5-8 5 8 5-8 5 8 5-8 5 8 5-8z" stroke-width="3"/><path fill="#59b368" d="M14 48h9v11h-9zM28 48h9v13h-9zM42 48h9v10h-9z" stroke-width="3"/>`,
  build: `<path fill="#ffd12e" d="M8 40c0-28 48-28 48 0z"/><path fill="#ffe88a" d="M26 12h12v20H26z"/><path fill="#ffd12e" d="M3 40h58v9H3z"/>`,
  crate: `<path fill="#d3a468" d="M6 22h52v36H6z"/><path fill="#e6b97c" d="M6 22 14 8h36l8 14z"/><path fill="#f7efcf" d="M26 8h12v24H26z" stroke-width="3"/>`,
  duck: `<path fill="#ffd838" d="M8 38c2-6 10-4 16-6-8-8-4-24 10-24 11 0 15 9 12 16 12 2 16 12 12 22-4 11-38 13-46 2-3-3-4-7-4-10z"/><path fill="#ff8a2e" d="M22 18 8 20c0 6 8 8 15 6z"/><circle fill="${INK}" cx="33" cy="17" r="2.500" stroke="none"/>`,
  tv: `<path fill="none" stroke-width="5" d="M22 3l10 12L42 3"/><path fill="#7a4a2a" d="M5 15h54v42H5z"/><path fill="#5fb4ee" d="M12 22h32v28H12z"/><circle fill="#ffd838" cx="52" cy="28" r="3.500" stroke-width="2.500"/><circle fill="#ff5a3c" cx="52" cy="40" r="3.500" stroke-width="2.500"/>`,
  walker: `<circle fill="#f0b98a" cx="34" cy="12" r="9"/><path fill="#7a5fc4" d="M24 24h18l3 19-7 1 5 16H33l-4-12-6 12H12l9-20z"/>`,
  car: `<path fill="#ff5a3c" d="M4 42V30l12-3 7-13h22l9 13 6 4v11z"/><path fill="#9fd4ee" d="M22 27l5-8h7v8zM39 19h5l6 8H39z" stroke-width="3"/><circle fill="#3b3644" cx="18" cy="45" r="8"/><circle fill="#3b3644" cx="47" cy="45" r="8"/>`,
  home: `<path fill="#d3a468" d="M10 30h44v29H10z"/><path fill="#ff5a3c" d="M32 5 62 32H2z"/><path fill="${INK}" d="M26 59V42h12v17z"/>`,
  arrow: `<path fill="#ffcf3a" d="M32 3 58 56 32 44 6 56z"/>`,
  // ---- Barry's and the man in the coat's
  backpack: `<path fill="none" stroke-width="5.500" d="M22 13c0-13 20-13 20 0"/><path fill="#e0901f" d="M11 27c0-11 8-15 21-15s21 4 21 15v29c0 3-2 4-4 4H15c-2 0-4-1-4-4z"/><path fill="#f7b73a" d="M13 26c1-9 8-12 19-12s18 3 19 12v8c-12 6-26 6-38 0z"/><path fill="#f7b73a" d="M20 42h24v16H20zM6 40h9v16H9c-2 0-3-1-3-3zM49 40h9v13c0 2-1 3-3 3h-6z"/><path fill="#fff3c4" d="M28 32h8v9h-8zM29 48h6v5h-6z" stroke-width="3"/>`,
  sack: `<path fill="#e8dcc0" d="M24 20c-14 8-20 18-18 30 2 11 50 11 52 0 2-12-4-22-18-30z"/><path fill="#c9b88e" d="M20 6h24l-5 14H25z"/><path fill="none" stroke-width="3" d="M22 32h20v16H22z" stroke-dasharray="4 3"/>`,
  belt: `<path fill="#8a5a2e" d="M2 24h60v18H2z"/><path fill="#ffcf2e" d="M20 17h24v32H20z"/><path fill="#8a5a2e" d="M27 24h10v18H27z"/>`,
  shoes: `<path fill="#1f6fe0" d="M4 40c1-8 4-14 9-16l5 5 6-9c3 9 9 13 20 15 10 2 16 5 16 13H4z"/><path fill="#fff" d="M4 46h56c0 6-2 9-6 9H9c-4 0-5-4-5-9z"/><path fill="#4b97ff" stroke="none" d="M12 30l5 4 5-6 3 5-8 7-9-1z"/><path fill="none" stroke="#fff" stroke-width="4" d="M25 29l6-4M30 33l6-4M36 36l5-4"/><path fill="#ffcf2e" stroke-width="2" d="M17 36l2 4 4 .500-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z"/>`,
  springs: `<path fill="#4a78b8" d="M14 4h18v18l22 6v10H14z"/><path fill="none" stroke-width="10" d="M20 43l26 4-26 5 26 5"/><path fill="none" stroke="#c9d6df" stroke-width="4.500" d="M20 43l26 4-26 5 26 5"/>`,
  pads: `<path fill="#e8792a" d="M14 8c8-5 28-5 36 0 5 12 5 36 0 46-8 6-28 6-36 0-5-10-5-34 0-46z"/><path fill="#ffb347" d="M22 20c6-3 14-3 20 0 2 7 2 17 0 24-6 3-14 3-20 0-2-7-2-17 0-24z"/>`,
  skates: `<path fill="#7a5fc4" d="M14 4h19v18l18 6c5 2 6 7 6 12H14z"/><path fill="#fff7dc" d="M12 38h47v8H12z"/><circle fill="#ff5ad8" cx="20" cy="53" r="7"/><circle fill="#ff5ad8" cx="48" cy="53" r="7"/>`,
  trolley: `<path fill="none" stroke-width="5" d="M3 10h10l8 34h32"/><path fill="#c9d6df" d="M14 15h46l-6 22H19z"/><path fill="none" stroke-width="3" d="M27 15l2 22M39 15v22M51 15l-3 22M16 26h42"/><circle fill="#3b3644" cx="25" cy="53" r="6"/><circle fill="#3b3644" cx="48" cy="53" r="6"/>`,
  sling: `<path fill="#e0489a" d="M6 12c8 24 44 24 52 0l3 12c-6 32-52 32-58 0z"/><path fill="none" stroke="#ffb3dc" stroke-width="3" stroke-dasharray="5 4" d="M10 26c8 20 36 20 44 0"/>`,
  peel: `<path fill="#ffd838" d="M28 8h9l1 14c10 4 18 14 21 27-9-5-15-7-19-7 0 6-2 12-6 17-5-4-8-9-9-16-6 1-13 4-20 9 1-14 9-25 21-30z"/><path fill="#7a5a1e" d="M28 4h9v9h-9z"/>`,
  marbles: `<circle fill="#3f8fff" cx="20" cy="24" r="14"/><circle fill="#ff5a3c" cx="46" cy="30" r="12"/><circle fill="#59d36a" cx="28" cy="49" r="11"/><path fill="none" stroke="#fff" stroke-width="3.500" d="M13 20c2-4 5-5 8-5M40 27c1-3 3-4 6-4M22 46c1-3 3-4 5-4"/>`,
  chicken: `<path fill="#ffd838" d="M22 26c-3-12 16-14 17-3 7 6 16 8 21 4-1 16-10 27-25 28-11 0-17-8-16-16z"/><path fill="#ff5a3c" d="M22 16c-2-9 5-9 6-5 2-7 9-6 8 1 5-2 7 4 3 7z"/><path fill="#ff8a2e" d="M22 25 9 28l12 6z"/><circle fill="${INK}" cx="30" cy="23" r="2.500" stroke="none"/><path fill="none" stroke-width="4" d="M33 54v8M42 53l3 8"/>`,
  lockpick: `<path fill="none" stroke-width="13" stroke-linecap="round" d="M16 48 50 14"/><path fill="none" stroke="#c9d6df" stroke-width="6" stroke-linecap="round" d="M20 44 50 14l6 5"/><path fill="#ff5a3c" d="M5 50l9-9 10 10-9 9z"/>`,
  gate: `<path fill="#9c5f3c" d="M4 12h11v46H4zM49 12h11v46H49z"/><path fill="none" stroke-width="5" d="M15 22h34M15 48h34M23 20v32M32 17v35M41 20v32"/><path fill="#ffcf2e" d="M26 32h12v11H26z"/>`,
  horn: `<path fill="#ff5a3c" d="M24 24 56 8v44L24 38z"/><path fill="#fff7dc" d="M52 7h8v46h-8z"/><path fill="#c9d6df" d="M8 22h17v36H8z"/><path fill="#3f6fd0" d="M8 32h17v14H8z"/>`,
  bag: `<path fill="none" stroke-width="5" d="M21 20c0-20 22-20 22 0"/><path fill="#e8792a" d="M9 18h46l4 40H5z"/><circle fill="${INK}" cx="21" cy="26" r="2.500" stroke="none"/><circle fill="${INK}" cx="43" cy="26" r="2.500" stroke="none"/>`,
  // ---- small marks
  tick: `<path fill="none" stroke-width="15" d="M10 34l15 15L54 15"/><path fill="none" stroke="#59d36a" stroke-width="8" d="M10 34l15 15L54 15"/>`,
  cross: `<path fill="none" stroke-width="15" d="M14 14l36 36M50 14L14 50"/><path fill="none" stroke="#ff5a3c" stroke-width="8" d="M14 14l36 36M50 14L14 50"/>`,
  lock: `<path fill="none" stroke-width="13" d="M20 30V20c0-16 24-16 24 0v10"/><path fill="none" stroke="#c9d6df" stroke-width="6" d="M20 30V20c0-16 24-16 24 0v10"/><path fill="#ffcf2e" d="M10 28h44v31H10z"/><path fill="${INK}" d="M28 40h8v12h-8z" stroke="none"/>`,
  heart: `<path fill="#ff5a7a" d="M32 58C10 42 4 30 6 20 9 6 26 4 32 18 38 4 55 6 58 20c2 10-4 22-26 38z"/>`,
  heartOff: `<path fill="#fff7dc" d="M32 58C10 42 4 30 6 20 9 6 26 4 32 18 38 4 55 6 58 20c2 10-4 22-26 38z"/>`,
  eye: `<path fill="#fff7dc" d="M3 32c12-22 46-22 58 0-12 22-46 22-58 0z"/><circle fill="#3f8fff" cx="32" cy="32" r="11"/><circle fill="${INK}" cx="32" cy="32" r="4"/>`,
  warn: `<path fill="#ffd838" d="M32 5 61 57H3z"/><path fill="none" stroke-width="6" d="M32 24v15M32 47v1"/>`,
  go: `<path fill="none" stroke="currentColor" stroke-width="6.500" d="M7 32h48M37 14l19 18-19 18"/>`,
  mark: `<path fill="#f9e9cc" stroke="none" d="M15 5h34v54L32 44 15 59z"/>`,
  up: `<path fill="#59d36a" d="M32 4 58 32H44v28H20V32H6z"/>`,
  // ---- rarity: a shape each, so it never rests on colour alone
  r0: `<circle fill="#59E66B" cx="32" cy="32" r="22"/>`,
  r1: `<path fill="#429CFF" d="M32 5 59 32 32 59 5 32z"/>`,
  r2: `<path fill="#FF63CF" d="M32 6 61 56H3z"/>`,
  r3: `<path fill="#FF4545" d="M22 5h20v17h17v20H42v17H22V42H5V22h17z"/>`,
  // (legendary is a crown: a gold star means "your fort needs this", RB31)
  r4: `<path fill="#FFD438" d="M7 54 3 17l16 13L32 7l13 23 16-13-4 37z"/>`,
};
export type IconName = keyof typeof S & string;
export const ICONS = Object.keys(S);

let laid = false;
/** put the sheet in the page (once) */
export function layIcons() {
  if (laid || typeof document === "undefined") return; laid = true;
  const d = document.createElement("div"); d.hidden = false; d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${ICONS.map((k) => `<symbol id="ic-${k}" viewBox="0 0 64 64"><g stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${S[k]}</g></symbol>`).join("")}</svg>`;
  document.body.prepend(d);
}
/** an icon, as text for the page. `label`: said aloud to someone who can't see it (nothing if the words beside it already say it) */
export const icon = (name: string, cls = "", label = ""): string => `<svg class="ic ${cls}" ${label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`}><use href="#ic-${S[name] ? name : "warn"}"/></svg>`;
/** a material and how many: the same everywhere. `state`: enough of it, or short */
export const matChip = (m: Material | string, n: number | string, state = ""): string => `<span class="mat ${state}" title="${MAT_LABEL[m] ?? m}">${icon(m)}<b>${n}</b></span>`;
/** (RB35.1) the same drawing as a picture's address, for something painted on a canvas (the map) */
export const iconUrl = (name: string): string => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><g stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${S[name] ?? S.warn}</g></svg>`);
export const MAT_LABEL: Record<string, string> = { wood: "Wood", metal: "Metal", electronics: "Electronics", rubber: "Rubber", fabric: "Fabric", luxury: "Luxury scrap" };
export const rarityIcon = (r: number) => icon("r" + r);
export const money = (n: number): string => "$" + Math.round(n).toLocaleString("en-AU");
