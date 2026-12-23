// RB26.1: the game as a handful of files for a private play link (a page host that serves no .glb, inside a sandboxed
// frame): models and sounds packed into the script, and `fetch` taught to read them from there. Solo play only: such a
// page can't reach the matchmaker. Usage, from rebuild/: node tools/play-page.mjs <out dir>
import { build } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const out = process.argv[2], square = process.argv.includes("--square"); // (--square: RB27.0, Central Square's grey-box switched on)
 if (!out) throw new Error("say where to put it");
await build({ base: "./", logLevel: "warn", build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 1e8, chunkSizeWarningLimit: 1e6 } });
const p = join(out, "index.html"), SHIM = `<script>
${square ? "window.BFB_SQUARE=1;" : ""}
{ const real = window.fetch.bind(window);
  window.fetch = (r, o) => { const u = typeof r === "string" ? r : r && r.url || String(r); if (!u.startsWith("data:")) return real(r, o);
    const c = u.indexOf(","), head = u.slice(5, c), body = u.slice(c + 1); let b;
    if (head.endsWith(";base64")) { const s = atob(body); b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); } else b = new TextEncoder().encode(decodeURIComponent(body));
    return Promise.resolve(new Response(b, { status: 200, headers: { "Content-Type": head.split(";")[0] || "application/octet-stream" } })); }; }
</script>`;
let h = readFileSync(p, "utf8");
h = h.replace("history.replaceState(null,\"\",launch);", "try{history.replaceState(null,\"\",launch);}catch(e){}");
h = h.replace(/(<title>[^<]*<\/title>)/, `$1\n<meta name="claude:search" content="A playable 3D cartoon browser game in first person: a cardboard bandit steals from shops in a cartoon city and carries the loot home to a box fort. Solo play with keyboard and mouse. Bold black outlines, sunlight, shadows and a moving sky.">\n${SHIM}`);
writeFileSync(p, h); console.log("done:", out);
