// Data: item menu, naik taraf, nama pelanggan
export const ITEMS = [
  { id: 'apam', name: 'Apam Balik', emoji: '🥞', price: 4.0, cook: 5.0, lvl: 0, col: '#d9a441', station: { x: 700, y: 700 } },
  { id: 'air', name: 'Air Balang', emoji: '🧃', price: 3.0, cook: 3.0, lvl: 0, col: '#4aa3ff', station: { x: 780, y: 700 } },
  { id: 'kuih', name: 'Kuih', emoji: '🍡', price: 2.5, cook: 2.5, lvl: 1, col: '#ff7ab6', station: { x: 860, y: 700 } },
  { id: 'satay', name: 'Satay', emoji: '🍢', price: 5.0, cook: 6.5, lvl: 2, col: '#c9772f', station: { x: 730, y: 790 } },
  { id: 'nasi', name: 'Nasi Lemak', emoji: '🍛', price: 6.0, cook: 7.5, lvl: 4, col: '#2f9e6b', station: { x: 880, y: 790 } },
];

export const UPGRADES = [
  { id: 'dapur', name: 'Dapur', desc: 'Masak 12% lebih laju', base: 60, max: 6, step: 1.55 },
  { id: 'ruang', name: 'Ruang Barisan', desc: '+2 tempat beratur', base: 70, max: 5, step: 1.5 },
  { id: 'papan', name: 'Papan Tanda', desc: 'Pelanggan datang 18% lebih banyak', base: 80, max: 5, step: 1.5 },
  { id: 'balang', name: 'Balang & Pinggan', desc: 'Harga naik 8%', base: 90, max: 5, step: 1.5 },
];

export const NIGHT_EVENTS = [
  { id: 'normal', name: 'Malam Biasa', desc: 'Tiada kejadian istimewa', spawn: 1.0, price: 1.0 },
  { id: 'hujan', name: 'Hujan Rezeki', desc: 'Pelanggan kurang 25%, tapi harga +15%', spawn: 0.75, price: 1.15 },
  { id: 'cuti', name: 'Hujung Minggu', desc: 'Pelanggan +35%', spawn: 1.35, price: 1.0 },
  { id: 'pesta', name: 'Pesta Kampung', desc: 'Pelanggan +15%, harga +10%', spawn: 1.15, price: 1.10 },
];

export const NAMES = ['Ali', 'Siti', 'Ahmad', 'Mei Ling', 'Raj', 'Farid', 'Nurul', 'Kumar', 'Aisyah', 'Hafiz', 'Jia Wei', 'Zainab', 'Daniel', 'Priya', 'Amir', 'Sofia'];

export const cfg = {
  W: 1600, H: 900,
  kitchen: { x1: 640, x2: 960, y1: 650, y2: 870 },
  counter: { x1: 640, x2: 960, y1: 600, y2: 628 },
  slot0: { x: 800, y: 552, dy: 50 },
  queueCapBase: 4,
  nightDuration: 180,      // saat
  startMoney: 100,
  patienceBase: 24,
  trayMax: 5,
  spoil: 30,
};

export function priceOf(item, lvl) {
  return Math.round(item.price * (1 + 0.08 * lvl) * 10) / 10;
}
export function cookTime(item, lvl) {
  return item.cook / (1 + 0.12 * lvl);
}
export function upgCost(u, lvl) {
  return Math.round(u.base * Math.pow(u.step, lvl));
}
