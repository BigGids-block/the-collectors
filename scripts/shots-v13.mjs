import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const base = "http://127.0.0.1:3010";
const outDir = path.resolve("/workspace/story-archive/shots/v13");
fs.mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none", "--disable-dev-shm-usage"],
  headless: true,
});

async function open(url) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  const resp = await page.goto(new URL(url, base).toString(), { waitUntil: "networkidle0", timeout: 90000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await new Promise((r) => setTimeout(r, 400));
  return { page, status: resp ? resp.status() : 0 };
}

async function save(page, name) {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  const info = await page.evaluate(() => {
    const doc = document.documentElement;
    const cover = document.querySelector(".story-cover");
    const mid = Math.round(doc.clientWidth / 2);
    const cx = (el) => el ? Math.round(el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2) : null;
    const labels = [...document.querySelectorAll(".block-label")].map((e) => e.textContent.trim());
    const empty = [...document.querySelectorAll(".belief-block, .prose, .why, .proof-block")].filter((el) => !el.textContent.trim());
    return {
      overflow: doc.scrollWidth > doc.clientWidth + 1,
      coverOff: cover ? Math.abs(cx(cover) - mid) : null,
      emptyProof: /No sourced result figure/i.test(document.body.innerText),
      emptyBlocks: empty.length,
      h1: document.querySelector("h1")?.textContent.trim(),
      toldIn: document.querySelector(".told-in")?.innerText.replace(/\s+/g, " ").trim() || null,
      feeling: document.querySelector(".feeling-line")?.innerText.replace(/\s+/g, " ").trim() || null,
      labels,
      mast: (document.querySelector(".masthead-line, .edition-count, .masthead")?.innerText || "").replace(/\s+/g, " ").slice(0, 240),
    };
  });
  console.log(name, JSON.stringify(info), "->", file);
  if (info.overflow) console.error("FAIL overflow", name);
  if (info.emptyProof) console.error("FAIL empty proof", name);
  if (info.emptyBlocks) console.error("FAIL empty section", name, info.emptyBlocks);
  if (info.coverOff != null && info.coverOff > 24) console.error("FAIL cover", name, info.coverOff);
}

const shots = [
  ["home-390", "/"],
  ["story-dream-crazy-390", "/story/nike-2018"],
  ["story-yes-we-can-390", "/story/barack-obama-campaign-2008"],
  ["story-ford-1914-390", "/story/ford-motor-company-1914"],
];

for (const [name, url] of shots) {
  const { page, status } = await open(url);
  console.log(name, "http", status, url);
  await save(page, name);
  await page.close();
}
await browser.close();
