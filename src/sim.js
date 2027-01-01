// Simulasi pasar malam — logik tanpa DOM
import { ITEMS, UPGRADES, NAMES, NIGHT_EVENTS, cfg, priceOf, cookTime, upgCost } from './data.js';

export class StallGame {
  constructor() {
    this.reset();
  }

  reset() {
    this.day = 1;
    this.time = 0;               // detik malam
    this.running = false;
    this.over = false;
    this.money = cfg.startMoney;
    this.xp = 0; this.level = 1;
    this.rep = 100;
    this.up = { dapur: 0, ruang: 0, papan: 0, balang: 0 };
    this.player = { x: 800, y: 700, r: 16, vx: 0, vy: 0 };
    this.queue = [];
    this.tray = new Map();        // itemId -> {n, t}
    this.cooking = null;          // {item, t, total}
    this.ordersDone = 0;
    this.earnedTonight = 0;
    this.lostTonight = 0;
    this.spawnTimer = 3;
    this.events = [];             // {t, type, text}
    this.nightIncome = [];
    this.floaters = [];           // teks terapung {x,y,text,col,t,life}
    this.player.moving = false;
    this.player.target = null;
    this.combo = 0;
    this.lastServe = -99;
    this.event = NIGHT_EVENTS[0];
  }

  queueCap() { return cfg.queueCapBase + this.up.ruang * 2; }
  patience() { return cfg.patienceBase * (1 - 0.03 * (this.day - 1)); }
  price(item) { return Math.round(priceOf(item, this.up.balang) * this.event.price * 10) / 10; }

  unlocked(item) { return this.level >= item.lvl; }

  log(type, text) { this.events.push({ t: this.time, type, text }); }

  // ---- pelanggan ----
  spawnCustomer() {
    const pool = ITEMS.filter(i => this.unlocked(i));
    const item = pool[Math.floor(Math.random() * pool.length)];
    const q = this.queue.length;
    const x = cfg.slot0.x + ((q % 2) * 12 - 6);
    const y = cfg.slot0.y + q * cfg.slot0.dy;
    this.queue.push({
      name: NAMES[Math.floor(Math.random() * NAMES.length)],
      item, patience: this.patience(), maxPatience: this.patience(),
      y, x, bx: x, by: y, x0: x + (Math.random() < 0.5 ? -260 : 260), y0: y + 220,
      enter: 1.0, bob: Math.random() * 6,
    });
  }

  update(dt) {
    if (!this.running || this.over) return;
    this.time += dt;
    this.player.moving = false;

    // pelanggan berjalan masuk dari tepi
    for (const c of this.queue) {
      if (c.enter > 0) c.enter = Math.max(0, c.enter - dt);
    }

    // spawn
    this.spawnTimer -= dt;
    const spawnEvery = Math.max(1.4, 4.2 - 0.25 * (this.day - 1)) / ((1 + 0.18 * this.up.papan) * this.event.spawn);
    if (this.spawnTimer <= 0 && this.queue.length < this.queueCap()) {
      this.spawnCustomer();
      this.spawnTimer = spawnEvery;
    }

    // patience
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const c = this.queue[i];
      c.patience -= dt;
      if (c.patience <= 0) {
        this.queue.splice(i, 1);
        this.lostTonight++;
        this.rep = Math.max(0, this.rep - 6);
        this.floaters.push({ x: c.x, y: c.y - 30, text: `${c.name} beredar!`, col: '#ff6b6b', t: 0, life: 1.4 });
        this.log('leave', `${c.name} beredar — tak sempat dilayan`);
      }
    }

