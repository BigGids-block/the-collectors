import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const base = "http://127.0.0.1:3010";
const outDir = path.resolve("/workspace/story-archive/shots/v11");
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
  await new Promise((r) => setTimeout(r, 400));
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
    const h1 = document.querySelector("h1");
    const h1r = h1?.getBoundingClientRect();
    return {
      overflow: doc.scrollWidth > doc.clientWidth + 1,
      clientW: doc.clientWidth,
      coverOff: cover ? Math.abs(cx(cover) - mid) : null,
      wellOff: well ? Math.abs(cx(well) - mid) : null,
      labels: [...document.querySelectorAll(".block-label")].map((e) => e.textContent.trim()),
      note: document.querySelector(".source-note")?.textContent.trim() || null,
      proof: document.querySelector(".proof-block")?.textContent.trim().slice(0, 160) || null,
      emptyProof: /No sourced result figure/i.test(document.body.innerText),
      h1: h1?.textContent.trim(),
      h1Overflow: h1r ? h1r.width > doc.clientWidth + 1 : false,
      year: document.querySelector(".story-year, .cover-year, .byline, time")?.textContent.trim() || null,
      mast: (document.querySelector(".masthead-line, .edition-count, .masthead")?.innerText || "").slice(0, 240),
    };
  });
  console.log(name, "status-info", JSON.stringify(info), "->", file);
  if (info.overflow) console.error("FAIL overflow", name);
  if (info.emptyProof) console.error("FAIL empty proof", name);
  if (info.h1Overflow) console.error("FAIL h1 overflow", name);
  if (info.coverOff != null && info.coverOff > 24) console.error("FAIL cover", name, info.coverOff);
}

const shots = [
  ["home-desktop", 1440, 900, "/"],
  ["home-390", 390, 844, "/"],
  ["story-kente-desktop", 1440, 900, "/story/kente-cloth-1700"],
  ["story-kente-390", 390, 844, "/story/kente-cloth-1700"],
  ["story-bikila-desktop", 1440, 900, "/story/abebe-bikila-1960"],
  ["story-bikila-390", 390, 844, "/story/abebe-bikila-1960"],
  ["sector-sports-desktop", 1440, 900, "/sector/sports"],
  ["sector-sports-390", 390, 844, "/sector/sports"],
  ["story-mandela-390", 390, 844, "/story/nelson-mandela-wax-print-cloths-1990"],
  ["story-inca-390", 390, 844, "/story/inca-kola-1935"],
  ["story-ramayan-desktop", 1440, 900, "/story/ramayan-1987"],
  ["story-dts-desktop", 1440, 900, "/story/formula-1-netflix-2019"],
  ["era-1700s-desktop", 1440, 900, "/era/1700s"],
];

for (const [name, width, height, url] of shots) {
  const { page, status } = await open(width, height, url);
  console.log(name, "http", status, url);
  await save(page, name);
  await page.close();
}

await browser.close();
