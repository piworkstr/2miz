// Amiral Battı gemi çizimleri: kuşbakışı minyatür gemiler, katmanlı gölgelendirmeyle (vektör; ölçeklenince bozulmaz).
// Her gemi yatay çizilir (pruva sağda), kutusu len*U × U birimdir. Dikey gemi, bileşende 90° döndürülür.
// Saf veri üretir (react-native bilmez): önizlemesi tarayıcıda da alınabilir.
export const U = 40;
export type Shape = { d: string; fill?: string; stroke?: string; sw?: number; o?: number };

const n = (v: number) => Math.round(v * 10) / 10;
const circle = (x: number, y: number, r: number) => `M${n(x - r)},${n(y)} a${r},${r} 0 1,0 ${r * 2},0 a${r},${r} 0 1,0 ${-r * 2},0 Z`;
const rect = (x: number, y: number, w: number, h: number, r = 1.5) =>
  `M${n(x + r)},${n(y)} h${n(w - 2 * r)} q${r},0 ${r},${r} v${n(h - 2 * r)} q0,${r} ${-r},${r} h${n(-(w - 2 * r))} q${-r},0 ${-r},${-r} v${n(-(h - 2 * r))} q0,${-r} ${r},${-r} Z`;

const STEEL = '#5D6E86';
const STEEL_D = '#3C4A5E';
const STEEL_L = '#93A3B8';
const DECK = '#C9A679';
const DECK_D = '#A98556';
const DARK = '#232C39';

// Top kulesi: yuvarlak gövde + namlu (dir: 1 pruvaya, -1 kıça bakar)
function turret(x: number, y: number, r: number, dir: 1 | -1): Shape[] {
  return [
    { d: circle(x + 0.8, y + 1.2, r), fill: 'rgba(20,28,40,0.35)' },
    { d: rect(dir > 0 ? x : x - r * 2.1, y - 2.3, r * 2.1, 1.7, 0.6), fill: DARK },
    { d: rect(dir > 0 ? x : x - r * 2.1, y + 0.6, r * 2.1, 1.7, 0.6), fill: DARK },
    { d: circle(x, y, r), fill: STEEL, stroke: STEEL_D, sw: 0.8 },
    { d: circle(x - r * 0.25, y - r * 0.3, r * 0.5), fill: STEEL_L, o: 0.8 },
  ];
}

