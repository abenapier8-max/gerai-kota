// Lukisan 2D — pasar malam, gerai, pelanggan
import { cfg } from './data.js';

const TAU = Math.PI * 2;

export function draw(ctx, sim, view, W, H, t) {
  ctx.clearRect(0, 0, W, H);

  // latar langit malam
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b1424');
  g.addColorStop(0.5, '#0d1626');
  g.addColorStop(1, '#0a0f18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(view.zoom, view.zoom);
  ctx.translate(-view.camX, -view.camY);

  drawBackground(ctx, t);
  drawStalls(ctx, t);
  drawStall(ctx, sim);
  drawLights(ctx, t);

  // pelanggan (belakang ke depan)
  const q = sim.queue;
  for (let i = q.length - 1; i >= 0; i--) drawCustomer(ctx, q[i], i, t);

  // pemain
  drawPlayer(ctx, sim.player, t);

  // teks terapung
  for (const f of sim.floaters) {
    const a = 1 - f.t / f.life;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = f.col;
    ctx.font = 'bold 26px "Segoe UI",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(f.text, f.x, f.y - f.t * 46);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, t) {
  // tanah
  ctx.fillStyle = '#141a26';
  ctx.fillRect(-200, -200, 2200, 1400);
  // laluan pasar
  ctx.fillStyle = '#1b2231';
  roundRect(ctx, 520, 430, 780, 520, 60); ctx.fill();
  // rumput
  ctx.fillStyle = '#132018';
  roundRect(ctx, -200, -200, 760, 560, 60); ctx.fill();
  // bangunan dekor kiri atas
  ctx.fillStyle = '#1a2536';
  roundRect(ctx, 40, 40, 220, 170, 16); ctx.fill();
  ctx.fillStyle = '#22334a';
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if ((i + j) % 2) { ctx.fillRect(64 + i * 66, 66 + j * 48, 40, 30); }
  }
  ctx.fillStyle = '#1e2a3d';
  roundRect(ctx, 300, 60, 180, 140, 14); ctx.fill();
  ctx.fillStyle = '#2a3a52';
  ctx.fillRect(330, 90, 120, 60);
}

// gerai-gerai lain (dekor)
function drawStalls(ctx, t) {
  const deco = [
    { x: 300, y: 300, w: 170, h: 110, col: '#8c2f2f', sign: 'NASI' },
    { x: 500, y: 250, w: 170, h: 110, col: '#1f6b3f', sign: 'KUih' },
    { x: 1100, y: 300, w: 170, h: 110, col: '#3a4f8c', sign: 'SATAY' },
    { x: 1290, y: 460, w: 170, h: 110, col: '#8c6a2f', sign: 'AIR' },
    { x: 250, y: 520, w: 170, h: 110, col: '#5a2f6b', sign: 'ROTI' },
  ];
  for (const s of deco) {
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    roundRect(ctx, s.x + 8, s.y + 14, s.w, s.h, 12); ctx.fill();
    ctx.fillStyle = s.col;
    roundRect(ctx, s.x, s.y, s.w, s.h, 12); ctx.fill();
    ctx.fillStyle = '#f0c060';
    roundRect(ctx, s.x + 10, s.y - 34, s.w - 20, 40, 8); ctx.fill();
    ctx.fillStyle = '#3a2410';
    ctx.font = 'bold 22px "Segoe UI",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s.sign, s.x + s.w / 2, s.y - 13);
    // kain
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    for (let i = 0; i < 4; i++) ctx.fillRect(s.x + 10 + i * (s.w - 20) / 4, s.y + s.h - 26, (s.w - 20) / 8, 26);
  }
}

function drawLights(ctx, t) {
  // lampu pasar (bulatan cahaya)
  for (const [lx, ly] of [[560, 470], [1080, 470], [560, 900], [1080, 900], [300, 250], [1200, 250]]) {
    const pulse = 0.9 + Math.sin(t * 1.6 + lx * 0.01) * 0.08;
    const rg = ctx.createRadialGradient(lx, ly, 10, lx, ly, 320);
    rg.addColorStop(0, `rgba(255,200,90,${0.26 * pulse})`);
    rg.addColorStop(0.5, `rgba(255,170,60,${0.08 * pulse})`);
    rg.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(lx, ly, 320, 0, TAU); ctx.fill();
  }
  // mentol string lights
  for (let i = 0; i < 14; i++) {
    const x = 540 + i * 46;
    const y = 440 + Math.sin(t * 2 + i) * 3;
    const c = i % 2 ? '#ffd35c' : '#ff8a5c';
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawStall(ctx, sim) {
  const k = cfg.kitchen, c = cfg.counter;

  // alas gerai
  ctx.fillStyle = '#3a2f1d';
  roundRect(ctx, k.x1 - 14, k.y1 - 14, k.x2 - k.x1 + 28, k.y2 - k.y1 + 28, 18); ctx.fill();

  // meja kaunter
  ctx.fillStyle = '#c98a2e';
  roundRect(ctx, c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1, 12); ctx.fill();
  ctx.fillStyle = '#e0a94a';
  roundRect(ctx, c.x1 + 6, c.y1 + 6, c.x2 - c.x1 - 12, c.y2 - c.y1 - 12, 9); ctx.fill();
  ctx.fillStyle = '#8c2f2f';
  ctx.fillRect(c.x1 + 8, c.y2 - 12, c.x2 - c.x1 - 16, 12);

  // petak masak
  const stations = [
    { x: 700, y: 700, col: '#d9a441' },
    { x: 780, y: 700, col: '#4aa3ff' },
    { x: 860, y: 700, col: '#ff7ab6' },
    { x: 730, y: 790, col: '#c9772f' },
    { x: 880, y: 790, col: '#2f9e6b' },
  ];
  for (const s of stations) {
    ctx.fillStyle = '#241d14';
    roundRect(ctx, s.x - 44, s.y - 38, 88, 76, 12); ctx.fill();
    ctx.fillStyle = s.col;
    roundRect(ctx, s.x - 38, s.y - 32, 76, 64, 9); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    roundRect(ctx, s.x - 30, s.y - 24, 60, 48, 7); ctx.fill();
    // api kecil
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.arc(s.x, s.y + 16, 8 + Math.sin(performance.now() / 180 + s.x) * 2, 0, TAU);
    ctx.fill();
  }

  // papan tanda
  ctx.fillStyle = '#1f6b3f';
  roundRect(ctx, c.x1 - 8, c.y1 - 66, c.x2 - c.x1 + 16, 50, 10); ctx.fill();
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 28px "Segoe UI",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('GERAI KOTA', (c.x1 + c.x2) / 2, c.y1 - 41);

  // tray hidangan siap
  let tx = c.x1 + 26;
  for (const it of ['apam', 'air', 'kuih', 'satay', 'nasi']) {
    const e = sim.tray.get(it);
    if (!e || e.n <= 0) continue;
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    roundRect(ctx, tx, c.y1 - 24, 62, 18, 6); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px "Segoe UI",sans-serif';
    ctx.fillText(`${it.toUpperCase()} ×${e.n}`, tx + 31, c.y1 - 15);
    tx += 68;
  }
}

function drawCustomer(ctx, c, i, t) {
  const bob = Math.sin(t * 3 + c.bob) * 2;
  const y = c.by;
  const x = c.bx;

  // bayang
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(x, y + 28, 22, 9, 0, 0, TAU); ctx.fill();

  // badan
  const hue = (i * 47 + c.name.length * 13) % 360;
  ctx.fillStyle = `hsl(${hue},45%,52%)`;
  roundRect(ctx, x - 17, y - 18 + bob, 34, 40, 11); ctx.fill();
  // kepala
  ctx.fillStyle = '#e0b48a';
  ctx.beginPath(); ctx.arc(x, y - 28 + bob, 13, 0, TAU); ctx.fill();
  // rambut
  ctx.fillStyle = '#2a2018';
  ctx.beginPath(); ctx.arc(x, y - 32 + bob, 13, Math.PI, 0); ctx.fill();
  // pesanan
  ctx.fillStyle = '#0e1420';
  roundRect(ctx, x - 24, y - 70 + bob, 48, 26, 8); ctx.fill();
  ctx.fillStyle = '#ffd35c';
  ctx.font = 'bold 16px "Segoe UI",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.item.emoji, x, y - 57 + bob);
  // bar kesabaran
  const p = Math.max(0, c.patience / c.maxPatience);
  ctx.fillStyle = '#1a2434';
  ctx.fillRect(x - 24, y + 36, 48, 6);
  ctx.fillStyle = p > 0.5 ? '#2bd473' : p > 0.25 ? '#ffb020' : '#ff5d5d';
  ctx.fillRect(x - 24, y + 36, 48 * p, 6);
}

function drawPlayer(ctx, p, t) {
  const bob = Math.sin(t * 8) * (p.moving ? 2 : 0);
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 28, 22, 9, 0, 0, TAU); ctx.fill();
  // apron
  ctx.fillStyle = '#f2f2f0';
  roundRect(ctx, p.x - 18, p.y - 20 + bob, 36, 44, 11); ctx.fill();
  ctx.fillStyle = '#1f9d55';
  roundRect(ctx, p.x - 18, p.y - 2 + bob, 36, 26, 6); ctx.fill();
  // kepala
  ctx.fillStyle = '#d9a06e';
  ctx.beginPath(); ctx.arc(p.x, p.y - 32 + bob, 14, 0, TAU); ctx.fill();
  // topi chef
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, p.x - 16, p.y - 58 + bob, 32, 18, 9); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(p.x - 13, p.y - 42 + bob, 26, 7);
  // tangan
  ctx.fillStyle = '#d9a06e';
  ctx.beginPath(); ctx.arc(p.x - 22, p.y + 2 + bob, 7, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + 22, p.y + 2 + bob, 7, 0, TAU); ctx.fill();
  // tanda pelanggan seterusnya
  if (p.target) {
    ctx.strokeStyle = 'rgba(255,211,92,.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(p.target.x, p.target.y, 30, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
}
