import puppeteer from "puppeteer-core";
import fs from "node:fs";

const base = process.env.BASE ?? "http://localhost:4310";
const out = new URL("../shots/v2/", import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none"],
  headless: true,
});

async function pageAt(theme = "dark", height = 1600) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: theme }]);
  await page.evaluateOnNewDocument((t) => { localStorage.setItem("retold-theme", t); }, theme);
  return page;
}

async function ready(page, url) {
  await page.goto(base + url, { waitUntil: "networkidle0", timeout: 60000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await new Promise((r) => setTimeout(r, 200));
}

async function shot(name, url, { theme = "dark", full = true, height = 1600, prep } = {}) {
  const page = await pageAt(theme, height);
  await ready(page, url);
  if (prep) await prep(page);
  await page.screenshot({ path: out + name + ".png", fullPage: full });
  await page.close();
  console.log("wrote", name);
}

await shot("home", "/", { theme: "dark", full: false, height: 1800 });
await shot("home-light", "/", { theme: "light", full: false, height: 1800 });

{
  const page = await pageAt("dark", 1600);
  await ready(page, "/");
  await page.evaluate(() => {
    const hide = (sel) => { const el = document.querySelector(sel); if (el) el.style.visibility = "hidden"; };
    hide("header.site"); hide(".tabbar"); hide(".progress");
    const el = document.querySelector("[data-shot='row-crypto']");
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top - 8));
  });
  await new Promise((r) => setTimeout(r, 200));
  const row = await page.$("[data-shot='row-crypto']");
  if (row) await row.screenshot({ path: out + "row-crypto.png" });
  else await page.screenshot({ path: out + "row-crypto.png", fullPage: false });
  await page.close();
  console.log("wrote row-crypto");
}

await shot("browse", "/browse?mechanism=underdog", { theme: "dark", full: false, height: 1500 });

{
  const page = await pageAt("dark", 844);
  await ready(page, "/browse");
  await page.click("[data-shot='filters']");
  await page.waitForSelector("dialog[open]", { timeout: 4000 });
  await new Promise((r) => setTimeout(r, 250));
  await page.screenshot({ path: out + "browse-filters.png", fullPage: false });
  await page.close();
  console.log("wrote browse-filters");
}

await shot("detail", "/story/paystack-from-lagos", { theme: "dark", full: true });
await shot("detail-light", "/story/dove-real-beauty-sketches", { theme: "light", full: false, height: 1800 });
await shot("detail-top", "/story/paystack-from-lagos", { theme: "dark", full: false, height: 1600 });
await shot("steal", "/steal", { theme: "dark", full: false, height: 1500 });

{
  const page = await pageAt("dark", 1500);
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem("retold-theme", "dark");
    localStorage.setItem("retold-saved", JSON.stringify(["paystack-from-lagos", "ice-bucket-challenge", "mpesa-airtime-as-money"]));
  });
  await ready(page, "/saved");
  await page.screenshot({ path: out + "saved.png", fullPage: false });
  await page.close();
  console.log("wrote saved");
}

await browser.close();
console.log("done", out);
