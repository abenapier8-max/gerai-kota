// Gerai Kota — pasar malam tycoon (Canvas 2D)
import { ITEMS, UPGRADES, cfg, upgCost } from './data.js';
import { StallGame, money } from './sim.js';
import { draw } from './draw.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');

const sim = new StallGame();
const view = { camX: 800, camY: 700, zoom: 1 };
let W = 0, H = 0, dpr = 1;
let state = 'menu';
let keys = {};
let touchMv = { up: false, down: false, left: false, right: false };
let last = performance.now();
let frames = 0;
let time = 0;
let servedFlash = 0;
let panelOpen = false;
let hudTimer = 0;

// ---------- simpanan ----------
const SAVE_KEY = 'gerai-kota-v1';
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: sim.day, money: sim.money, xp: sim.xp, level: sim.level, rep: sim.rep,
      up: sim.up, ordersDone: sim.ordersDone,
    }));
  } catch (e) { /* ignore */ }
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!s || typeof s.money !== 'number') return false;
    sim.day = s.day || 1; sim.money = s.money; sim.xp = s.xp || 0; sim.level = s.level || 1;
    sim.rep = typeof s.rep === 'number' ? s.rep : 100;
    sim.up = Object.assign({ dapur: 0, ruang: 0, papan: 0, balang: 0 }, s.up || {});
    sim.ordersDone = s.ordersDone || 0;
    return true;
  } catch (e) { return false; }
}
setInterval(save, 8000);
addEventListener('beforeunload', save);

// ---------- audio ----------
const audio = {
  ctx: null,
  hum: null,
  humGain: null,
  start() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.3;
      this.master.connect(this.ctx.destination);
      // hum malam + gema pasar
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = 52;
      const o2 = this.ctx.createOscillator();
      o2.type = 'triangle'; o2.frequency.value = 104;
      const g = this.ctx.createGain(); g.gain.value = 0.03;
      const g2 = this.ctx.createGain(); g2.gain.value = 0.012;
      o.connect(g); o2.connect(g2);
      g.connect(this.master); g2.connect(this.master);
      o.start(); o2.start();
      this.hum = o; this.humGain = g;
    } catch (e) { /* ignore */ }
  },
  blip(f = 880, d = 0.12, type = 'sine', v = 0.12, slide = 0) {
    if (!this.ctx) return;
    const n = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f, n);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), n + d);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, n);
    g.gain.exponentialRampToValueAtTime(v, n + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, n + d);
    o.connect(g); g.connect(this.master);
    o.start(n); o.stop(n + d + 0.02);
  },
  // bunyi koin (duit masuk)
  coin() {
    if (!this.ctx) return;
    this.blip(988, 0.09, 'square', 0.1);
    setTimeout(() => this.blip(1319, 0.16, 'square', 0.09), 70);
  },
  // bunyi gerobak / sizzle masa masak
  sizzle(dur) {
    if (!this.ctx) return;
    const n = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = 90;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, n);
    g.gain.exponentialRampToValueAtTime(0.03, n + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, n + Math.min(dur, 2));
    o.connect(g); g.connect(this.master);
    o.start(n); o.stop(n + dur);
  },
  // bunyi pelanggan beredar (sedih)
  fail() {
    if (!this.ctx) return;
    this.blip(392, 0.25, 'triangle', 0.1, -160);
  },
};

// ---------- input ----------
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.code === 'KeyU') togglePanel();
  if (e.code === 'KeyP') pause();
  const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
  if (n >= 0) tryCook(n);
  if (e.code === 'Space' || e.code === 'KeyE') serve();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });

document.querySelectorAll('[data-mv]').forEach(el => {
  const k = el.dataset.mv;
  const on = (ev) => { ev.preventDefault(); touchMv[k] = true; el.classList.add('on'); };
  const off = (ev) => { ev.preventDefault(); touchMv[k] = false; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointercancel', off);
});

function moveInput() {
  return {
    x: ((keys.KeyD || keys.ArrowRight || touchMv.right) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft || touchMv.left) ? 1 : 0),
    y: ((keys.KeyS || keys.ArrowDown || touchMv.down) ? 1 : 0) - ((keys.KeyW || keys.ArrowUp || touchMv.up) ? 1 : 0),
  };
}

