import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const base = "http://127.0.0.1:3010";
const outDir = path.resolve("/workspace/story-archive/shots/v12");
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
    const mid = Math.round(doc.clientWidth / 2);
    const cx = (el) => el ? Math.round(el.getBoundingClientRect().x + el.getBoundingClientRect().width/2) : null;
    return {
      overflow: doc.scrollWidth > doc.clientWidth + 1,
      coverOff: cover ? Math.abs(cx(cover) - mid) : null,
      emptyProof: /No sourced result figure/i.test(document.body.innerText),
      h1: document.querySelector("h1")?.textContent.trim(),
      mast: (document.querySelector(".masthead-line, .edition-count, .masthead")?.innerText || "").slice(0, 240),
      labels: [...document.querySelectorAll(".block-label")].map((e) => e.textContent.trim()),
    };
  });
  console.log(name, JSON.stringify(info), "->", file);
  if (info.overflow) console.error("FAIL overflow", name);
  if (info.emptyProof) console.error("FAIL empty proof", name);
  if (info.coverOff != null && info.coverOff > 24) console.error("FAIL cover", name, info.coverOff);
}

for (const [name, w, h, url] of [
  ["home-desktop", 1440, 900, "/"],
  ["home-390", 390, 844, "/"],
  ["story-chanel-desktop", 1440, 900, "/story/chanel-s-little-black-dress-1926"],
  ["story-chanel-390", 390, 844, "/story/chanel-s-little-black-dress-1926"],
  ["story-menelik-desktop", 1440, 900, "/story/menelik-ii-s-mobilisation-proclamation-1895"],
  ["story-menelik-390", 390, 844, "/story/menelik-ii-s-mobilisation-proclamation-1895"],
  ["story-ushahidi-desktop", 1440, 900, "/story/ushahidi-2008"],
]) {
  const { page, status } = await open(w, h, url);
  console.log(name, "http", status);
  await save(page, name);
  await page.close();
}
await browser.close();
