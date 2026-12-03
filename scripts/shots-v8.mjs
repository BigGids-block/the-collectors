import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const base = process.env.LIVE_URL ?? "https://the-collectors-big-gids-projects.vercel.app";
const outDir = path.resolve("shots/v8");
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
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  const resp = await page.goto(new URL(url, base).toString(), { waitUntil: "networkidle0", timeout: 90000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  if (after) await after(page);
  await new Promise((r) => setTimeout(r, 500));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  const title = await page.$eval("h1", (el) => el.textContent.trim()).catch(() => "");
  const font = await page.$eval("h1", (el) => getComputedStyle(el).fontFamily).catch(() => "");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  console.log(name, resp && resp.status(), "overflow=", overflow, "h1=", JSON.stringify(title), "font=", font, "bg=", bg, "->", file);
  await page.close();
  return overflow;
}

const type = async (page, q) => {
  await page.waitForSelector("#lib-q");
  await page.click("#lib-q");
  await page.evaluate(() => {
    const el = document.querySelector("#lib-q");
    if (el) { el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); }
  });
  await page.type("#lib-q", q, { delay: 40 });
  await new Promise((r) => setTimeout(r, 400));
};

const scrollTo = (sel) => async (page) => {
  await page.waitForSelector(sel, { timeout: 20000 });
  // Long pages need repeated nudges; a single scrollIntoView can stall mid-page.
  for (let i = 0; i < 20; i++) {
    const done = await page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return true;
      const tab = s === "footer" || s === ".footer-base" ? 8 : 0;
      const vh = document.documentElement.clientHeight;
      const r = el.getBoundingClientRect();
      const target = s === "footer" || s === ".footer-base"
        ? vh - 8 - (document.querySelector(".tabbar")?.getBoundingClientRect().height || 0)
        : 8;
      const ref = s === "footer" || s === ".footer-base" ? r.bottom : r.top;
      const delta = (s === "footer" || s === ".footer-base") ? (ref - target) : (r.top - target);
      if (Math.abs(delta) > 2) {
        document.documentElement.scrollTop += delta;
        window.scrollBy(0, delta);
      }
      const r2 = el.getBoundingClientRect();
      if (s === "footer" || s === ".footer-base") return r2.top < vh && r2.bottom <= vh + 20;
      return Math.abs(r2.top) < 80;
    }, sel);
    if (done) break;
    await new Promise((r) => setTimeout(r, 120));
  }
  await new Promise((r) => setTimeout(r, 200));
};

let bad = false;
bad |= await shot("home-390", { width: 390, height: 844, url: "/" });
bad |= await shot("home-desktop", { width: 1280, height: 900, url: "/" });
bad |= await shot("search-paystack-390", { width: 390, height: 844, url: "/", after: (p) => type(p, "paystack") });
bad |= await shot("search-scarcity-desktop", { width: 1280, height: 900, url: "/", after: (p) => type(p, "scarcity") });
bad |= await shot("eras-390", { width: 390, height: 844, url: "/", after: scrollTo("#eras") });
bad |= await shot("eras-desktop", { width: 1280, height: 900, url: "/", after: scrollTo("#eras") });
bad |= await shot("sectors-390", { width: 390, height: 844, url: "/", after: scrollTo("#sectors") });
bad |= await shot("sectors-desktop", { width: 1280, height: 900, url: "/", after: scrollTo("#sectors") });
bad |= await shot("sector-tech-390", { width: 390, height: 844, url: "/sector/tech" });
bad |= await shot("sector-tech-desktop", { width: 1280, height: 900, url: "/sector/tech" });
bad |= await shot("story-390", { width: 390, height: 844, url: "/story/paystack-from-lagos" });
bad |= await shot("story-desktop", { width: 1280, height: 900, url: "/story/paystack-from-lagos" });
bad |= await shot("footer-390", { width: 390, height: 844, url: "/", after: scrollTo(".footer-base") });
bad |= await shot("footer-desktop", { width: 1280, height: 900, url: "/", after: scrollTo("footer") });

await browser.close();
if (bad) {
  console.log("WARNING: horizontal overflow detected on at least one shot");
  process.exitCode = 0;
}