// ---------- UI ----------
function toast(msg, ms = 2200) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), ms);
}

function renderItems() {
  const host = $('items');
  host.innerHTML = '';
  ITEMS.forEach((it, i) => {
    const b = document.createElement('button');
    b.className = 'ibtn';
    b.dataset.item = it.id;
    const locked = !sim.unlocked(it);
    b.disabled = locked || !!sim.cooking;
    b.innerHTML = `<span class="k">${i + 1}</span>${it.emoji} ${it.name}<span class="pr">${locked ? 'Lv ' + it.lvl : money(sim.price(it))}</span>`;
    b.addEventListener('click', () => tryCook(i));
    host.appendChild(b);
  });
}

function renderQueue() {
  const q = sim.queue;
  $('qcount').textContent = q.length + '/' + sim.queueCap();
  const host = $('qlist');
  host.innerHTML = '';
  q.slice(0, 6).forEach((c) => {
    const d = document.createElement('div');
    d.className = 'qrow';
    const p = Math.max(0, c.patience / c.maxPatience);
    d.innerHTML = `<span class="it">${c.item.emoji}</span><span class="nm">${c.name}</span><div class="bar"><i style="width:${(p * 100).toFixed(0)}%"></i></div>`;
    host.appendChild(d);
  });
}

function togglePanel() {
  if (state !== 'play') return;
  panelOpen = !panelOpen;
  $('panel').classList.toggle('hidden', !panelOpen);
  if (panelOpen) renderUpgrades();
}

function renderUpgrades() {
  const host = $('uplist');
  host.innerHTML = '';
  for (const u of UPGRADES) {
    const lvl = sim.up[u.id];
    const cost = upgCost(u, lvl);
    const maxed = lvl >= u.max;
    const row = document.createElement('div');
    row.className = 'uprow';
    row.innerHTML = `<div class="un"><b>${u.name} <span style="color:var(--grn)">Lv ${lvl}/${u.max}</span></b><span>${u.desc}</span></div>`;
    const b = document.createElement('button');
    b.textContent = maxed ? 'MAX' : money(cost);
    b.disabled = maxed || sim.money < cost;
    b.addEventListener('click', () => {
      if (sim.buyUpgrade(u.id)) { audio.blip(700, 0.15, 'triangle', 0.14); renderUpgrades(); renderItems(); }
    });
    row.appendChild(b);
    host.appendChild(row);
  }
}

function tryCook(i) {
  const it = ITEMS[i];
  if (!it) return;
  const r = sim.startCook(it);
  if (r.ok) { audio.blip(520, 0.1, 'triangle', 0.1); audio.sizzle(r.total); }
  else if (r.why === 'locked') toast('Item ini perlu Lv ' + it.lvl);
  else if (r.why === 'busy') toast('Dapur sedang digunakan');
}

function serve() {
  if (state !== 'play' || !sim.running) return;
  const r = sim.serveFront();
  if (r.ok) {
    toast(`${r.name} bayar ${money(r.pay)}`);
    servedFlash = 0.5;
    audio.coin();
    if (r.combo >= 3 && r.combo % 3 === 0) audio.blip(1568, 0.3, 'square', 0.1);
  } else if (r.why === 'nocook') {
    toast(`Perlu ${r.item.name} — belum masak`);
    audio.blip(220, 0.15, 'square', 0.1);
  }
}

function pause() {
  if (state !== 'play') return;
  state = state === 'play' ? 'paused' : 'play';
  toast(state === 'paused' ? 'Rehat — tekan P untuk sambung' : 'Sambung');
}

function startGame() {
  sim.reset();
  const hadSave = load();
  sim.running = true;
  state = 'play';
  $('menu').classList.remove('show');
  $('end').classList.add('hidden');
  $('hud').classList.add('show');
  $('touch').classList.add('show');
  audio.start();
  renderItems();
  renderQueue();
  $('hint').textContent = 'WASD jalan · 1-4 masak · Space hidang · U upgrade';
  if (hadSave) toast('Simpanan dimuatkan — Hari ' + sim.day);
}

