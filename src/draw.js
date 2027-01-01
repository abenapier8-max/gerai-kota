// Lukisan 2D — gerai, pasar, pelanggan
import { cfg } from './data.js';

const TAU = Math.PI * 2;

export function draw(ctx, sim, view, W, H, t) {
  ctx.clearRect(0, 0, W, H);

  // latar: tanah malam
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#101a2a');
  g.addColorStop(0.55, '#0d1522');
  g.addColorStop(1, '#0a0f18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(view.zoom, view.zoom);
  ctx.translate(-view.camX, -view.camY);

  // kawasan pasar (bawah kanan)
  ctx.fillStyle = '#2a2233';
  roundRect(ctx, 600, 500, 520, 400, 26); ctx.fill();
  ctx.fillStyle = '#332a3f';
  roundRect(ctx, 620, 520, 480, 360, 20); ctx.fill();
  // laluan
  ctx.fillStyle = '#1d2433';
  roundRect(ctx, 560, 900, 620, 60, 20); ctx.fill();
  // rumput
  ctx.fillStyle = '#16241c';
  roundRect(ctx, 40, 40, 480, 420, 40); ctx.fill();
  // jalan
  ctx.fillStyle = '#1a1f2b';
  roundRect(ctx, 40, 520, 460, 260, 30); ctx.fill();
  ctx.strokeStyle = '#3a465c'; ctx.lineWidth = 3; ctx.setLineDash([18, 16]);
  ctx.beginPath(); ctx.moveTo(60, 650); ctx.lineTo(480, 650); ctx.stroke();
  ctx.setLineDash([]);

  // bangunan tepi (dekor)
  drawBlock(ctx, 60, 60, 180, 150, '#1e2a3d', '#2b3a52');
  drawBlock(ctx, 270, 90, 200, 120, '#232a3c', '#313a4f');

  // lampu pasar
  for (const [lx, ly] of [[650, 560], [980, 560], [650, 860], [980, 860]]) {
    const pulse = 0.85 + Math.sin(t * 2 + lx) * 0.08;
    const rg = ctx.createRadialGradient(lx, ly, 10, lx, ly, 260);
    rg.addColorStop(0, `rgba(255,205,90,${0.22 * pulse})`);
    rg.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(lx, ly, 260, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd35c';
    ctx.beginPath(); ctx.arc(lx, ly, 9, 0, TAU); ctx.fill();
  }

  // ---------- gerai ----------
  drawStall(ctx, sim);

  // ---------- pelanggan ----------
  for (let i = sim.queue.length - 1; i >= 0; i--) {
    const c = sim.queue[i];
    drawCustomer(ctx, c, i, t);
  }

  // ---------- pemain ----------
  drawPlayer(ctx, sim.player, t);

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

function drawBlock(ctx, x, y, w, h, a, b) {
  ctx.fillStyle = a;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.fillStyle = b;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    if ((i + j) % 2) ctx.fillRect(x + 14 + i * 42, y + 18 + j * 42, 26, 26);
  }
}

function drawStall(ctx, sim) {
  const k = cfg.kitchen, c = cfg.counter;

  // alas gerai
  ctx.fillStyle = '#3a2f1d';
  roundRect(ctx, k.x1 - 10, k.y1 - 10, k.x2 - k.x1 + 20, k.y2 - k.y1 + 20, 14); ctx.fill();

  // meja kaunter
  ctx.fillStyle = '#c98a2e';
  roundRect(ctx, c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1, 10); ctx.fill();
  ctx.fillStyle = '#e0a94a';
  roundRect(ctx, c.x1 + 6, c.y1 + 6, c.x2 - c.x1 - 12, c.y2 - c.y1 - 12, 8); ctx.fill();
  // kain
  ctx.fillStyle = '#8c2f2f';
  ctx.fillRect(c.x1 + 8, c.y2 - 12, c.x2 - c.x1 - 16, 12);

  // petak masak
  const stations = [
    { x: 700, y: 700, col: '#d9a441', id: 'apam' },
    { x: 780, y: 700, col: '#4aa3ff', id: 'air' },
    { x: 860, y: 700, col: '#ff7ab6', id: 'kuih' },
    { x: 730, y: 790, col: '#c9772f', id: 'satay' },
    { x: 880, y: 790, col: '#2f9e6b', id: 'nasi' },
  ];
  for (const s of stations) {
    ctx.fillStyle = '#241d14';
    roundRect(ctx, s.x - 40, s.y - 34, 80, 68, 10); ctx.fill();
    ctx.fillStyle = s.col;
    roundRect(ctx, s.x - 34, s.y - 28, 68, 56, 8); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    roundRect(ctx, s.x - 28, s.y - 22, 56, 44, 6); ctx.fill();
  }

  // papan tanda
  ctx.fillStyle = '#1f6b3f';
  roundRect(ctx, c.x1 - 6, c.y1 - 62, c.x2 - c.x1 + 12, 46, 8); ctx.fill();
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 26px "Segoe UI",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('GERAI KOTA', (c.x1 + c.x2) / 2, c.y1 - 38);

  // tray hidangan siap
  let tx = c.x1 + 30;
  for (const it of ['apam', 'air', 'kuih', 'satay', 'nasi']) {
    const e = sim.tray.get(it);
    if (!e || e.n <= 0) continue;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    roundRect(ctx, tx, c.y1 - 22, 56, 16, 6); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "Segoe UI",sans-serif';
    ctx.fillText(`${it.toUpperCase()} ×${e.n}`, tx + 28, c.y1 - 14);
    tx += 62;
  }
}

function drawCustomer(ctx, c, i, t) {
  const bob = Math.sin(c.bob) * 2;
  // bayang
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 26, 20, 8, 0, 0, TAU); ctx.fill();
  // badan
  const hue = (i * 47 + c.name.length * 13) % 360;
  ctx.fillStyle = `hsl(${hue},45%,52%)`;
  roundRect(ctx, c.x - 15, c.y - 16 + bob, 30, 36, 10); ctx.fill();
  // kepala
  ctx.fillStyle = '#e0b48a';
  ctx.beginPath(); ctx.arc(c.x, c.y - 26 + bob, 12, 0, TAU); ctx.fill();
  // rambut
  ctx.fillStyle = '#2a2018';
  ctx.beginPath(); ctx.arc(c.x, c.y - 30 + bob, 12, Math.PI, 0); ctx.fill();
  // pesanan
  ctx.fillStyle = '#0e1420';
  roundRect(ctx, c.x - 22, c.y - 66 + bob, 44, 24, 7); ctx.fill();
  ctx.fillStyle = '#ffd35c';
  ctx.font = 'bold 14px "Segoe UI",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.item.emoji, c.x, c.y - 54 + bob);
  // bar kesabaran
  const p = Math.max(0, c.patience / c.maxPatience);
  ctx.fillStyle = '#1a2434';
  ctx.fillRect(c.x - 22, c.y + 34, 44, 5);
  ctx.fillStyle = p > 0.5 ? '#2bd473' : p > 0.25 ? '#ffb020' : '#ff5d5d';
  ctx.fillRect(c.x - 22, c.y + 34, 44 * p, 5);
}

function drawPlayer(ctx, p, t) {
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 26, 20, 8, 0, 0, TAU); ctx.fill();
  // apron
  ctx.fillStyle = '#f2f2f0';
  roundRect(ctx, p.x - 16, p.y - 18, 32, 40, 10); ctx.fill();
  ctx.fillStyle = '#1f9d55';
  roundRect(ctx, p.x - 16, p.y - 2, 32, 24, 6); ctx.fill();
  // kepala
  ctx.fillStyle = '#d9a06e';
  ctx.beginPath(); ctx.arc(p.x, p.y - 30, 13, 0, TAU); ctx.fill();
  // topi chef
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, p.x - 15, p.y - 54, 30, 16, 8); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(p.x - 12, p.y - 40, 24, 6);
  // tangan
  ctx.fillStyle = '#d9a06e';
  ctx.beginPath(); ctx.arc(p.x - 20, p.y + 2, 6, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + 20, p.y + 2, 6, 0, TAU); ctx.fill();
}
