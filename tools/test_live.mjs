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
page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
page.on('requestfailed', r => errs.push('REQFAIL ' + r.url()));

await page.goto('https://abenapier8-max.github.io/gerai-kota/', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => window.__game, { timeout: 90000 });
await page.evaluate(() => window.__game.startGame());
await new Promise(r => setTimeout(r, 1500));

const r = await page.evaluate(() => {
  const g = window.__game;
  const s = g.sim;
  const dt = 1 / 30;
  let served = 0;
  for (let i = 0; i < 30 * 30; i++) {
    s.update(dt);
    if (!s.cooking && s.queue.length) {
      const res = s.serveFront();
      if (res.ok) served++;
    }
    if (!s.cooking && s.queue.length && !s.tray.get(s.queue[0].item.id)) {
      s.startCook(s.queue[0].item);
    }
    if (s.cooking && s.cooking.t >= s.cooking.total) { s.cooking.t = s.cooking.total - 0.001; s.update(0.01); }
  }
  return {
    day: s.day, money: +s.money.toFixed(2), orders: s.ordersDone, lost: s.lostTonight,
    served, frames: g.frames, state: g.state,
  };
});
await page.screenshot({ path: 'tools/shot_live.png' });
console.log(JSON.stringify({ ...r, errs }, null, 2));
await browser.close();
