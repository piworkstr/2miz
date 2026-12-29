// Çiftlik kuralları ve date planlayıcı için otomatik testler.  Çalıştır: npm run test
import {
  BADGE_REWARD,
  FEST_KIT,
  gemsOf,
  MASTER_AT,
  RECIPES,
  DECOR,
  BUILDINGS,
  ANIMALS,
  applyAction,
  bigOrderOf,
  collectionOf,
  CROPS,
  depotCap,
  depotUsed,
  DEPOT_BASE,
  farmOf,
  FEST,
  FEST_BOXES,
  farmWrite,
  TREES,
  PRODUCT_NAME,
  levelStart,
  xpOf,
  levelOf,
  MIN,
  N,
  newFarm,
  type Action,
  type Farm,
  rushCost,
} from '../../src/lib/farm';
import { ANIMAL_NAME_EN, BUILDING_NAME_EN, DECOR_NAME_EN, PRODUCT_NAME_EN, TREE_NAME_EN } from '../../src/lib/farmEn';
import { BUDGETS, makePlan, swapStep } from '../../src/lib/datePlan';

// Küçük bir doğrulama yardımcısı (Node tip tanımlarına gerek kalmasın).
declare const process: { exitCode?: number };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const assert = {
  ok: (v: unknown, msg?: string) => {
    if (!v) throw new Error(msg ?? 'beklenen doğru değildi');
  },
  equal: (a: unknown, b: unknown, msg?: string) => {
    if (a !== b) throw new Error(msg ?? `beklenen ${String(b)}, gelen ${String(a)}`);
  },
  notEqual: (a: unknown, b: unknown, msg?: string) => {
    if (a === b) throw new Error(msg ?? `farklı olmalıydı: ${String(a)}`);
  },
  deepEqual: (a: unknown, b: unknown, msg?: string) => {
    if (!same(a, b)) throw new Error(msg ?? `beklenen ${JSON.stringify(b)}, gelen ${JSON.stringify(a)}`);
  },
  match: (s: string, re: RegExp, msg?: string) => {
    if (!re.test(s)) throw new Error(msg ?? `"${s}" ${re} ile eşleşmedi`);
  },
};

let passed = 0;
const test = (name: string, fn: () => void) => {
  try {
    fn();
    passed++;
  } catch (e) {
    console.error(`✗ ${name}\n  ${(e as Error).message}`);
    process.exitCode = 1;
  }
};
const NOW = Date.UTC(2026, 5, 15, 9, 0, 0); // yaz, hafta içi
const act = (f: Farm, a: Action, now = NOW, uid = 'u1') => applyAction(f, a, uid, () => 'kendi', 'Ali', now, null);
const ok = (f: Farm, a: Action, now = NOW, uid = 'u1') => {
  const r = act(f, a, now, uid);
  assert.equal(typeof r, 'object', `beklenmeyen ret: ${r}`);
  return r as Exclude<typeof r, string>;
};
const soil = (f: Farm) => f.tiles.findIndex((t) => t.k === 'soil');
const grass = (f: Farm) =>
  f.tiles.findIndex((t, i) => t.k === 'grass' && Math.floor(i / N) > 10 && Math.floor(i / N) < 17 && i % N > 10 && i % N < 17);

test('yeni çiftlik 28x28 ve 100 altınla başlar', () => {
  const f = newFarm();
  assert.equal(f.tiles.length, N * N);
  assert.equal(f.coins, 100);
  assert.equal(levelOf(f.xp).level, 1);
});

test('ek → bekle → topla: ürün depoya girer, tecrübe artar, tarla boşalır', () => {
  let f = newFarm();
  let i = soil(f);
  if (i < 0) {
    i = grass(f);
    f = ok(f, { a: 'till', i } as Action).farm;
  }
  const r1 = ok(f, { a: 'plant', i, crop: 'bugday' } as Action);
  assert.equal(r1.farm.tiles[i].k, 'crop');
  assert.ok(r1.farm.coins < f.coins || CROPS.bugday.cost === 0);
  assert.equal(typeof act(r1.farm, { a: 'harvest', i } as Action, NOW + MIN), 'string', 'olgunlaşmadan toplanmamalı');
  const r2 = ok(r1.farm, { a: 'harvest', i } as Action, NOW + CROPS.bugday.mins * MIN * 3);
  assert.equal(r2.farm.tiles[i].k, 'soil');
  assert.ok((r2.farm.stock.bugday ?? 0) >= 1);
  assert.ok(r2.farm.xp > f.xp);
  assert.ok(r2.farm.seen?.bugday, 'koleksiyona işlenmeli');
});

test('altın yetmezse ekim reddedilir', () => {
  const f = { ...newFarm(), coins: 0 };
  let i = soil(f);
  if (i < 0) return; // başlangıçta tarla yoksa bu sınama geçilir
  const pricey = (Object.keys(CROPS) as (keyof typeof CROPS)[]).find((k) => CROPS[k].cost > 0 && CROPS[k].lvl <= 1);
  if (!pricey) return;
  assert.equal(typeof act(f, { a: 'plant', i, crop: pricey } as Action), 'string');
});

test('hasat sürprizi aynı girdide hep aynı sonucu verir', () => {
  let f = newFarm();
  let i = soil(f);
  if (i < 0) {
    i = grass(f);
    f = ok(f, { a: 'till', i } as Action).farm;
  }
  const planted = ok(f, { a: 'plant', i, crop: 'bugday' } as Action).farm;
  const later = NOW + CROPS.bugday.mins * MIN * 3;
  const a = ok(planted, { a: 'harvest', i } as Action, later);
  const b = ok(planted, { a: 'harvest', i } as Action, later);
  assert.deepEqual(a.drop, b.drop);
  assert.equal(a.farm.coins, b.farm.coins);
});

