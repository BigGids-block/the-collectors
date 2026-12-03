import puppeteer from "puppeteer-core";
import fs from "node:fs";
const url = process.env.LIVE_URL ?? "https://retold-chi.vercel.app/";
const out = new URL("../shots/live-home.png", import.meta.url).pathname;
fs.mkdirSync(new URL("../shots/", import.meta.url).pathname, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none"],
  headless: true,
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 1800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
await page.evaluateOnNewDocument(() => { localStorage.setItem("retold-theme", "dark"); });
const resp = await page.goto(url, { waitUntil: "networkidle0", timeout: 60000 });
console.log("status", resp && resp.status(), page.url());
await page.evaluate(() => document.fonts && document.fonts.ready);
await new Promise((r) => setTimeout(r, 800));
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
await page.screenshot({ path: out });
console.log("wrote", out, "overflow=", overflow);
await browser.close();
