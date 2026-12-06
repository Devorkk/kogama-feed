// Playwright smoke test for the static search site
import { chromium } from "playwright";
const base = process.argv[2] || "http://localhost:8089/";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
const errors = []; page.on("pageerror", e => errors.push("pageerror: " + e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
let reqs = 0, bytes = 0;
page.on("response", async r => { if (r.url().includes("/data/db.sqlite3")) { reqs++; const h = r.headers()["content-length"]; bytes += Number(h || 0); } });

const step = async (name, fn) => { const t0 = Date.now(); const r0 = reqs, b0 = bytes; await fn(); console.log(`${name}: ${Date.now() - t0} ms, ${reqs - r0} range reqs, ${((bytes - b0) / 1024).toFixed(0)} KB`); };

await step("load", async () => { await page.goto(base); await page.waitForFunction(() => !document.getElementById("hero-sub").textContent.includes("Cargando"), null, { timeout: 60000 }); });
console.log("  hero:", await page.textContent("#hero-sub"));
await step("search 'cube gun'", async () => { await page.fill("#q", "cube gun"); await page.click("#search button[type=submit]"); await page.waitForSelector(".post", { timeout: 60000 }); });
console.log("  bar:", (await page.textContent(".bar strong")).trim(), "| first:", (await page.textContent(".post .msg")).trim().slice(0, 60));
await step("search 'parko*' + type filter", async () => { await page.goto(base + "#/q?q=parko*&t=game_published"); await page.waitForSelector(".post", { timeout: 60000 }); });
console.log("  bar:", (await page.textContent(".bar strong")).trim());
await step("search with dates", async () => { await page.goto(base + "#/q?q=hola&from=2018-01-01&to=2018-12-31"); await page.waitForSelector(".post", { timeout: 60000 }); });
console.log("  bar:", (await page.textContent(".bar strong")).trim(), "| date:", await page.textContent(".post time"));
await step("page 2", async () => { await page.click(".pager button:last-child"); await page.waitForFunction(() => location.hash.includes("p=2")); await page.waitForSelector(".post", { timeout: 60000 }); });
await step("user page", async () => { await page.click(".post .u"); await page.waitForSelector(".user-card", { timeout: 60000 }); });
console.log("  user:", (await page.textContent(".user-card h2")).trim(), "|", (await page.textContent(".user-card .meta")).trim().slice(0, 80));
await step("username search", async () => { await page.goto(base + "#/q?q=xMysha"); await page.waitForSelector(".userlist a", { timeout: 60000 }); });
console.log("  users:", (await page.textContent(".userlist")).trim().slice(0, 100));
await step("browse (no query)", async () => { await page.goto(base + "#/q?o=asc"); await page.waitForSelector(".post", { timeout: 60000 }); });
console.log("  first:", (await page.textContent(".post time")).trim(), (await page.textContent(".post .msg")).trim().slice(0, 50));
await step("stats", async () => { await page.goto(base + "#/stats"); await page.waitForSelector(".bars div", { timeout: 60000 }); });
console.log("  stats:", (await page.textContent(".grid")).replace(/\s+/g, " ").trim().slice(0, 120));
await step("about", async () => { await page.goto(base + "#/about"); await page.waitForSelector(".prose"); });
await page.goto(base + "#/q?q=cube%20gun"); await page.waitForSelector(".post"); await page.screenshot({ path: "/home/claude/kogama/shot_search.png", fullPage: false });
await page.goto(base + "#/stats"); await page.waitForSelector(".bars div"); await page.screenshot({ path: "/home/claude/kogama/shot_stats.png", fullPage: false });
console.log("errors:", errors.length ? errors : "none");
console.log(`total: ${reqs} range requests, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
await browser.close();