test('haftalık büyük sipariş: iki kişi doldurunca ödül ve %25 fazlası gelir', () => {
  const f0 = newFarm();
  const o = bigOrderOf(f0, NOW);
  const keys = Object.keys(o.items);
  assert.ok(keys.length >= 1); // 1. seviyede açık ekin azdır; sipariş yalnızca yetiştirilebilen ekinleri ister
  const first = keys[0];
  let f: Farm = { ...f0, stock: { ...o.items, [first]: o.items[first] - 2 } };
  const r1 = ok(f, { a: 'bigGive', i: 0 }, NOW, 'u1');
  assert.ok(!r1.farm.big?.done);
  f = { ...r1.farm, stock: { [first]: 5 } };
  const r2 = ok(f, { a: 'bigGive', i: 0 }, NOW, 'u2');
  assert.ok(r2.farm.big?.done);
  assert.equal(r2.gained, Math.round(o.coins * 1.25));
  assert.equal(r2.farm.stock[first], 3, 'fazlası depoda kalmalı');
  assert.equal(typeof act(r2.farm, { a: 'bigGive', i: 0 }, NOW, 'u2'), 'string', 'tamamlanan sipariş yeniden doldurulamaz');
  // sonraki hafta yeni sipariş
  assert.notEqual(bigOrderOf(r2.farm, NOW + 8 * 24 * 60 * MIN).week, o.week);
});

test('depo sınırı: dolu depoya hasat girmez, büyütünce girer', () => {
  let f = newFarm();
  let i = soil(f);
  if (i < 0) {
    i = grass(f);
    f = ok(f, { a: 'till', i } as Action).farm;
  }
  f = ok(f, { a: 'plant', i, crop: 'bugday' } as Action).farm;
  f = { ...f, stock: { havuc: DEPOT_BASE }, coins: 5000 };
  assert.equal(depotUsed(f), depotCap(f));
  const later = NOW + CROPS.bugday.mins * MIN * 3;
  assert.match(String(act(f, { a: 'harvest', i } as Action, later)), /Depo dolu/);
  const up = ok(f, { a: 'depotUp', i: 0 }, later);
  assert.ok(depotCap(up.farm) > depotCap(f));
  assert.ok(up.farm.coins < f.coins);
  ok(up.farm, { a: 'harvest', i } as Action, later);
});

test('koleksiyon: her 5 üründe ödül, aynı basamak iki kez alınmaz', () => {
  const f: Farm = { ...newFarm(), seen: { bugday: 1, havuc: 1, egg: 1, sut: 1, domates: 1 } };
  const c = collectionOf(f);
  assert.ok(c.have >= 4, `en az 4 bekleniyordu: ${c.have}`);
  if (c.claimable > 0) {
    const r = ok(f, { a: 'colClaim', i: 0 });
    assert.ok(r.farm.coins > f.coins);
    if (collectionOf(r.farm).claimable === 0) assert.equal(typeof act(r.farm, { a: 'colClaim', i: 0 }), 'string');
  }
});

test('ad verme: çiftlik en az 3, köpek en az 2 harf', () => {
  const f = newFarm();
  assert.equal(typeof act(f, { a: 'rename', i: 0, name: 'ab' }), 'string');
  assert.equal(ok(f, { a: 'rename', i: 0, name: '  Papatya  ' }).farm.name, 'Papatya');
  assert.equal(typeof act(f, { a: 'nameDog', i: 0, name: 'a' }), 'string');
  assert.equal(ok(f, { a: 'nameDog', i: 0, name: 'Karabaş' }).farm.dog, 'Karabaş');
});

test('eski arazi (22x22) yeni araziye büyütülürken altın ve depo korunur', () => {
  const big = newFarm();
  const f = farmOf({ farm5: { ...big, coins: 777, stock: { bugday: 3 } } } as never);
  assert.equal(f.coins, 777);
  assert.equal(f.stock.bugday, 3);
  assert.equal(f.tiles.length, N * N);
});

test('date planı: bütçeyi aşmaz, adımlar yinelenmez, soru ve fotoğraf adımı vardır, türe uyar', () => {
  for (const type of ['romantik', 'eglenceli', 'macera', 'sakin'] as const)
    for (const dur of ['short', 'half', 'full'] as const)
      for (const b of [200, ...BUDGETS, 5000])
        for (let s = 1; s <= 60; s++) {
          const now = s % 2 ? Date.UTC(2026, 6, 1) : Date.UTC(2026, 11, 1);
          const p = makePlan(type, dur, b, s * 7919, now);
          assert.ok(p.total <= b, `${type}/${dur}/${b}: ${p.total}`);
          assert.equal(new Set(p.steps.map((x) => x.id)).size, p.steps.length);
          assert.ok(p.steps.some((x) => x.k === 'question') && p.steps.some((x) => x.k === 'photo'));
          assert.ok(p.steps.length >= 3);
          if (type === 'macera') assert.ok(!p.steps.some((x) => x.id === 'kahve' || x.id === 'tatli'), 'macerada kahve/tatlı çıkmamalı');
          if (now === Date.UTC(2026, 11, 1))
            assert.ok(!p.steps.some((x) => x.id === 'kano' || x.id === 'piknik'), 'kışın kano/piknik çıkmamalı');
          const q = swapStep(p, 1, s);
          assert.ok(q.total <= b);
        }
});

