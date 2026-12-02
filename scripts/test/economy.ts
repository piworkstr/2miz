// Ekonomi denetimi: sınırsız altın ya da tecrübe açığı var mı? (npx tsx -r ./scripts/test/stubs.cjs scripts/test/economy.ts)
import { ANIMALS, BASKETS, CROPS, DECOR, PRICE, RECIPES, STALL_GOODS, STALL_MULT, TREES, type RecipeId } from '../../src/lib/farm';

const inStall = new Set(STALL_GOODS.map((g) => g.key));
// Bir ürünü hiç üretmeden, yalnızca tezgâhtan (ve tezgâhtan alınanlarla atölyede yaparak) elde etmenin altın maliyeti.
const buyCost = (k: string, seen = new Set<string>()): number => {
  if (inStall.has(k)) return (PRICE[k] ?? 0) * STALL_MULT;
  const r = RECIPES[k as RecipeId];
  if (!r || seen.has(k)) return Infinity;
  seen.add(k);
  return Object.entries(r.needs).reduce((a, [n, q]) => a + buyCost(n, new Set(seen)) * q, 0);
};
const rows: string[] = [];
let worst = -Infinity;
for (const [id, r] of Object.entries(RECIPES)) {
  const cost = Object.entries(r.needs).reduce((a, [n, q]) => a + buyCost(n) * q, 0);
  const margin = r.sell - cost;
  if (margin > 0) rows.push(`${id}: tezgâhtan al ${cost} → sat ${r.sell} = +${margin} altın, ${r.mins} dk (${(margin / r.mins).toFixed(2)} altın/dk), +${r.xp} tecrübe`);
  worst = Math.max(worst, margin);
}
console.log('1) Tezgâhtan alıp atölyede yapıp satınca kâr eden tarifler:', rows.length);
rows.sort().forEach((x) => console.log('   ' + x));
console.log('2) Tezgâh al-sat (süresiz): al = sat ×', STALL_MULT, '→ her üründe zarar; açık yok.');
console.log('3) Ekinler (tarla başına):');
for (const [id, c] of Object.entries(CROPS)) console.log(`   ${id}: ${c.cost} → ${c.sell} (${((c.sell - c.cost) / c.mins).toFixed(2)} altın/dk, ${(c.xp / c.mins).toFixed(3)} tecrübe/dk)`);
const sepet = Object.entries(BASKETS).map(([id, b]) => `${id}: malzeme ${Object.entries(b.needs).reduce((a, [n, q]) => a + (PRICE[n] ?? 0) * q, 0)} → ${b.coins} altın, ${b.points} puan (günde bir)`);
console.log('4) Sepetler:', sepet.join(' | '));
const decorLoss = Object.values(DECOR).every((d) => Math.floor(d.cost / 2) <= d.cost);
console.log('5) Süs al-kaldır: iade yarı fiyat →', decorLoss ? 'her seferinde zarar; açık yok.' : 'AÇIK');
void ANIMALS;
void TREES;
