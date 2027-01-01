import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage();
await page.emulate({
  viewport: { width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
});
const errs = [];
page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
await page.goto('https://abenapier8-max.github.io/gerai-kota/', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => window.__game, { timeout: 90000 });
await page.evaluate(() => window.__game.startGame());
await new Promise(r => setTimeout(r, 1200));

// tap item button (masak) dan semak
const before = await page.evaluate(() => ({ money: window.__game.sim.money, cooking: !!window.__game.sim.cooking }));
const box = await page.evaluate(() => {
  const b = document.querySelector('#items .ibtn').getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height };
});
await page.touchscreen.tap(box.x, box.y);
await new Promise(r => setTimeout(r, 600));
const after = await page.evaluate(() => ({
  cooking: !!window.__game.sim.cooking,
  touchVisible: getComputedStyle(document.getElementById('touch')).display,
  overflowX: document.documentElement.scrollWidth > window.innerWidth,
  queue: window.__game.sim.queue.length,
}));
await page.screenshot({ path: 'tools/shot_mobile.png' });
console.log(JSON.stringify({ before, box, after, errs }, null, 2));
await browser.close();