test('seviye eğrisi: eski tecrübe seviyesini korur, yeni tecrübe yavaş eğriyle sayılır', () => {
  // İlk 20 seviye değişmedi.
  assert.equal(levelOf(xpOf({ xp: 5699 })).level, 19);
  assert.equal(levelOf(xpOf({ xp: 5700, xm: 0 })).level, 20);
  // Eski eğride 62. seviyede olan çift (56.730 tecrübe) yine 62. seviyededir; yeni başlayan aynı tecrübeyle 45'te olur.
  assert.equal(levelOf(xpOf({ xp: 56730 })).level, 62);
  assert.equal(levelOf(xpOf({ xp: 56730, xm: 0 })).level, 45);
  // Eski eğride 62'den 63'e 1.860 tecrübe yetiyordu; artık yetmez.
  assert.equal(levelOf(xpOf({ xp: 56730 + 1900, xm: 56730 })).level, 62);
  assert.ok(levelStart(63) - levelStart(62) > 20000);
  // İlk işte eski tecrübe sabitlenir.
  const f0 = { ...newFarm(), xp: 56730, coins: 1000 };
  const soil = f0.tiles.findIndex((t) => t.k === 'soil');
  const r = applyAction(f0, { a: 'plant', i: soil, crop: 'bugday' }, 'u1', () => '', 'A', Date.now(), null);
  if (typeof r === 'string') throw new Error(r);
  if (typeof r !== 'string') assert.equal(r.farm.xm, 56730);
});

test('Plus sandığı günde bir kez açılır; altın, tecrübe ve ürün verir', () => {
  const f = { ...newFarm(), coins: 0 };
  const r = applyAction(f, { a: 'plusBox', i: 0, day: '2026-12-01' }, 'u1', () => '', 'A', Date.now(), null);
  if (typeof r === 'string') throw new Error(r);
  if (typeof r === 'string') return;
  assert.equal(r.farm.coins, 200);
  assert.ok(r.farm.xp > f.xp);
  assert.ok(Object.values(r.farm.stock).reduce((x, n) => x + n, 0) >= 6);
  assert.equal(typeof applyAction(r.farm, { a: 'plusBox', i: 0, day: '2026-12-01' }, 'u1', () => '', 'A', Date.now(), null), 'string');
  assert.ok(typeof applyAction(r.farm, { a: 'plusBox', i: 0, day: '2026-12-02' }, 'u1', () => '', 'A', Date.now(), null) !== 'string');
});

test('Elmas: seviye kadar başlar, üretimi hızlandırınca düşer, yetmezse reddedilir', () => {
  const now = Date.now();
  const f = { ...newFarm(), prod: [{ id: 'j1', recipe: 'ekmek' as never, by: 'u1', at: now, ready: now + 95 * 60_000, n: 1 }] };
  const g0 = gemsOf(f);
  assert.ok(g0 >= 1);
  assert.equal(rushCost(f.prod[0], now), 4);
  const poor = { ...f, gemS: g0 };
  assert.equal(typeof applyAction(poor, { a: 'rush', i: 0, job: 'j1' }, 'u1', () => '', 'A', now, null), 'string');
  const rich = { ...f, gemE: 10 };
  const r = applyAction(rich, { a: 'rush', i: 0, job: 'j1' }, 'u1', () => '', 'A', now, null);
  if (typeof r === 'string') throw new Error(r);
  if (typeof r === 'string') return;
  assert.equal(gemsOf(r.farm), gemsOf(rich) - 4);
  assert.ok((r.farm.prod ?? [])[0].ready <= now);
  assert.equal(typeof applyAction(r.farm, { a: 'rush', i: 0, job: 'j1' }, 'u1', () => '', 'A', now, null), 'string');
});

test('Çitleri toplu kaldır: yalnız çit ve duvarlar çimene döner, yarı fiyatı geri gelir', () => {
  const f = { ...newFarm(), coins: 0 };
  const grass = f.tiles.map((t, i) => (t.k === 'grass' ? i : -1)).filter((i) => i >= 0);
  const tiles = [...f.tiles];
  tiles[grass[0]] = { k: 'decor', item: 'cit' } as never;
  tiles[grass[1]] = { k: 'decor', item: 'citc' } as never;
  tiles[grass[2]] = { k: 'decor', item: 'bank' } as never;
  const r = applyAction({ ...f, tiles }, { a: 'clearWalls', i: 0 }, 'u1', () => '', 'A', Date.now(), null);
  if (typeof r === 'string') throw new Error(r);
  if (typeof r === 'string') return;
  assert.equal(r.farm.tiles[grass[0]].k, 'grass');
  assert.equal(r.farm.tiles[grass[1]].k, 'grass');
  assert.equal(r.farm.tiles[grass[2]].k, 'decor');
  assert.equal(r.farm.coins, 10 + 15);
  assert.equal(typeof applyAction(r.farm, { a: 'clearWalls', i: 0 }, 'u1', () => '', 'A', Date.now(), null), 'string');
});

test('Düzenleme: süs döndürülür, depoya kaldırılır ve parasız geri konur', () => {
  const f = { ...newFarm(), coins: 100 };
  const grass = f.tiles.map((t, i) => (t.k === 'grass' ? i : -1)).filter((i) => i >= 0);
  const tiles = [...f.tiles];
  tiles[grass[0]] = { k: 'decor', item: 'bank' } as never;
  const run = (g: typeof f, a: Parameters<typeof applyAction>[1]) => applyAction(g, a, 'u1', () => '', 'A', Date.now(), null);
  const a = run({ ...f, tiles }, { a: 'flip', i: grass[0] });
  if (typeof a === 'string') throw new Error(a);
  if (typeof a === 'string') return;
  assert.equal((a.farm.tiles[grass[0]] as { fl?: number }).fl, 1);
  const b = run(a.farm as typeof f, { a: 'store', i: grass[0] });
  if (typeof b === 'string') throw new Error(b);
  if (typeof b === 'string') return;
  assert.equal(b.farm.tiles[grass[0]].k, 'grass');
  assert.equal(b.farm.kept?.bank, 1);
  assert.equal(b.farm.coins, 100);
  const c = run(b.farm as typeof f, { a: 'unstore', i: grass[1], key: 'bank' });
  assert.ok(typeof c !== 'string');
  if (typeof c === 'string') return;
  assert.equal(c.farm.tiles[grass[1]].k, 'decor');
  assert.equal(c.farm.kept?.bank, undefined);
  assert.equal(c.farm.coins, 100);
  assert.equal(typeof run(c.farm as typeof f, { a: 'unstore', i: grass[2], key: 'bank' }), 'string');
});

