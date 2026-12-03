import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const base = process.env.LIVE_URL ?? "http://127.0.0.1:3017";
const outDir = path.resolve("shots/v7");
fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none", "--disable-dev-shm-usage"],
  headless: true,
});

async function shot(name, { width, height, url, after }) {
  const page = await browser.newPage();
  await page.setViewport({
    width, height, deviceScaleFactor: 2,
    isMobile: width <= 430, hasTouch: width <= 430,
  });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem("collectors-theme", "dark");
    localStorage.setItem("retold-theme", "dark");
  });
  const resp = await page.goto(new URL(url, base).toString(), { waitUntil: "networkidle0", timeout: 60000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  if (after) await after(page);
  await new Promise((r) => setTimeout(r, 500));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  const title = await page.$eval("h1", (el) => el.textContent.trim()).catch(() => "");
  const font = await page.$eval("h1", (el) => getComputedStyle(el).fontFamily).catch(() => "");
  const weight = await page.$eval("h1", (el) => getComputedStyle(el).fontWeight).catch(() => "");
  console.log(name, resp && resp.status(), "overflow=", overflow, "h1=", JSON.stringify(title), "font=", font, "w=", weight, "->", file);
  await page.close();
  return overflow;
}

const type = async (page, q) => {
  await page.waitForSelector("#lib-q");
  await page.click("#lib-q");
  // clear any existing
  await page.evaluate(() => {
    const el = document.querySelector("#lib-q");
    if (el) { el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); }
  });
  await page.type("#lib-q", q, { delay: 40 });
  await new Promise((r) => setTimeout(r, 400));
};

let bad = false;
bad |= await shot("home-390", { width: 390, height: 844, url: "/" });
bad |= await shot("home-desktop", { width: 1280, height: 900, url: "/" });
bad |= await shot("search-paystack-390", { width: 390, height: 844, url: "/", after: (p) => type(p, "paystack") });
bad |= await shot("search-scarcity-desktop", { width: 1280, height: 900, url: "/", after: (p) => type(p, "scarcity") });
bad |= await shot("browse-390", { width: 390, height: 844, url: "/browse" });
bad |= await shot("browse-desktop", { width: 1280, height: 900, url: "/browse" });
bad |= await shot("story-390", { width: 390, height: 844, url: "/story/paystack-from-lagos" }).catch(async (e) => {
  // fallback: pick first story link
  console.log("paystack slug miss, discovering", e.message);
  return shot("story-390", { width: 390, height: 844, url: "/", after: async (page) => {
    const href = await page.$eval(".cards-dense a, .scard-link", (a) => a.getAttribute("href"));
    await page.goto(new URL(href, base).toString(), { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts && document.fonts.ready);
  }});
});

await browser.close();
if (bad) {
  console.log("WARNING: horizontal overflow detected on at least one shot");
  process.exitCode = 0; // still keep shots
}
