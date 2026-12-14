// Amiral Battı kuralları: filo geçerliliği, atış sonucu, sıra, kazanma ve Usta'nın atışları.
import {
  FLEET,
  FLEET_CELLS,
  SIZE,
  allSunk,
  botShot,
  cellOf,
  cellsOf,
  fire,
  markOf,
  newAmiral,
  randomFleet,
  validFleet,
  type AmiralState,
  type Ship,
} from '../../src/lib/amiral';

const assert = {
  ok: (v: unknown, msg?: string) => {
    if (!v) throw new Error(msg ?? 'beklenen doğru değil');
  },
  equal: (a: unknown, b: unknown, msg?: string) => {
    if (a !== b) throw new Error(msg ?? `${String(a)} !== ${String(b)}`);
  },
  notEqual: (a: unknown, b: unknown, msg?: string) => {
    if (a === b) throw new Error(msg ?? `${String(a)} === ${String(b)}`);
  },
};

let passed = 0;
const test = (name: string, fn: () => void) => {
  try {
    fn();
    passed++;
  } catch (e) {
    console.error(`✗ ${name}\n`, e);
    process.exitCode = 1;
  }
};

test('Amiral: rastgele filo hep kurallı; gemiler birbirine değmez', () => {
  for (let k = 0; k < 200; k++) {
    const f = randomFleet();
    assert.ok(validFleet(f));
    assert.equal(new Set(f.flatMap(cellsOf)).size, FLEET_CELLS);
  }
  const f = randomFleet();
  assert.equal(validFleet(f.slice(1)), false, 'eksik filo');
  const a: Ship = { r: 0, c: 0, len: 4 };
  const touching = [a, { r: 1, c: 4, len: 3 }, ...FLEET.slice(2).map((len, i) => ({ r: 3 + (i % 4) * 2, c: Math.floor(i / 4) * 5, len }))];
  assert.equal(validFleet(touching), false, 'çapraz değen gemi geçersiz');
  assert.equal(validFleet([{ r: 0, c: 8, len: 4 }, ...f.slice(1)]), false, 'tahtadan taşan gemi geçersiz');
});

test('Amiral: ıska sırayı geçirir, isabet tekrar attırır, son gemi batınca oyun biter', () => {
  let st: AmiralState = newAmiral('a', 'b');
  assert.equal(fire(st, 'a', 'b', 0), null, 'filo dizilmeden atış olmaz');
  st = { ...st, fleets: { ...st.fleets, a: randomFleet() }, ready: { ...st.ready, a: true } };
  const target = new Set(st.fleets.b.flatMap(cellsOf));
  const water = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((x) => !target.has(x));
  const hit = [...target][0];
  let r = fire(st, 'a', 'b', hit)!;
  assert.notEqual(r.res, 'iska');
  assert.equal(r.state.turn, 'a');
  assert.equal(fire(r.state, 'a', 'b', hit), null, 'aynı kareye iki kez atılmaz');
  assert.equal(fire(r.state, 'b', 'a', 5), null, 'sıra onda değil');
  r = fire(r.state, 'a', 'b', water[0])!;
  assert.equal(r.res, 'iska');
  assert.equal(r.state.turn, 'b');
  // a bütün gemileri vurur
  st = { ...r.state, turn: 'a' };
  let last = r;
  for (const x of target) {
    if (st.shots.a.includes(x)) continue;
    last = fire(st, 'a', 'b', x)!;
    st = last.state;
  }
  assert.equal(last.res, 'batti');
  assert.equal(st.winner, 'a');
  assert.ok(allSunk(st.fleets.b, st.shots.a));
  assert.equal(fire(st, 'a', 'b', water[1]), null, 'biten oyunda atış olmaz');
  assert.equal(markOf(st.fleets.b, st.shots.a, hit), 'batti');
  assert.equal(markOf(st.fleets.b, st.shots.a, water[0]), 'iska');
  assert.equal(markOf(st.fleets.b, st.shots.a, water[1]), '');
});

test('Amiral: Usta aynı kareye iki kez atmaz, her filoyu batırır, yaralı gemiyi bırakmaz', () => {
  let total = 0;
  for (let g = 0; g < 60; g++) {
    const fleet = randomFleet();
    const shots: number[] = [];
    while (!allSunk(fleet, shots)) {
      const x = botShot(fleet, shots);
      assert.ok(x >= 0 && x < SIZE * SIZE && !shots.includes(x));
      const wounded = shots.filter((y) => markOf(fleet, shots, y) === 'isabet');
      if (wounded.length) {
        const near = wounded.some((y) => Math.abs(Math.floor(y / SIZE) - Math.floor(x / SIZE)) + Math.abs((y % SIZE) - (x % SIZE)) === 1);
        assert.ok(near, 'yaralı gemi varken yanına atar');
      }
      shots.push(x);
      assert.ok(shots.length <= SIZE * SIZE);
    }
    total += shots.length;
  }
  assert.ok(total / 60 < 80, `Usta ortalama ${total / 60} atışta bitiriyor`);
  assert.equal(cellOf(2, 3), 23);
});

console.log(process.exitCode ? 'Amiral: bazı testler geçmedi.' : `Amiral: ${passed} test geçti.`);