test('Çitleri depoya al: hepsi envantere geçer, altın değişmez', () => {
  const f = { ...newFarm(), coins: 50 };
  const grass = f.tiles.map((t, i) => (t.k === 'grass' ? i : -1)).filter((i) => i >= 0);
  const tiles = [...f.tiles];
  tiles[grass[0]] = { k: 'decor', item: 'citc' } as never;
  tiles[grass[1]] = { k: 'decor', item: 'citc' } as never;
  tiles[grass[2]] = { k: 'decor', item: 'cit' } as never;
  const r = applyAction({ ...f, tiles }, { a: 'storeWalls', i: 0 }, 'u1', () => '', 'A', Date.now(), null);
  if (typeof r === 'string') throw new Error(r);
  if (typeof r === 'string') return;
  assert.equal(r.farm.kept?.citc, 2);
  assert.equal(r.farm.kept?.cit, 1);
  assert.equal(r.farm.coins, 50);
  assert.equal(r.farm.tiles[grass[0]].k, 'grass');
});

test('Atölye sırayla çalışır: ikinci iş birincisi bitince başlar; hızlandırınca arkadaki öne gelir', () => {
  const now = Date.now();
  const base = newFarm();
  const k = base.tiles.findIndex((x) => x.k === 'grass');
  const tiles = base.tiles.slice();
  tiles[k] = { k: 'decor', item: 'degirmen' } as never;
  const f = { ...base, tiles, xp: 200000, gemE: 20, stock: { ...base.stock, bugday: 6 } };
  const a = applyAction(f, { a: 'cook', i: k, recipe: 'bugdayunu' as never }, 'u1', () => '', 'A', now, null);
  if (typeof a === 'string') throw new Error(a);
  const b = applyAction(a.farm, { a: 'cook', i: k, recipe: 'bugdayunu' as never }, 'u1', () => '', 'A', now, null);
  if (typeof b === 'string') throw new Error(b);
  const [j1, j2] = b.farm.prod!;
  assert.equal(j1.at, now);
  assert.equal(j2.at, j1.ready); // ikincisi birincinin bittiği anda başlar
  assert.equal(j2.ready - j2.at, j1.ready - j1.at);
  const r = applyAction(b.farm, { a: 'rush', i: k, job: j1.id }, 'u1', () => '', 'A', now, null);
  if (typeof r === 'string') throw new Error(r);
  assert.equal(r.farm.prod![0].ready, now);
  assert.equal(r.farm.prod![1].at, now); // arkadaki hemen başlar
  assert.equal(r.farm.prod![1].ready, now + (j2.ready - j2.at));
});

test('Denetim: aynı ekin iki kez toplanamaz; ikinci deneme reddedilir ve depo değişmez', () => {
  let f = newFarm();
  let i = soil(f);
  if (i < 0) {
    i = grass(f);
    f = ok(f, { a: 'till', i } as Action).farm;
  }
  const planted = ok(f, { a: 'plant', i, crop: 'bugday' } as Action).farm;
  const later = NOW + CROPS.bugday.mins * MIN * 3;
  const first = ok(planted, { a: 'harvest', i } as Action, later);
  const again = act(first.farm, { a: 'harvest', i } as Action, later);
  assert.equal(typeof again, 'string');
  // İki partner aynı eski kayıttan aynı anda toplasa bile sunucu işlemi ikincisini güncel kayıtla dener: tarla artık boştur.
  assert.equal(first.farm.tiles[i].k, 'soil');
});

test('Denetim: siparişe ayrılan ürün depodan çıkar; "hepsini sat" onu satamaz', () => {
  const base = newFarm();
  const order = { id: 'o1', items: { bugday: 3 }, given: {}, by: [], coins: 50, xp: 5, openAt: NOW - 1000 };
  const f = { ...base, orders: [order], stock: { bugday: 5 } };
  const d = ok(f as never, { a: 'deliver', i: 0, order: 'o1' } as Action);
  assert.equal(d.farm.stock.bugday, 2); // 3'ü siparişe ayrıldı
  assert.equal(d.farm.orders[0].given.bugday, 3);
  const coins = d.farm.coins;
  const sold = ok(d.farm, { a: 'sell', i: 0 } as Action);
  assert.equal(sold.farm.orders[0].given.bugday, 3); // ayrılan ürün yerinde
  assert.ok(sold.farm.coins - coins <= 2 * 5 * 2); // yalnız depodaki 2 buğday satıldı
});

test('Denetim: üretim süresi saatle hesaplanır; uygulama kapalıyken de dolar, erken toplanamaz', () => {
  const now = NOW;
  const prod = [{ id: 'j1', recipe: 'bugdayunu' as never, by: 'u1', at: now, ready: now + 5 * MIN, n: 1 }];
  const f = { ...newFarm(), prod };
  assert.equal(typeof act(f, { a: 'collectProd', i: 0 } as Action, now + 4 * MIN), 'string');
  const r = ok(f, { a: 'collectProd', i: 0 } as Action, now + 3 * 60 * MIN); // saatler sonra açıldı
  assert.equal(r.farm.stock.bugdayunu, 1);
  assert.equal((r.farm.prod ?? []).length, 0);
  assert.equal(typeof act(r.farm, { a: 'collectProd', i: 0 } as Action, now + 3 * 60 * MIN), 'string'); // ikinci kez alınamaz
});

