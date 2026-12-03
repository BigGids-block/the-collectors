import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const base = process.env.LIVE_URL ?? "https://the-collectors-big-gids-projects.vercel.app";
const outDir = path.resolve("shots/v9");
fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none", "--disable-dev-shm-usage"],
  headless: true,
});

async function metrics(page) {
  return page.evaluate(() => {
    const h1 = document.querySelector("h1");
    const cs = h1 ? getComputedStyle(h1) : null;
    const btn = document.querySelector("footer a.btn:not(.ghost)");
    const bcs = btn ? getComputedStyle(btn) : null;
    const doc = document.documentElement;
    const titleOverflow = h1 ? (h1.scrollWidth > h1.clientWidth + 1 || h1.getBoundingClientRect().right > doc.clientWidth + 1) : false;
    const chipRow = document.querySelector(".chip-row");
    const chipDocOverflow = chipRow
      ? chipRow.scrollWidth > chipRow.clientWidth && doc.scrollWidth <= doc.clientWidth + 1
      : null;
    return {
      overflow: doc.scrollWidth > doc.clientWidth + 1,
      scrollW: doc.scrollWidth,
      clientW: doc.clientWidth,
      h1: h1?.textContent.trim(),
      font: cs?.fontFamily,
      weight: cs?.fontWeight,
      size: cs?.fontSize,
      letter: cs?.letterSpacing,
      titleOverflow,
      h1Right: h1 ? Math.round(h1.getBoundingClientRect().right) : null,
      bg: getComputedStyle(document.body).backgroundColor,
      bodyFont: getComputedStyle(document.body).fontFamily,
      btnColor: bcs?.color,
      btnBg: bcs?.backgroundColor,
      btnText: btn?.textContent.trim(),
      chipContained: chipDocOverflow,
    };
  });
}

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
  await new Promise((r) => setTimeout(r, 400));
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  const m = await metrics(page);
  console.log(name, resp && resp.status(), JSON.stringify(m), "->", file);
  await page.close();
  return m.overflow;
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
  for (let i = 0; i < 20; i++) {
    const done = await page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return true;
      const tab = (s === "footer" || s === ".footer-base") ? (document.querySelector(".tabbar")?.getBoundingClientRect().height || 0) : 0;
      const vh = document.documentElement.clientHeight;
      const r = el.getBoundingClientRect();
      const target = (s === "footer" || s === ".footer-base") ? (vh - 8 - tab) : 8;
      const ref = (s === "footer" || s === ".footer-base") ? r.bottom : r.top;
      const delta = (s === "footer" || s === ".footer-base") ? (ref - target) : (r.top - target);
      if (Math.abs(delta) > 2) {
        document.documentElement.scrollTop += delta;
        window.scrollBy(0, delta);
      }
      const r2 = el.getBoundingClientRect();
      if (s === "footer" || s === ".footer-base") return r2.top < vh && r2.bottom <= vh + 24;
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
bad |= await shot("gallery-390", { width: 390, height: 844, url: "/", after: scrollTo(".cards-dense") });
bad |= await shot("gallery-desktop", { width: 1280, height: 900, url: "/", after: scrollTo(".cards-dense") });
bad |= await shot("search-paystack-390", { width: 390, height: 844, url: "/", after: (p) => type(p, "paystack") });
bad |= await shot("search-scarcity-desktop", { width: 1280, height: 900, url: "/", after: (p) => type(p, "scarcity") });
bad |= await shot("story-390", { width: 390, height: 844, url: "/story/paystack-from-lagos" });
bad |= await shot("story-desktop", { width: 1280, height: 900, url: "/story/paystack-from-lagos" });
bad |= await shot("footer-390", { width: 390, height: 844, url: "/", after: scrollTo(".footer-base") });
bad |= await shot("footer-desktop", { width: 1280, height: 900, url: "/", after: scrollTo(".footer-base") });

await browser.close();
if (bad) console.log("WARNING: horizontal overflow detected on at least one shot");
