import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
  defaultViewport: { width: 1280, height: 720 },
});
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
await page.goto('https://abenapier8-max.github.io/gerai-kota/', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => window.__game, { timeout: 90000 });
await page.evaluate(() => window.__game.startGame());
// isi barisan dan masak
await page.evaluate(() => {
  const g = window.__game;
  for (let i = 0; i < 5; i++) g.spawn();
  g.sim.tray.set('apam', { n: 3, t: g.sim.time });
  g.sim.tray.set('air', { n: 2, t: g.sim.time });
  g.tryCook(0);
});
await new Promise(r => setTimeout(r, 1800));
await page.screenshot({ path: 'tools/shot_play.png' });
const st = await page.evaluate(() => {
  const s = window.__game.sim;
  return { queue: s.queue.length, tray: [...s.tray.entries()].map(([k, v]) => [k, v.n]), cooking: !!s.cooking, money: +s.money.toFixed(2) };
});
console.log(JSON.stringify({ ...st, errs }, null, 2));
await browser.close();