test('Denetim (rastgele): iki partner 60.000 karışık işlem dener; bakiye, depo ve elmas hiç eksiye düşmez, tecrübe azalmaz', () => {
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)];
  const crops = Object.keys(CROPS) as (keyof typeof CROPS)[];
  const recipes = Object.keys(RECIPES);
  const decors = Object.keys(DECOR);
  const builds = Object.keys(BUILDINGS);
  const animals = Object.keys(ANIMALS);
  let f = { ...newFarm(), coins: 5000, xp: 60000, stock: { bugday: 40, egg: 10, milk: 10 } } as ReturnType<typeof newFarm>;
  let now = NOW;
  let done = 0;
  for (let k = 0; k < 60000; k++) {
    now += Math.floor(rnd() * 20 * MIN);
    const i = Math.floor(rnd() * f.tiles.length);
    const n = pick([1, 2, 5, 50, 0, -3, 1e9]);
    const key = pick([...Object.keys(f.stock), 'bugday', 'yok']);
    const job = (f.prod ?? [])[0]?.id ?? 'x';
    const order = pick(f.orders)?.id ?? 'x';
    const a = pick<Record<string, unknown>>([
      { a: 'till', i },
      { a: 'plant', i, crop: pick(crops) },
      { a: 'water', i },
      { a: 'harvest', i },
      { a: 'harvest', i },
      { a: 'collect', i },
      { a: 'pick', i },
      { a: 'gather', i },
      { a: 'feed', i },
      { a: 'sell', i: 0 },
      { a: 'sellOne', i: 0, key, n },
      { a: 'stall', i: 0, key, n },
      { a: 'cook', i, recipe: pick(recipes) },
      { a: 'collectProd', i },
      { a: 'collectProd', i },
      { a: 'rush', i, job },
      { a: 'decor', i, item: pick(decors) },
      { a: 'store', i },
      { a: 'unstore', i, key: pick(decors) },
      { a: 'storeWalls', i },
      { a: 'clearWalls', i },
      { a: 'remove', i },
      { a: 'move', i, from: Math.floor(rnd() * f.tiles.length) },
      { a: 'build', i, item: pick(builds) },
      { a: 'adopt', i, item: pick(animals) },
      { a: 'release', i, idx: 0 },
      { a: 'tree', i, item: 'elma' },
      { a: 'deliver', i: 0, order },
      { a: 'handover', i: 0, order },
      { a: 'skipOrder', i: 0, order },
      { a: 'bigGive', i: 0 },
      { a: 'mkOut', i: 0, key, n },
      { a: 'tool', i: 0, key: 'balta', n },
      { a: 'depotUp', i: 0 },
      { a: 'unlock', i },
      { a: 'pave', i },
      { a: 'flip', i },
    ]);
    let r: ReturnType<typeof applyAction>;
    try {
      r = applyAction(f, a as Action, k % 2 ? 'u1' : 'u2', () => '', 'A', now, null);
    } catch (e) {
      throw new Error(`işlem çöktü: ${JSON.stringify(a)} → ${(e as Error).message}`);
    }
    if (typeof r === 'string') continue;
    done++;
    const g = r.farm;
    const where = JSON.stringify(a);
    assert.ok(Number.isFinite(g.coins) && g.coins >= 0, `altın eksiye düştü: ${g.coins} ← ${where}`);
    assert.ok(g.xp >= f.xp, `tecrübe azaldı ← ${where}`);
    assert.ok((g.gemS ?? 0) <= levelOf(xpOf(g)).level + (g.gemE ?? 0), `elmas eksiye düştü ← ${where}`);
    for (const [sk, sv] of Object.entries(g.stock)) assert.ok(Number.isInteger(sv) && sv >= 0, `depo bozuldu: ${sk}=${sv} ← ${where}`);
    for (const [dk, dv] of Object.entries(g.kept ?? {})) assert.ok((dv ?? 0) >= 0, `süs deposu bozuldu: ${dk}=${dv} ← ${where}`);
    f = g;
  }
  assert.ok(done > 300, `yeterince işlem uygulanmadı: ${done}`);
});

test('Düzenleme geri alma: taşı → geri taşı, depoya kaldır → geri koy, çevir → çevir yerleşimi eski hâline getirir', () => {
  const base = newFarm();
  const free = base.tiles.map((t, i) => (t.k === 'grass' ? i : -1)).filter((i) => i >= 0);
  const [a, b] = free;
  const tiles = base.tiles.slice();
  tiles[a] = { k: 'decor', item: 'lamba' } as never;
  const f = { ...base, tiles };
  const snap = (x: Farm) => JSON.stringify([x.tiles, x.kept ?? {}, x.coins]);
  const moved = ok(f, { a: 'move', i: b, from: a } as Action).farm;
  assert.equal(moved.tiles[b].k, 'decor');
  assert.equal(snap(ok(moved, { a: 'move', i: a, from: b } as Action).farm), snap(f));
  const stored = ok(f, { a: 'store', i: a } as Action).farm;
  assert.equal(stored.tiles[a].k, 'grass');
  const back = ok(stored, { a: 'unstore', i: a, key: 'lamba' } as Action).farm;
  assert.equal(back.tiles[a].k, 'decor');
  assert.equal(back.coins, f.coins);
  const flipped = ok(ok(f, { a: 'flip', i: a } as Action).farm, { a: 'flip', i: a } as Action).farm;
  assert.equal(flipped.tiles[a].k, 'decor');
});

test('Sipariş katkısı kişi başı sayılır; sepete not eklenir', () => {
  const base = newFarm();
  const order = { id: 'o1', items: { bugday: 5 }, given: {}, by: [], coins: 50, xp: 5, openAt: NOW - 1000 };
  let f = { ...base, orders: [order], stock: { bugday: 2 } } as unknown as Farm;
  f = (applyAction(f, { a: 'deliver', i: 0, order: 'o1' } as Action, 'u1', () => '', 'A', NOW, null) as { farm: Farm }).farm;
  f = { ...f, stock: { ...f.stock, bugday: 3 } };
  f = (applyAction(f, { a: 'deliver', i: 0, order: 'o1' } as Action, 'u2', () => '', 'B', NOW, null) as { farm: Farm }).farm;
  assert.deepEqual(f.orders[0].gv, { u1: 2, u2: 3 });
});

