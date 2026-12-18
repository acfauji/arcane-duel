const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots');
if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

const SHOTS = [
  { name: '1-title.jpg', url: 'http://localhost:8080/game/index.html?shot=start&v=4' },
  { name: '2-play.jpg', url: 'http://localhost:8080/game/index.html?shot=play&v=4' },
  { name: '3-win.jpg', url: 'http://localhost:8080/game/index.html?shot=win&v=4' },
  { name: '4-loss.jpg', url: 'http://localhost:8080/game/index.html?shot=loss&v=4' },
];

async function takeScreenshot(shot) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  page.on('console', msg => console.log(`[${shot.name}] CONSOLE [${msg.type()}]:`, msg.text()));
  page.on('pageerror', err => console.log(`[${shot.name}] PAGE ERROR:`, err.message));

  await page.goto(shot.url, { waitUntil: 'networkidle' });

  // Wait for the shot to be ready
  try {
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });
  } catch (e) {
    console.log(`[${shot.name}] waitForFunction failed:`, e.message);
    const state = await page.evaluate(() => ({
      screen: window.__game?.getState?.()?.screen,
      hasGame: !!window.__game,
      hasRenderer: !!window.__renderer,
      shotReady: window.__shotReady,
    }));
    console.log(`[${shot.name}] Game state:`, state);
  }

  await page.waitForTimeout(100);

  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, shot.name),
    type: 'jpeg',
    quality: 85,
  });

  await browser.close();
  console.log(`Saved ${shot.name}`);
}

async function main() {
  for (const shot of SHOTS) {
    try {
      await takeScreenshot(shot);
    } catch (e) {
      console.error(`Failed to capture ${shot.name}:`, e.message);
    }
  }
  console.log('All screenshots captured!');
}

main().catch(console.error);