    // pelanggan: sasaran kedudukan ikut indeks, gerak lembut ke situ
    this.queue.forEach((c, i) => {
      c.x = cfg.slot0.x + ((i % 2) * 12 - 6);
      c.y = cfg.slot0.y + i * cfg.slot0.dy;
      const k = Math.min(1, dt * 6);
      c.bx += (c.x - c.bx) * k;
      c.by += (c.y - c.by) * k;
      c.bob += dt * 6;
    });
    // teks terapung
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt;
      if (f.t > f.life) this.floaters.splice(i, 1);
    }

    // cooking
    if (this.cooking) {
      this.cooking.t += dt;
      if (this.cooking.t >= this.cooking.total) {
        const id = this.cooking.item.id;
        const cur = this.tray.get(id) || { n: 0, t: 0 };
        if (cur.n < cfg.trayMax) { cur.n++; cur.t = this.time; this.tray.set(id, cur); }
        this.log('done', `${this.cooking.item.name} siap`);
        this.cooking = null;
      }
    }

    // tray spoil
    for (const [id, e] of this.tray) {
      if (this.time - e.t > cfg.spoil) { this.tray.delete(id); this.log('spoil', 'Hidangan basi'); }
    }

    // time up
    if (this.time >= cfg.nightDuration) {
      this.over = true;
      this.running = false;
      this.nightIncome.push(this.earnedTonight);
      this.log('end', `Malam tamat — ${money(this.earnedTonight)}`);
    }
  }

  startCook(item) {
    if (!this.running || this.over) return { ok: false, why: 'not-running' };
    if (!this.unlocked(item)) return { ok: false, why: 'locked' };
    if (this.cooking) return { ok: false, why: 'busy' };
    const total = cookTime(item, this.up.dapur);
    this.cooking = { item, t: 0, total };
    return { ok: true, total };
  }

  // serve the front customer if tray has their item
  serveFront() {
    if (!this.queue.length) return { ok: false, why: 'empty' };
    const c = this.queue[0];
    const e = this.tray.get(c.item.id);
    if (!e || e.n <= 0) return { ok: false, why: 'nocook', item: c.item };
    e.n--;
    if (e.n <= 0) this.tray.delete(c.item.id);
    const pay = this.price(c.item) + Math.round(c.patience / c.maxPatience * 1.5 * 10) / 10;
    this.money += pay;
    this.earnedTonight += pay;
    this.ordersDone++;
    this.rep = Math.min(100, this.rep + 2);
    this.xp += 12;
    while (this.xp >= 100) { this.xp -= 100; this.level++; this.log('level', `Naik Lv ${this.level}`); }
    this.queue.shift();
    this.floaters.push({ x: c.x, y: c.y - 20, text: '+' + money(pay), col: '#7dffb0', t: 0, life: 1.1 });
    // kombo: 3 hidangan dalam 8 saat -> bonus
    if (this.time - this.lastServe < 8) this.combo++; else this.combo = 1;
    this.lastServe = this.time;
    if (this.combo >= 3 && this.combo % 3 === 0) {
      const bonus = 2;
      this.money += bonus;
      this.earnedTonight += bonus;
      this.floaters.push({ x: this.player.x, y: this.player.y - 60, text: `KOMBO ×${this.combo} +RM${bonus}`, col: '#ffd35c', t: 0, life: 1.6 });
      this.log('combo', `Kombo ×${this.combo}`);
    }
    return { ok: true, pay, item: c.item, name: c.name, combo: this.combo };
  }

  buyUpgrade(id) {
    const u = UPGRADES.find(x => x.id === id);
    if (!u) return false;
    const lvl = this.up[id];
    if (lvl >= u.max) return false;
    const cost = upgCost(u, lvl);
    if (this.money < cost) return false;
    this.money -= cost;
    this.up[id]++;
    this.log('upgrade', `${u.name} → Lv ${this.up[id]}`);
    return true;
  }

  nextNight() {
    this.day++;
    this.time = 0;
    this.over = false;
    this.earnedTonight = 0;
    this.lostTonight = 0;
    this.queue = [];
    this.tray.clear();
    this.cooking = null;
    this.spawnTimer = 2;
    this.rep = Math.min(100, this.rep + 4);
    // pilih kejadian malam (tak berulang sama)
    const pool = NIGHT_EVENTS.filter(e => e.id !== this.event.id);
    this.event = pool[Math.floor(Math.random() * pool.length)];
    this.running = true;
  }
}

export function money(n) { return 'RM' + n.toFixed(2); }