test('Düzenleme: ev ve depo döner (taşınınca yön korunur); hepsini depoya kaldır geri alınabilir', () => {
  const base = newFarm();
  const ap = (f: Farm, a: unknown) => (applyAction(f, a as Action, 'u1', () => '', 'A', NOW, null) as { farm: Farm }).farm;
  const house = base.tiles.findIndex((x) => x.k === 'fixed' && x.item === 'house');
  let f = ap(base, { a: 'flip', i: house });
  assert.equal(f.ff?.house, 1);
  assert.deepEqual(f.tiles, base.tiles, 'döndürmek kareleri değiştirmez');
  f = ap(f, { a: 'flip', i: house });
  assert.ok(!f.ff?.house);
  // İki süs koy, hepsini kaldır, aynı yerlere geri koy.
  const grass = base.tiles.map((x, i) => (x.k === 'grass' ? i : -1)).filter((i) => i >= 0);
  const [a, b] = grass;
  const key = Object.keys(DECOR).find((k) => !DECOR[k as keyof typeof DECOR].station && !DECOR[k as keyof typeof DECOR].wall)!;
  f = { ...base, tiles: base.tiles.map((x, i) => (i === a || i === b ? ({ k: 'decor', item: key } as Farm['tiles'][number]) : x)) };
  const coins = f.coins;
  const stored = ap(f, { a: 'storeAll', i: 0 });
  assert.ok((stored.kept?.[key as keyof typeof DECOR] ?? 0) >= 2);
  assert.equal(stored.tiles[a].k, 'grass');
  let back = ap(stored, { a: 'unstore', i: a, key });
  back = ap(back, { a: 'unstore', i: b, key });
  assert.deepEqual([back.tiles[a], back.tiles[b]], [f.tiles[a], f.tiles[b]]);
  assert.equal(back.coins, coins, 'kaldırıp geri koymak altın harcamaz');
});

test('Hepsini depoya: tarla, ekin, patika da kalkar; eski yerine aynı durumla döner', () => {
  const base = newFarm();
  const ap = (f: Farm, a: unknown, at = NOW) => (applyAction(f, a as Action, 'u1', () => '', 'A', at, null) as { farm: Farm }).farm;
  const grass = base.tiles.map((x, i) => (x.k === 'grass' ? i : -1)).filter((i) => i >= 0);
  const [a, b, c, d] = grass;
  let f = ap(ap(ap({ ...base, coins: 9999 } as Farm, { a: 'till', i: a }), { a: 'till', i: b }), { a: 'pave', i: c });
  f = ap(f, { a: 'plant', i: a, crop: 'bugday' });
  const crop = f.tiles[a];
  const coins = f.coins;
  const all = ap(f, { a: 'storeAll', i: 0 });
  assert.ok(!all.tiles.some((x) => x.k === 'soil' || x.k === 'crop' || x.k === 'tree' || x.k === 'building'));
  assert.ok(
    all.tiles.some((x) => x.k === 'fixed'),
    'ev ve depo yerinde kalır',
  );
  assert.ok((all.box ?? []).length >= 3);
  // Tek tek: ekili tarla başka kareye, süresi aynı
  const one = ap(all, { a: 'unbox', i: d, g: 'crop:bugday' });
  assert.deepEqual(one.tiles[d], crop);
  // Hepsi eski yerine
  const back = ap(all, { a: 'unboxAll', i: 0 });
  assert.deepEqual([back.tiles[a], back.tiles[b], back.tiles[c]], [f.tiles[a], f.tiles[b], f.tiles[c]]);
  assert.equal((back.box ?? []).length, 0);
  assert.equal(back.coins, coins);
  // Tek parça kaldır / geri koy
  const s1 = ap(f, { a: 'store', i: b });
  assert.equal(s1.tiles[b].k, 'grass');
  assert.equal(ap(s1, { a: 'unbox', i: b, g: 'soil' }).tiles[b].k, 'soil');
});

// ---- Uzun ömür: 3 yıl oynamış, her şeyi açmış çiftin çiftliği güncellemelerde bozulmamalı ----
function fullFarm(): Farm {
  const base = newFarm();
  const crops = Object.keys(CROPS) as (keyof typeof CROPS)[];
  const trees = Object.keys(TREES);
  const decor = Object.keys(DECOR);
  const builds = Object.keys(BUILDINGS);
  let k = 0;
  const tiles = base.tiles.map((t): Farm['tiles'][number] => {
    if (t.k === 'fixed') return t;
    k++;
    const m = k % 9;
    if (m < 4) {
      const crop = crops[k % crops.length];
      return { k: 'crop', crop, at: NOW - 1000, ready: NOW - 1000 + CROPS[crop].mins * MIN, by: 'u1' } as Farm['tiles'][number];
    }
    if (m === 4) return { k: 'tree', item: trees[k % trees.length], at: NOW } as Farm['tiles'][number];
    if (m === 5)
      return {
        k: 'building',
        item: builds[k % builds.length],
        res: [
          { id: 'tavuk', fed: NOW, n: 0 },
          { id: 'tavuk', fed: null, n: 0 },
        ],
      } as unknown as Farm['tiles'][number];
    if (m === 6) return { k: 'path' };
    return { k: 'decor', item: decor[k % decor.length], fl: 1 } as Farm['tiles'][number];
  });
  const stock = Object.fromEntries([...crops, ...trees].map((c) => [c, 999]));
  return {
    ...base,
    tiles,
    stock,
    coins: 25_000_000,
    xp: 4_000_000,
    harvests: 90_000,
    kept: Object.fromEntries(decor.map((d) => [d, 40])),
    box: tiles.slice(0, 120).map((t, i) => ({ t, from: i })),
    log: Array.from({ length: 14 }, (_, i) => ({ by: 'u1', text: 'A bir şey yaptı '.repeat(4), at: NOW - i })),
  } as Farm;
}

