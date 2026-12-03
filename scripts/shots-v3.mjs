import puppeteer from "puppeteer-core";
import fs from "node:fs";
const base = process.env.BASE ?? "http://localhost:4312";
const out = new URL("../shots/v3/", import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none"],
  headless: true,
});
async function shot(name, url, { theme = "dark", full = false, height = 1700, prep } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: theme }]);
  await page.evaluateOnNewDocument((t) => { localStorage.setItem("retold-theme", t); }, theme);
  await page.goto(base + url, { waitUntil: "networkidle0", timeout: 60000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await new Promise((r) => setTimeout(r, 400));
  if (prep) await prep(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  await page.screenshot({ path: out + name + ".png", fullPage: full });
  await page.close();
  console.log("wrote", name, "overflow=", overflow);
}
await shot("home", "/", { height: 1800 });
await shot("detail", "/story/paystack-from-lagos", { height: 1700 });
await shot("steal", "/steal", { height: 1600 });
await browser.close();
