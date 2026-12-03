import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const base = process.env.BASE ?? "http://localhost:4314";
const out = new URL("../shots/v4/", import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(out + "frames", { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--font-render-hinting=none"],
  headless: true,
});

async function open(theme = "dark") {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: theme }]);
  await page.evaluateOnNewDocument((t) => { localStorage.setItem("collectors-theme", t); }, theme);
  return page;
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}

const page = await open();
// reload-sensitive hero: navigate and immediately capture
await page.goto(base + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.evaluate(() => document.fonts && document.fonts.ready);
await new Promise((r) => setTimeout(r, 200));
await page.screenshot({ path: out + "hero.png" });
console.log("hero overflow", await overflow(page));

await new Promise((r) => setTimeout(r, 800));
await page.setViewport({ width: 390, height: 1800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.screenshot({ path: out + "home.png" });
console.log("home overflow", await overflow(page));

// second home frame later so the marquees have moved
await new Promise((r) => setTimeout(r, 2800));
await page.screenshot({ path: out + "home-later.png" });

const detail = await open();
await detail.setViewport({ width: 390, height: 1700, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await detail.goto(base + "/story/paystack-from-lagos", { waitUntil: "networkidle0", timeout: 60000 });
await detail.evaluate(() => document.fonts && document.fonts.ready);
await new Promise((r) => setTimeout(r, 700));
await detail.screenshot({ path: out + "detail.png" });
console.log("detail overflow", await overflow(detail));
await detail.close();

const steal = await open();
await steal.setViewport({ width: 390, height: 1600, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await steal.goto(base + "/steal", { waitUntil: "networkidle0", timeout: 60000 });
await steal.evaluate(() => document.fonts && document.fonts.ready);
await new Promise((r) => setTimeout(r, 700));
await steal.screenshot({ path: out + "steal.png" });
console.log("steal overflow", await overflow(steal));
await steal.close();

// 8s screencast of home
const rec = await open();
await rec.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const client = await rec.createCDPSession();
const frames = [];
client.on("Page.screencastFrame", async ({ data, sessionId, metadata }) => {
  frames.push({ data, ts: metadata?.timestamp ?? 0 });
  try { await client.send("Page.screencastFrameAck", { sessionId }); } catch {}
});
await rec.goto(base + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
await rec.evaluate(() => document.fonts && document.fonts.ready);
await client.send("Page.startScreencast", { format: "jpeg", quality: 72, everyNthFrame: 1, maxWidth: 780, maxHeight: 1688 });
// let hero play, marquees move, then scroll a little to the feature/cards
await new Promise((r) => setTimeout(r, 3500));
await rec.evaluate(() => window.scrollTo({ top: 420, behavior: "smooth" }));
await new Promise((r) => setTimeout(r, 2500));
await rec.evaluate(() => window.scrollTo({ top: 900, behavior: "smooth" }));
await new Promise((r) => setTimeout(r, 2200));
await client.send("Page.stopScreencast");
await new Promise((r) => setTimeout(r, 300));

const frameDir = path.join(out, "frames");
for (const f of fs.readdirSync(frameDir)) fs.unlinkSync(path.join(frameDir, f));
frames.forEach((f, i) => {
  fs.writeFileSync(path.join(frameDir, `f${String(i).padStart(4, "0")}.jpg`), Buffer.from(f.data, "base64"));
});
console.log("captured frames", frames.length);

const ff = spawnSync("ffmpeg", [
  "-y", "-framerate", "12", "-i", path.join(frameDir, "f%04d.jpg"),
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
  "-t", "8", out + "motion.mp4",
], { encoding: "utf8" });
console.log("ffmpeg mp4", ff.status, (ff.stderr || "").split("\n").slice(-6).join(" | "));
const gif = spawnSync("ffmpeg", [
  "-y", "-i", out + "motion.mp4",
  "-vf", "fps=10,scale=390:-1:flags=lanczos",
  "-t", "8", out + "motion.gif",
], { encoding: "utf8" });
console.log("ffmpeg gif", gif.status, (gif.stderr || "").split("\n").slice(-4).join(" | "));

await rec.close();
await page.close();
await browser.close();
console.log("done", fs.readdirSync(out));