test('Uzun ömür: tamamen dolu çiftlik tek kayda rahat sığar (Firestore sınırı 1 MB)', () => {
  const kb = Math.round(JSON.stringify(farmWrite(fullFarm())).length / 1024);
  console.log(`    dolu çiftlik kaydı: ${kb} KB`);
  assert.ok(kb < 500, `dolu çiftlik ${kb} KB; 500 KB üstü riskli`);
});

test('Uzun ömür: dolu çiftlik okunup yazılınca hiçbir kare, stok ya da altın değişmez', () => {
  const f = fullFarm();
  const back = farmOf({ farm5: farmWrite(f).farm5 } as never);
  assert.deepEqual(back.tiles, f.tiles);
  assert.deepEqual(back.stock, f.stock);
  assert.equal(back.coins, f.coins);
  assert.equal(back.xp, f.xp);
  assert.deepEqual(back.kept, f.kept);
  assert.deepEqual(back.box, f.box);
});

test('Uzun ömür: bu sürümün tanımadığı (ileride eklenecek) alanlar okuma, işlem ve yazmada korunur', () => {
  // Partnerin telefonu eski sürümde kalırsa, yeni sürümün yazdığı alanları silmemeli.
  const f = { ...fullFarm(), gelecek: { sezon: 7, rozetler: ['a', 'b'] } } as Farm & { gelecek: unknown };
  f.tiles = f.tiles.map((t, i) => (i === 5 && t.k !== 'fixed' ? ({ ...t, yeniAlan: 3 } as never) : t));
  const read = farmOf({ farm5: farmWrite(f).farm5 } as never) as Farm & { gelecek?: unknown };
  assert.deepEqual(read.gelecek, f.gelecek, 'okurken korunur');
  const grassless = read.tiles.findIndex((t) => t.k === 'path');
  const r = applyAction(read, { a: 'rename', i: 0, name: 'Yeni Ad' } as Action, 'u1', () => '', 'A', NOW, null);
  assert.ok(typeof r !== 'string', String(r));
  const after = (r as { farm: Farm }).farm as Farm & { gelecek?: unknown };
  assert.deepEqual(after.gelecek, f.gelecek, 'işlemden sonra korunur');
  const written = farmWrite(after).farm5 as unknown as { gelecek?: unknown; tiles: Record<string, unknown>[] };
  assert.deepEqual(written.gelecek, f.gelecek, 'yazarken korunur');
  if (f.tiles[5].k !== 'fixed') assert.equal(written.tiles[5].yeniAlan, 3, 'karedeki bilinmeyen alan korunur');
  assert.ok(grassless >= 0);
});

test('Uzun ömür: arazi büyütülürken (22x22 → 28x28) dolu çiftliğin her parçası aynı sayıda kalır', () => {
  const full = fullFarm();
  const old = 22;
  const tiles = full.tiles.slice(0, old * old).map((t) => (t.k === 'fixed' ? ({ k: 'grass' } as Farm['tiles'][number]) : t));
  // ev ve depo eski arazide de vardır
  [0, 1, old, old + 1].forEach((i) => (tiles[i] = { k: 'fixed', item: 'house' } as Farm['tiles'][number]));
  [3, 4, old + 3, old + 4].forEach((i) => (tiles[i] = { k: 'fixed', item: 'barn' } as Farm['tiles'][number]));
  const count = (ts: Farm['tiles']) => {
    const c: Record<string, number> = {};
    ts.forEach((t) => {
      if (t.k === 'grass' || t.k === 'locked' || t.k === 'wild') return;
      const key = `${t.k}:${'item' in t ? t.item : 'crop' in t ? t.crop : ''}`;
      c[key] = (c[key] ?? 0) + 1;
    });
    return c;
  };
  const grown = farmOf({ farm4: { ...full, v: 4, tiles } } as never);
  assert.equal(grown.tiles.length, 28 * 28);
  assert.deepEqual(count(grown.tiles), count(tiles));
  assert.equal(grown.coins, full.coins);
  assert.deepEqual(grown.stock, full.stock);
});

test('Kış Şenliği takvimi: günde bir kutu, sırayla; son kutu birlikte; toplam 6.000 altın, 12 elmas, 4 süs', () => {
  const D = 86400000;
  const t0 = FEST.from + 3600000;
  const ap = (f: Farm, uid: string, at: number, tog = false) =>
    applyAction(f, { a: 'festBox', i: 0, tog } as Action, uid, () => '', 'A', at, null);
  let f = newFarm();
  const coins0 = f.coins;
  assert.equal(typeof ap(f, 'u1', FEST.from - D), 'string', 'şenlikten önce açılmaz');
  f = (ap(f, 'u1', t0) as { farm: Farm }).farm;
  assert.equal(typeof ap(f, 'u2', t0 + 3600000), 'string', 'aynı gün ikinci kutu açılmaz');
  assert.equal(typeof ap(f, 'u1', t0 + D), 'string', 'ertesi gün sıra partnerde');
  assert.notEqual(typeof ap(f, 'u1', t0 + 2 * D), 'string', 'partner bir gün açmazsa diğeri açabilir');
  let who = 'u2';
  for (let k = 1; k < FEST_BOXES.length - 1; k++) {
    f = (ap(f, who, t0 + k * D) as { farm: Farm }).farm;
    who = who === 'u1' ? 'u2' : 'u1';
  }
  const lastAt = t0 + (FEST_BOXES.length - 1) * D;
  assert.equal(typeof ap(f, who, lastAt, false), 'string', 'son kutu tek başına açılmaz');
  f = (ap(f, who, lastAt, true) as { farm: Farm }).farm;
  assert.equal(f.fest?.n, 12);
  assert.equal(f.coins - coins0, 6000);
  assert.equal(f.gemE ?? 0, 12);
  assert.equal(
    Object.values(f.kept ?? {}).reduce((x: number, n) => x + (n ?? 0), 0),
    4,
  );
  assert.equal(f.kept?.k_agac, 1);
  assert.equal(typeof ap(f, 'u1', lastAt + D, true), 'string', 'bitince yeniden açılmaz');
  // şenlik süsü dönem dışında satılmaz, sahip olunan depodan konur
  const g = f.tiles.findIndex((x) => x.k === 'grass');
  assert.equal(
    typeof applyAction({ ...f, coins: 99999 }, { a: 'decor', i: g, item: 'k_kizak' } as Action, 'u1', () => '', 'A', FEST.to + D, null),
    'string',
  );
  assert.notEqual(
    typeof applyAction(f, { a: 'unstore', i: g, key: 'k_agac' } as Action, 'u1', () => '', 'A', FEST.to + 400 * D, null),
    'string',
  );
});

