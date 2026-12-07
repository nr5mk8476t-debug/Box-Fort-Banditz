import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await b.newPage({ viewport: { width: 1100, height: 1180 } });
await p.goto("file://" + process.argv[2]);
await p.screenshot({ path: process.argv[3] });
await b.close();