function nextNight() {
  sim.nextNight();
  state = 'play';
  $('end').classList.add('hidden');
  $('hud').classList.add('show');
  renderItems();
  renderQueue();
  toast(`${sim.event.name} — ${sim.event.desc}`, 3200);
}

// ---------- resize ----------
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  view.zoom = Math.max(0.55, Math.min(1.25, Math.min(W / 1000, H / 700)));
}
addEventListener('resize', resize);
resize();

// ---------- loop ----------
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  frames++;

  if (state === 'play') {
    // gerak pemain
    const mv = moveInput();
    const sp = 260;
    const len = Math.hypot(mv.x, mv.y) || 1;
    const moving = Math.abs(mv.x) + Math.abs(mv.y) > 0;
    sim.player.moving = moving;
    let nx = sim.player.x + (mv.x / len) * sp * dt;
    let ny = sim.player.y + (mv.y / len) * sp * dt;
    // had kawasan gerai
    nx = Math.max(600, Math.min(1140, nx));
    ny = Math.max(640, Math.min(880, ny));
    sim.player.x = nx; sim.player.y = ny;

    sim.update(dt);
    // HUD (kemas kini 10 Hz sahaja — elak DOM churn)
    hudTimer -= dt;
    if (hudTimer <= 0) { hudTimer = 0.1; renderQueue(); renderItems(); }

    // HUD
    $('daytxt').textContent = 'Hari ' + sim.day;
    const hh = 18 + sim.time / cfg.nightDuration * 6;
    $('clocktxt').textContent = `${Math.floor(hh)}:${String(Math.floor((hh % 1) * 60)).padStart(2, '0')}`;
    $('moneytxt').textContent = money(sim.money);
    $('lvltxt').textContent = 'Lv ' + sim.level;
    $('xptxt').textContent = sim.xp + '/100';
    $('xpbar').style.width = sim.xp + '%';
    $('reptxt').textContent = sim.rep.toFixed(0);
    $('repbar').style.width = sim.rep + '%';

    // cook bar
    if (sim.cooking) {
      $('cookwrap').classList.add('show');
      const p = sim.cooking.t / sim.cooking.total;
      $('cookfill').style.width = (p * 100).toFixed(1) + '%';
      $('cooktxt').textContent = `Memasak ${sim.cooking.item.name} — ${(sim.cooking.total - sim.cooking.t).toFixed(1)}s`;
    } else {
      $('cookwrap').classList.remove('show');
    }

    if (sim.over) {
      state = 'end';
      $('hud').classList.remove('show');
      $('end').classList.remove('hidden');
      $('endsummary').innerHTML = `Malam ${sim.day} tamat<br>Pendapatan: <b>${money(sim.earnedTonight)}</b><br>Pelanggan dilayan: <b>${sim.ordersDone}</b><br>Pelanggan beredar: <b>${sim.lostTonight}</b><br>Wang semasa: <b>${money(sim.money)}</b><br><span style="color:var(--dim);font-size:13px">Malam seterusnya: ${sim.event.name} — ${sim.event.desc}</span>`;
    }

    // bunyi pelanggan beredar
    if (sim._lostFlag !== sim.lostTonight) {
      if (sim._lostFlag !== undefined) audio.fail();
      sim._lostFlag = sim.lostTonight;
    }

    // HUD: kombo
    const cb = $('combotxt');
    if (cb) {
      if (sim.combo >= 2 && sim.time - sim.lastServe < 8) { cb.textContent = `Kombo ×${sim.combo}`; cb.classList.add('show'); }
      else cb.classList.remove('show');
    }
  }

  draw(ctx, sim, view, W, H, time);
  requestAnimationFrame(() => {});
}

// ---------- debug ----------
window.__game = {
  sim, view,
  get state() { return state; },
  get frames() { return frames; },
  startGame, nextNight, tryCook, serve, togglePanel,
  press(k) { keys[k] = true; }, release(k) { keys[k] = false; },
  setTime(v) { sim.time = v; },
  setMoney(v) { sim.money = v; },
  spawn() { sim.spawnCustomer(); },
  canvas,
};

requestAnimationFrame(frame);
