import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const base = "http://127.0.0.1:3010";
const outDir = path.resolve("/workspace/story-archive/shots/v10");
fs.mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none", "--disable-dev-shm-usage"],
  headless: true,
});

async function open(width, height, url) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 2, isMobile: width<=430, hasTouch: width<=430 });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  const resp = await page.goto(new URL(url, base).toString(), { waitUntil: "networkidle0", timeout: 90000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await new Promise((r) => setTimeout(r, 300));
  return { page, status: resp ? resp.status() : 0 };
}

async function save(page, name) {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  const info = await page.evaluate(() => {
    const doc = document.documentElement;
    const cover = document.querySelector(".story-cover");
    const well = document.querySelector(".story-cover .cover-well");
    const mid = Math.round(doc.clientWidth / 2);
    const cx = (el) => el ? Math.round(el.getBoundingClientRect().x + el.getBoundingClientRect().width/2) : null;
    const labels = [...document.querySelectorAll(".block-label")].map((e) => e.textContent.trim());
    const note = document.querySelector(".source-note")?.textContent.trim() || null;
    const proof = document.querySelector(".proof-block")?.textContent.trim().slice(0, 160) || null;
    const count = document.querySelector(".masthead-line, .edition-count, .masthead")?.innerText || document.body.innerText.slice(0, 400);
    return {
      overflow: doc.scrollWidth > doc.clientWidth + 1,
      clientW: doc.clientWidth,
      coverOff: cover ? Math.abs(cx(cover) - mid) : null,
      wellOff: well ? Math.abs(cx(well) - mid) : null,
      labels, note, proof,
      emptyProof: /No sourced result figure/i.test(document.body.innerText),
      h1: document.querySelector("h1")?.textContent.trim(),
    };
  });
  console.log(name, JSON.stringify(info), "->", file);
  if (info.overflow) console.error("FAIL overflow", name);
  if (info.emptyProof) console.error("FAIL empty proof", name);
  if (info.coverOff != null && info.coverOff > 24) console.error("FAIL cover", name, info.coverOff);
}

const { page: home } = await open(1440, 900, "/");
await save(home, "home-desktop");
await home.close();
const { page: homeP } = await open(390, 844, "/");
await save(homeP, "home-390");
await homeP.close();

for (const [name, width, height, url, sel] of [
  ["story-ford-desktop", 1440, 900, "/story/ford-motor-company-1914", ".proof-block, .belief-block"],
  ["story-ford-390-story", 390, 844, "/story/ford-motor-company-1914", ".belief-block"],
  ["story-ford-desktop-result", 1440, 900, "/story/ford-motor-company-1914", ".proof-block"],
  ["story-nollywood-390-note", 390, 844, "/story/kenneth-nnebue-nollywood-1992", ".source-note, .sources"],
  ["story-sign-desktop", 1440, 900, "/story/sign-2021", ".belief-block"],
  ["story-just-do-it-desktop-result", 1440, 900, "/story/just-do-it", ".proof-block"],
]) {
  const { page, status } = await open(width, height, url);
  console.log(name, "status", status);
  if (sel) {
    await page.evaluate((s) => {
      const el = document.querySelector(s.split(",")[0].trim()) || document.querySelector(s);
      if (el) el.scrollIntoView({ block: "center" });
    }, sel);
    await new Promise((r) => setTimeout(r, 200));
  }
  await save(page, name);
  await page.close();
}

await browser.close();
