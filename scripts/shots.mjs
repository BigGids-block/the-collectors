// Mobile screenshots (390px) using the system Chrome. Start the app first: npm run build && npx next start -p 4310
import puppeteer from "puppeteer-core";
import fs from "node:fs";
const base = process.env.BASE ?? "http://localhost:4310";
const out = new URL("../shots/", import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"], headless: true });
async function shot(name, url, { dark = false, full = true, height = 844, prep } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }]);
  await page.goto(base + url, { waitUntil: "networkidle0" });
  if (prep) await prep(page);
  await page.screenshot({ path: out + name + ".png", fullPage: full });
  await page.close();
}
await shot("home", "/", { full: false, height: 1500 });
await shot("home-dark", "/", { dark: true, full: false, height: 1500 });
await shot("browse", "/browse?mechanism=underdog", { full: false, height: 1500 });
await shot("detail", "/story/paystack-from-lagos");
await shot("detail-dark", "/story/dove-real-beauty-sketches", { dark: true, full: false, height: 1700 });
await shot("submit", "/submit", { full: false, height: 1500 });
await shot("steal", "/steal", { full: false, height: 1400 });
await browser.close();
console.log("shots written to", out);