export function shipShapes(len: number): Shape[] {
  const W = len * U;
  const bow = Math.min(18, 8 + len * 3); // pruvanın sivrilme payı
  const hull = `M7,8.5 Q2.5,20 7,31.5 L${W - bow},31.5 Q${W - 5},28 ${W - 1.5},20 Q${W - 5},12 ${W - bow},8.5 Z`;
  const hullLow = `M3.6,20 Q4,27 7,31.5 L${W - bow},31.5 Q${W - 5},28 ${W - 1.5},20 Z`;
  const deck = `M9.5,11.5 Q6.5,20 9.5,28.5 L${W - bow - 1},28.5 Q${W - 8.5},25.5 ${W - 6.5},20 Q${W - 8.5},14.5 ${W - bow - 1},11.5 Z`;
  const out: Shape[] = [
    { d: `M9,12 Q5,23 9,35 L${W - bow + 2},35 Q${W - 2},31 ${W + 1.5},23 Q${W - 3},15 ${W - bow + 2},12 Z`, fill: 'rgba(4,20,36,0.38)' }, // gövde gölgesi
    { d: hull, fill: STEEL, stroke: STEEL_D, sw: 1 },
    { d: hullLow, fill: STEEL_D, o: 0.75 },
    { d: deck, fill: DECK },
    { d: `M7.2,20 Q7.6,25 9.5,28.5 L${W - bow - 1},28.5 Q${W - 8.5},25.5 ${W - 6.5},20 Z`, fill: DECK_D, o: 0.45 },
  ];
  // güverte tahtaları
  let planks = '';
  for (let x = 14; x < W - bow - 2; x += 5) planks += `M${x},12.5 V27.5 `;
  out.push({ d: planks, stroke: 'rgba(90,62,30,0.28)', sw: 0.5 });

  const mid = W / 2;
  if (len === 1) {
    out.push({ d: rect(11, 14.8, 11, 10.4, 2), fill: 'rgba(20,28,40,0.3)' });
    out.push({ d: rect(10, 14, 11, 10.4, 2), fill: STEEL_L, stroke: STEEL_D, sw: 0.7 });
    out.push({ d: rect(11.5, 15.3, 8, 3.2, 1), fill: '#DCE5EF', o: 0.9 });
    out.push(...turret(27, 20, 3, 1));
    return out;
  }
  // köprü üstü (ortada), baca, direk
  const bw = len === 2 ? 14 : len === 3 ? 22 : 30;
  const bx = mid - bw / 2 - (len === 2 ? 6 : 0);
  out.push({ d: rect(bx + 1.2, 13.4, bw, 14.4, 2), fill: 'rgba(20,28,40,0.32)' });
  out.push({ d: rect(bx, 12.6, bw, 14.4, 2), fill: STEEL_L, stroke: STEEL_D, sw: 0.8 });
  out.push({ d: rect(bx + 1.6, 14, bw - 3.2, 4.2, 1), fill: '#DCE5EF', o: 0.85 });
  out.push({ d: rect(bx + bw - 8.5, 15.2, 6.5, 9.4, 1.4), fill: STEEL, stroke: STEEL_D, sw: 0.6 }); // köprü
  out.push({ d: rect(bx + bw - 7.4, 16.2, 2, 7.4, 0.6), fill: '#9FD0E6' }); // cam
  if (len >= 3) {
    const fx = bx + bw * 0.36;
    out.push({ d: circle(fx + 0.8, 21, 4.4), fill: 'rgba(20,28,40,0.35)' });
    out.push({ d: circle(fx, 20, 4.4), fill: '#B5553F', stroke: '#7E3525', sw: 0.8 });
    out.push({ d: circle(fx, 20, 2.5), fill: DARK });
  }
  if (len === 4) {
    const fx = bx + bw * 0.12;
    out.push({ d: circle(fx, 20, 3.2), fill: '#B5553F', stroke: '#7E3525', sw: 0.7 });
    out.push({ d: circle(fx, 20, 1.8), fill: DARK });
  }
  // toplar
  if (len === 2) out.push(...turret(W - 24, 20, 4, 1));
  if (len === 3) {
    out.push(...turret(W - 27, 20, 4.6, 1));
    out.push(...turret(19, 20, 4.2, -1));
  }
  if (len === 4) {
    out.push(...turret(W - 28, 20, 4.8, 1));
    out.push(...turret(W - 44, 20, 5.2, 1));
    out.push(...turret(21, 20, 4.8, -1));
  }
  // küpeşte parlaması
  out.push({ d: `M9,10 L${W - bow},10`, stroke: 'rgba(255,255,255,0.35)', sw: 0.8 });
  return out;
}

// Kalan gemiler şeridi için yandan silüet (len*14 × 12 birim)
export function silhouette(len: number): string {
  const W = len * 14;
  const hull = `M1,7 L${W - 1},7 L${W - 4},11 L3,11 Z`;
  if (len === 1) return `${hull} M${W / 2 - 3},4 h5 v3 h-5 Z`;
  const m = W / 2;
  let s = `${hull} M${m - len * 2.6},4.2 h${len * 5.2} v2.8 h${-len * 5.2} Z M${m - 1.6},1 h3.2 v3.2 h-3.2 Z`;
  s += ` M${W - 9},5 h5 v2 h-5 Z M${W - 5},5.4 h4 v0.9 h-4 Z`; // ön top
  if (len >= 3) s += ` M4,5 h5 v2 h-5 Z M1,5.4 h4 v0.9 h-4 Z`;
  if (len === 4) s += ` M${m + 5},0.6 h1 v3.6 h-1 Z`;
  return s;
}
