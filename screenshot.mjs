/**
 * screenshot.mjs — Full-page screenshot using Puppeteer
 * Usage: node screenshot.mjs <url> [label]
 * Saves to: ./temporary screenshots/screenshot-N[-label].png
 */
import puppeteer from 'puppeteer';
import { readdir, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = join(__dirname, 'temporary screenshots');

const url = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] || '';

async function getNextFilename() {
  await mkdir(SCREENSHOTS_DIR, { recursive: true });
  const files = await readdir(SCREENSHOTS_DIR);
  const nums = files
    .map(f => { const m = f.match(/^screenshot-(\d+)/); return m ? parseInt(m[1]) : 0; })
    .filter(n => n > 0);
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return label ? `screenshot-${next}-${label}.png` : `screenshot-${next}.png`;
}

async function main() {
  const filename = await getNextFilename();
  const outPath = join(SCREENSHOTS_DIR, filename);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });
  await new Promise(r => setTimeout(r, 1000));

  // Scroll through page to trigger IntersectionObserver fade-in animations
  const pageHeight = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= pageHeight; y += 600) {
    await page.evaluate(yPos => window.scrollTo(0, yPos), y);
    await new Promise(r => setTimeout(r, 120));
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await new Promise(r => setTimeout(r, 600));

  await page.screenshot({ path: outPath, fullPage: true });
  await browser.close();

  console.log(`Saved: ${filename}`);
  console.log(`Path:  ${outPath}`);
}

main().catch(e => { console.error(e.message); process.exit(1); });
