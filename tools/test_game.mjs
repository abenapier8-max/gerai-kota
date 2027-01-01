// Uji: muat, tiada ralat, pelanggan datang, masak, hidang, duit naik
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(process.cwd());
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;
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

await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => window.__game, { timeout: 60000 });
await page.evaluate(() => window.__game.startGame());
await new Promise(r => setTimeout(r, 800));

// simulate 40s of game logic (fast, fixed step)
const r = await page.evaluate(() => {
  const g = window.__game;
  const s = g.sim;
  const dt = 1 / 30;
  let served = 0, missed = 0;
  for (let i = 0; i < 30 * 40; i++) {
    s.update(dt);
    if (s.queue.length && s.tray.size === 0 && !s.cooking) {
      const c = s.queue[0];
      const r = s.startCook(c.item);
      if (r.ok) { /* masak */ }
    }
    // when cooking done, try serve
    if (!s.cooking && s.queue.length) {
      const res = s.serveFront();
      if (res.ok) served++;
    }
    // finish cooking instantly when it's running
    if (s.cooking && s.cooking.t >= s.cooking.total) { s.cooking = null; }
  }
  return {
    day: s.day, money: +s.money.toFixed(2), orders: s.ordersDone, lost: s.lostTonight,
    rep: +s.rep.toFixed(0), level: s.level, xp: s.xp, queue: s.queue.length,
    served, missed, time: +s.time.toFixed(1), over: s.over,
    events: s.events.length,
  };
});
console.log(JSON.stringify(r, null, 2));

// pixel check: canvas not blank
const px = await page.evaluate(() => {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const d = ctx.getImageData(c.width / 2 - 32, c.height / 2 - 32, 64, 64).data;
  const set = new Set();
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) { set.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); sum += d[i] + d[i + 1] + d[i + 2]; }
  return { unique: set.size, avg: +(sum / (d.length / 4) / 3).toFixed(1) };
});
console.log('pixels', JSON.stringify(px));
await page.screenshot({ path: 'tools/shot1.png' });

// start a night and check end flow
const r2 = await page.evaluate(() => {
  const g = window.__game;
  const s = g.sim;
  g.startGame();
  g.setTime(179.99);
  s.update(0.02);
  return { over: s.over, state: g.state };
});
console.log('end flow', JSON.stringify(r2));
await new Promise(r => setTimeout(r, 700));
const r2b = await page.evaluate(() => ({ state: window.__game.state, endVisible: !document.getElementById('end').classList.contains('hidden') }));
console.log('end ui', JSON.stringify(r2b));

// upgrade
const r3 = await page.evaluate(() => {
  const g = window.__game;
  const s = g.sim;
  g.startGame();
  g.setMoney(1000);
  const before = s.up.dapur;
  const ok = s.buyUpgrade('dapur');
  return { before, after: s.up.dapur, ok, money: +s.money.toFixed(2) };
});
console.log('upgrade', JSON.stringify(r3));

console.log('ERRORS:', errs.length ? errs.join('\n') : 'NONE');
await browser.close();
server.close();
process.exit(errs.length ? 1 : 0);
