// Amiral Battı: 10×10 deniz, klasik filo (1×4, 2×3, 3×2, 4×1). Gemiler birbirine değmez (çapraz dahil).
// İsabet ettiren tekrar atar; ıskalayınca sıra geçer. Bütün gemileri batıran kazanır.
// Saf mantık: Firestore ve arayüz bilmez (testi scripts/test/amiral.test.ts).

export const SIZE = 10;
export const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
export const FLEET_CELLS = FLEET.reduce((a, b) => a + b, 0);

export type Ship = { r: number; c: number; len: number; v?: boolean }; // v: dikey (aşağı doğru)
export type ShotResult = 'iska' | 'isabet' | 'batti';
export type AmiralState = {
  fleets: Record<string, Ship[]>; // oyuncunun kendi filosu
  ready: Record<string, boolean>; // filosunu dizip "Hazırım" dedi
  shots: Record<string, number[]>; // oyuncunun RAKİBE attığı kareler (r*10+c), sırayla
  turn: string;
  winner?: string;
  last?: { by: string; cell: number; res: ShotResult };
  seen?: Record<string, number>; // oyun ekranı açıkken atılan kalp atışı (ms): partner şu an oyunda mı
};

export const cellOf = (r: number, c: number) => r * SIZE + c;
export const cellsOf = (s: Ship): number[] => Array.from({ length: s.len }, (_, k) => cellOf(s.r + (s.v ? k : 0), s.c + (s.v ? 0 : k)));
const inside = (s: Ship) => s.r >= 0 && s.c >= 0 && s.r + (s.v ? s.len - 1 : 0) < SIZE && s.c + (s.v ? 0 : s.len - 1) < SIZE;

// Geminin kendisi ve çevresindeki bir karelik kuşak (başka gemi buraya giremez).
export function haloOf(s: Ship): number[] {
  const out: number[] = [];
  const r1 = s.r + (s.v ? s.len - 1 : 0);
  const c1 = s.c + (s.v ? 0 : s.len - 1);
  for (let r = Math.max(0, s.r - 1); r <= Math.min(SIZE - 1, r1 + 1); r++)
    for (let c = Math.max(0, s.c - 1); c <= Math.min(SIZE - 1, c1 + 1); c++) out.push(cellOf(r, c));
  return out;
}

// Gemi, diğerlerine değmeden bu yere sığıyor mu?
export function fits(s: Ship, others: Ship[]): boolean {
  if (!inside(s)) return false;
  const blocked = new Set(others.flatMap(haloOf));
  return cellsOf(s).every((x) => !blocked.has(x));
}

// Filo kurallara uygun mu: doğru gemiler, tahtanın içinde, birbirine değmeden.
export function validFleet(ships: Ship[]): boolean {
  if (!Array.isArray(ships) || ships.length !== FLEET.length) return false;
  const lens = ships.map((s) => s.len).sort((a, b) => b - a);
  if (lens.some((n, i) => n !== FLEET[i])) return false;
  return ships.every((s, i) =>
    fits(
      s,
      ships.filter((_, j) => j !== i),
    ),
  );
}

// Rastgele, kurallara uygun bir filo.
export function randomFleet(rnd: () => number = Math.random): Ship[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const out: Ship[] = [];
    let ok = true;
    for (const len of FLEET) {
      let placed = false;
      for (let k = 0; k < 300 && !placed; k++) {
        const v = rnd() < 0.5;
        const s: Ship = { r: Math.floor(rnd() * SIZE), c: Math.floor(rnd() * SIZE), len, ...(v && len > 1 ? { v: true } : {}) };
        if (fits(s, out)) {
          out.push(s);
          placed = true;
        }
      }
      if (!placed) {
        ok = false;
        break;
      }
    }
    if (ok) return out;
  }
  throw new Error('filo dizilemedi');
}

export const shipAt = (fleet: Ship[], cell: number) => fleet.find((s) => cellsOf(s).includes(cell));
export const isSunk = (s: Ship, shots: number[]) => cellsOf(s).every((x) => shots.includes(x));
export const sunkShips = (fleet: Ship[], shots: number[]) => fleet.filter((s) => isSunk(s, shots));
export const allSunk = (fleet: Ship[], shots: number[]) => fleet.length > 0 && fleet.every((s) => isSunk(s, shots));
export const hitsOn = (fleet: Ship[], shots: number[]) => shots.filter((x) => !!shipAt(fleet, x)).length;