test('Şenlik süsleri: bir kez gelir, yalnız boş çimene konur, taşınır, satılmaz; takvim kutusu bunu silmez', () => {
  const t0 = FEST.from + 3600000;
  const f0 = newFarm();
  const r = ok(f0, { a: 'festKit', i: 0 } as Action, t0);
  const f = r.farm;
  let placed = 0;
  f.tiles.forEach((t, i) => {
    if (t.k === 'decor' && DECOR[t.item].fest && !(f0.tiles[i].k === 'decor')) {
      assert.equal(f0.tiles[i].k, 'grass', 'süs yalnız boş çimene konur');
      placed++;
    } else if (!(t.k === 'decor' && DECOR[t.item].fest)) assert.deepEqual(t, f0.tiles[i], 'mevcut kareler değişmez');
  });
  const kept = Object.values(f.kept ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  assert.equal(placed + kept, FEST_KIT.length);
  assert.ok(placed > 0);
  assert.equal(f.coins, f0.coins);
  assert.equal(typeof act(f, { a: 'festKit', i: 0 } as Action, t0), 'string', 'ikinci kez verilmez');
  const at = f.tiles.findIndex((t) => t.k === 'decor' && !!DECOR[t.item].fest);
  assert.equal(typeof act(f, { a: 'remove', i: at } as Action, t0), 'string', 'şenlik süsü satılmaz');
  const to = f.tiles.findIndex((t, i) => t.k === 'grass' && i !== at);
  assert.equal(ok(f, { a: 'move', from: at, i: to } as Action, t0).farm.tiles[to].k, 'decor', 'taşınır');
  const g = ok(f, { a: 'festBox', i: 0 } as Action, t0).farm;
  assert.equal(g.fest?.kit, 1);
  assert.equal(typeof act(newFarm(), { a: 'festKit', i: 0 } as Action, FEST.to + 86400000), 'string', 'şenlik dışında verilmez');
});

test('Rozet ve ustalık: eşik dolmadan alınmaz, bir kez alınır, ödül doğru; sayaçlar hasatla artar', () => {
  let f = newFarm();
  assert.equal(typeof act(f, { a: 'badge', i: 0, fam: 'hasat' } as Action), 'string');
  f = { ...f, harvests: 260 };
  const c0 = f.coins;
  f = ok(f, { a: 'badge', i: 0, fam: 'hasat' } as Action).farm;
  f = ok(f, { a: 'badge', i: 0, fam: 'hasat' } as Action).farm;
  assert.equal(f.coins, c0 + BADGE_REWARD[0].coins + BADGE_REWARD[1].coins);
  assert.equal(f.bdg?.hasat, 2);
  assert.equal(typeof act(f, { a: 'badge', i: 0, fam: 'hasat' } as Action), 'string', 'altın rozet için 1.000 gerek');
  // ustalık
  assert.equal(typeof act(f, { a: 'master', i: 0, key: 'bugday' } as Action), 'string');
  f = { ...f, hv: { bugday: MASTER_AT[2] } };
  const gems0 = gemsOf(f);
  const c1 = f.coins;
  for (let k = 0; k < 3; k++) f = ok(f, { a: 'master', i: 0, key: 'bugday' } as Action).farm;
  assert.equal(f.coins, c1 + 400);
  assert.equal(gemsOf(f), gems0 + 1);
  assert.equal(typeof act(f, { a: 'master', i: 0, key: 'bugday' } as Action), 'string', 'üç yıldızdan fazlası yok');
  // hasat sayacı
  let h = newFarm();
  const i = soil(h);
  h = ok(h, { a: 'plant', i, crop: 'bugday' }).farm;
  h = ok(h, { a: 'harvest', i } as Action, NOW + CROPS.bugday.mins * 60000 * 2).farm;
  assert.equal(h.hv?.bugday, 1);
});

test('İngilizce adlar: her ürün, süs, bina, ağaç ve hayvanın karşılığı var', () => {
  const miss = (tr: Record<string, unknown>, en: Record<string, string>) => Object.keys(tr).filter((k) => !en[k]);
  assert.deepEqual(miss(PRODUCT_NAME, PRODUCT_NAME_EN), [], 'PRODUCT_NAME_EN eksik');
  assert.deepEqual(miss(DECOR, DECOR_NAME_EN), [], 'DECOR_NAME_EN eksik');
  assert.deepEqual(miss(BUILDINGS, BUILDING_NAME_EN), [], 'BUILDING_NAME_EN eksik');
  assert.deepEqual(miss(TREES, TREE_NAME_EN), [], 'TREE_NAME_EN eksik');
  assert.deepEqual(miss(ANIMALS, ANIMAL_NAME_EN), [], 'ANIMAL_NAME_EN eksik');
});

console.log(process.exitCode ? 'Bazı testler geçmedi.' : `${passed} test geçti.`);
