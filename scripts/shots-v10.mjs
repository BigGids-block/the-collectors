import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const base = process.env.LIVE_URL ?? "http://127.0.0.1:3010";
const outDir = path.resolve("shots/v10");
fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none", "--disable-dev-shm-usage"],
  headless: true,
});

async function layout(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const shell = document.querySelector(".story-shell");
    const cover = document.querySelector(".story-cover");
    const well = document.querySelector(".story-cover .cover-well");
    const logo = document.querySelector(".story-cover .cover-logo, .story-cover .cover-mono");
    const h1 = document.querySelector("h1.dek");
    const byline = document.querySelector(".byline");
    const proof = document.querySelector(".proof-block");
    const whySticky = document.querySelector(".why-sticky");
    const labels = [...document.querySelectorAll(".block-label")].map((el) => el.textContent.trim());
    const bodyText = document.body.innerText;
    const vw = doc.clientWidth;
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: Math.round(r.x), y: Math.round(r.y),
        w: Math.round(r.width), h: Math.round(r.height),
        cx: Math.round(r.x + r.width / 2),
      };
    };
    const wellR = rect(well);
    const coverR = rect(cover);
    const shellR = rect(shell);
    return {
      overflow: doc.scrollWidth > doc.clientWidth + 1,
      scrollW: doc.scrollWidth,
      clientW: vw,
      shellW: shellR?.w,
      shellCx: shellR?.cx,
      mid: Math.round(vw / 2),
      coverW: coverR?.w,
      coverCx: coverR?.cx,
      wellCx: wellR?.cx,
      wellOffCenter: wellR ? Math.abs(wellR.cx - Math.round(vw / 2)) : null,
      coverOffCenter: coverR ? Math.abs(coverR.cx - Math.round(vw / 2)) : null,
      hasLogo: Boolean(logo),
      h1: h1?.textContent.trim(),
      byline: byline?.textContent.trim(),
      labels,
      hasProof: Boolean(proof),
      proofText: proof?.textContent.trim().slice(0, 180) || null,
      emptyProofCopy: /No sourced result figure/i.test(bodyText),
      whyStickyDisplay: whySticky ? getComputedStyle(whySticky).display : "absent",
      hasEmptyMiddleGap: (() => {
        if (!shell || !cover) return null;
        const midEmpty = coverR && coverR.x < 40 && (vw - (coverR.x + coverR.w) > 200) && vw >= 700;
        return Boolean(midEmpty);
      })(),
    };
  });
}

async function shot(name, { width, height, url }) {
  const page = await browser.newPage();
  await page.setViewport({
    width, height, deviceScaleFactor: 2,
    isMobile: width <= 430, hasTouch: width <= 430,
  });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  const resp = await page.goto(new URL(url, base).toString(), { waitUntil: "networkidle0", timeout: 90000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await new Promise((r) => setTimeout(r, 350));
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  const m = await layout(page);
  const status = resp ? resp.status() : 0;
  console.log(name, status, JSON.stringify(m), "->", file);
  if (m.emptyProofCopy) console.error("FAIL empty proof copy on", name);
  if (m.overflow) console.error("FAIL overflow on", name);
  if (typeof m.coverOffCenter === "number" && m.coverOffCenter > 24) {
    console.error("FAIL cover not centered on", name, m.coverOffCenter);
  }
  if (typeof m.wellOffCenter === "number" && m.wellOffCenter > 24) {
    console.error("FAIL well not centered on", name, m.wellOffCenter);
  }
  await page.close();
  return { name, status, ...m, file };
}

const pages = [
  ["home-390", { width: 390, height: 844, url: "/" }],
  ["home-desktop", { width: 1440, height: 900, url: "/" }],
  ["story-think-different-390", { width: 390, height: 844, url: "/story/think-different-think-different" }],
  ["story-think-different-desktop", { width: 1440, height: 900, url: "/story/think-different-think-different" }],
  ["story-just-do-it-390", { width: 390, height: 844, url: "/story/just-do-it" }],
  ["story-just-do-it-desktop", { width: 1440, height: 900, url: "/story/just-do-it" }],
  ["story-bayc-desktop", { width: 1440, height: 900, url: "/story/bayc-bored-apes" }],
  ["story-bayc-390", { width: 390, height: 844, url: "/story/bayc-bored-apes" }],
  ["story-apple-1984-desktop", { width: 1440, height: 900, url: "/story/apple-1984" }],
  ["story-ford-390", { width: 390, height: 844, url: "/story/ford-motor-company-1914" }],
  ["story-ford-desktop", { width: 1440, height: 900, url: "/story/ford-motor-company-1914" }],
  ["story-cryptopunks-desktop", { width: 1440, height: 900, url: "/story/cryptopunks-origins" }],
  ["story-nollywood-390", { width: 390, height: 844, url: "/story/kenneth-nnebue-nollywood-1992" }],
  ["story-pudgy-desktop", { width: 1440, height: 900, url: "/story/pudgy-penguins-2022" }],
  ["sector-tech-390", { width: 390, height: 844, url: "/sector/tech" }],
  ["sector-tech-desktop", { width: 1440, height: 900, url: "/sector/tech" }],
  ["vision-pro", { width: 390, height: 844, url: "/story/apple-it-apple-vision-pro" }],
];

const results = [];
for (const [name, opts] of pages) results.push(await shot(name, opts));
await browser.close();

const publishedHome = results.find((r) => r.name === "home-desktop");
fs.writeFileSync(path.join(outDir, "metrics.json"), JSON.stringify(results, null, 2));
console.log("done", results.length, "shots");