// Bu atışın sonucu (atış, "shots" listesine eklenmiş sayılır).
export function resultOf(fleet: Ship[], shots: number[], cell: number): ShotResult {
  const s = shipAt(fleet, cell);
  if (!s) return 'iska';
  return isSunk(s, shots.includes(cell) ? shots : [...shots, cell]) ? 'batti' : 'isabet';
}

// Bir karenin görünen durumu: atılmamış, ıska, isabet ya da batmış geminin parçası.
export type Mark = '' | 'iska' | 'isabet' | 'batti';
export function markOf(fleet: Ship[], shots: number[], cell: number): Mark {
  if (!shots.includes(cell)) return '';
  const s = shipAt(fleet, cell);
  return !s ? 'iska' : isSunk(s, shots) ? 'batti' : 'isabet';
}

// Batan gemilerin çevresi: kurala göre orada gemi olamaz (atış yapmaya gerek yok).
export function deadWater(fleet: Ship[], shots: number[]): Set<number> {
  const out = new Set<number>();
  for (const s of sunkShips(fleet, shots)) for (const x of haloOf(s)) out.add(x);
  return out;
}

// Usta'nın (bilgisayar) atışı. Hile yapmaz: yalnız kendi atışlarının sonucunu bilir.
// Yaralı gemi varsa onu bitirir (iki isabet aynı hizadaysa o hizada sürer); yoksa dama düzeninde arar.
export function botShot(fleet: Ship[], shots: number[], rnd: () => number = Math.random): number {
  const shot = new Set(shots);
  const dead = deadWater(fleet, shots);
  const free = (x: number) => !shot.has(x) && !dead.has(x);
  const wounded = shots.filter((x) => markOf(fleet, shots, x) === 'isabet');
  const pick = (list: number[]) => list[Math.floor(rnd() * list.length)];
  if (wounded.length) {
    const cand: number[] = [];
    const strong: number[] = [];
    for (const x of wounded) {
      const r = Math.floor(x / SIZE);
      const c = x % SIZE;
      for (const [dr, dc] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= SIZE || cc >= SIZE) continue;
        const y = cellOf(rr, cc);
        if (!free(y)) continue;
        cand.push(y);
        // arkasında da isabet varsa gemi bu hizada uzanıyor demektir
        const br = r - dr;
        const bc = c - dc;
        if (br >= 0 && bc >= 0 && br < SIZE && bc < SIZE && wounded.includes(cellOf(br, bc))) strong.push(y);
      }
    }
    if (strong.length) return pick(strong);
    if (cand.length) return pick(cand);
  }
  const all = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter(free);
  // En kısa batmamış gemi 1 kareden uzunsa dama düzeni yeter.
  const minLeft = Math.min(...fleet.filter((s) => !isSunk(s, shots)).map((s) => s.len), 9);
  const parity = minLeft > 1 ? all.filter((x) => (Math.floor(x / SIZE) + (x % SIZE)) % 2 === 0) : [];
  const pool = parity.length ? parity : all;
  return pool.length ? pick(pool) : pick(Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((x) => !shot.has(x)));
}

// Yeni oyun: kuran filosunu dizer; karşı tarafın filosu hazır gelir (partner katılana kadar Usta oynar,
// partner katılınca bu filoyu devralır; kendisine atış yapılmadıysa yeniden dizebilir).
export function newAmiral(from: string, to: string): AmiralState {
  return { fleets: { [to]: randomFleet() }, ready: { [to]: true }, shots: { [from]: [], [to]: [] }, turn: from };
}

// Atışı uygular. Geçersizse null. İsabette sıra atanda kalır.
export function fire(st: AmiralState, by: string, other: string, cell: number): { state: AmiralState; res: ShotResult } | null {
  if (st.winner || st.turn !== by || !st.ready[by] || !st.ready[other]) return null;
  if (!Number.isInteger(cell) || cell < 0 || cell >= SIZE * SIZE) return null;
  const mine = st.shots[by] ?? [];
  if (mine.includes(cell)) return null;
  const fleet = st.fleets[other] ?? [];
  const shots = [...mine, cell];
  const res = resultOf(fleet, shots, cell);
  const won = allSunk(fleet, shots);
  return {
    res,
    state: {
      ...st,
      shots: { ...st.shots, [by]: shots },
      turn: res === 'iska' ? other : by,
      last: { by, cell, res },
      ...(won ? { winner: by } : {}),
    },
  };
}
