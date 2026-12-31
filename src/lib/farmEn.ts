import type { Lang } from './i18n';

// Çiftliğin İngilizce adları. Yalnız ekranda kullanılır: kayıtlara, çiftlik günlüğüne ve tablolara (CROPS, RECIPES, DECOR…)
// Türkçe ad yazılmaya devam eder; kimlikler değişmez. Burada adı olmayan (yeni eklenmiş) bir şey Türkçe adıyla görünür.

// Ekinler, hayvan ürünleri, meyveler ve tarifler (PRODUCT_NAME ile aynı anahtarlar).
export const PRODUCT_NAME_EN: Record<string, string> = {
  bugday: 'Wheat',
  havuc: 'Carrot',
  domates: 'Tomato',
  misir: 'Corn',
  gul: 'Love rose',
  cilek: 'Strawberry',
  aycicegi: 'Sunflower',
  kabak: 'Pumpkin',
  pamuk: 'Cotton',
  patates: 'Potato',
  sogan: 'Onion',
  kavun: 'Melon',
  karpuz: 'Watermelon',
  sekerkamisi: 'Sugarcane',
  yulaf: 'Oats',
  kahve: 'Coffee',
  nane: 'Mint',
  lale: 'Tulip',
  lavanta: 'Lavender',
  vanilya: 'Vanilla',
  egg: 'Egg',
  wool: 'Wool',
  milk: 'Milk',
  honey: 'Honey',
  gmilk: 'Goat milk',
  elma: 'Apple',
  kiraz: 'Cherry',
  armut: 'Pear',
  zeytin: 'Olive',
  avokado: 'Avocado',
  kakao: 'Cocoa',
  limon: 'Lemon',
  hcevizi: 'Coconut',
  findik: 'Hazelnut',
  bugdayunu: 'Wheat flour',
  misirunu: 'Cornmeal',
  ekmek: 'Bread',
  misirekmegi: 'Cornbread',
  aycicekyagi: 'Sunflower oil',
  zeytinyagi: 'Olive oil',
  avokadoyagi: 'Avocado oil',
  omlet: 'Omelette',
  peynir: 'Cheese',
  tereyagi: 'Butter',
  atki: 'Scarf',
  kazak: 'Sweater',
  kek: 'Cake',
  recel: 'Strawberry jam',
  ballisut: 'Honey milk',
  kumas: 'Fabric',
  canta: 'Bag',
  kurabiye: 'Cookies',
  patomlet: 'Potato omelette',
  pure: 'Mashed potatoes',
  menemen: 'Menemen',
  tursu: 'Pickles',
  kavunsuyu: 'Melon juice',
  kavuntatli: 'Melon dessert',
  karpuzsuyu: 'Watermelon juice',
  meyvetabagi: 'Fruit platter',
  yaspasta: 'Layer cake',
  pikniksepeti: 'Picnic basket',
  kirazrecel: 'Cherry jam',
  elmasuyu: 'Apple juice',
  yogurt: 'Yogurt',
  seker: 'Sugar',
  karamel: 'Caramel',
  havuckek: 'Carrot cake',
  elmarecel: 'Apple jam',
  yastik: 'Pillow',
  patkizartma: 'French fries',
  battaniye: 'Blanket',
  misiryagi: 'Corn oil',
  kabakturta: 'Pumpkin pie',
  karisiksu: 'Mixed fruit juice',
  meyveturta: 'Fruit tart',
  kabakyagi: 'Pumpkin seed oil',
  kavunrecel: 'Melon jam',
  lalebuketi: 'Tulip bouquet',
  gulbuketi: 'Rose bouquet',
  lavantademeti: 'Lavender bunch',
  karisikbuket: 'Mixed bouquet',
  cicektaci: 'Flower crown',
  patlamismisir: 'Popcorn',
  findikkremasi: 'Hazelnut spread',
  findikcikolata: 'Hazelnut chocolate',
  sicakcikolata: 'Hot chocolate',
  vazobuket: 'Vase bouquet',
  vanilyadondurma: 'Vanilla ice cream',
  beyazcikolata: 'White chocolate',
  makaron: 'Macarons',
  lolipop: 'Lollipop',
  pamukseker: 'Cotton candy',
  armutrecel: 'Pear jam',
  krema: 'Cream',
  cilekdondurma: 'Strawberry ice cream',
  cikolatadondurma: 'Chocolate ice cream',
  limonsorbe: 'Lemon sorbet',
  sutlucikolata: 'Milk chocolate',
  cilekcikolata: 'Strawberry chocolate',
  yulafezmesi: 'Oatmeal',
  granola: 'Granola',
  filtrekahve: 'Filter coffee',
  latte: 'Latte',
  mocha: 'Mocha',
  limonata: 'Lemonade',
  limonmarmelat: 'Lemon marmalade',
  nanecayi: 'Mint tea',
  nanelimonata: 'Mint lemonade',
  kecipeyniri: 'Goat cheese',
  hceviziyagi: 'Coconut oil',
  sevgilikutusu: 'Sweetheart box',
};

// Süsler ve atölyeler (DECOR ile aynı anahtarlar).
export const DECOR_NAME_EN: Record<string, string> = {
  k_agac: 'Christmas tree',
  k_kardanadam: 'Snowman',
  k_hediye: 'Gift pile',
  k_kizak: 'Sled',
  k_tezgah: 'Hot chocolate stand',
  k_lamba: 'Garland lamp',
  k_kemer: 'Light arch',
  k_cam: 'Snowy pine',
  cicek: 'Flower bed',
  mandira: 'Dairy',
  atolye: 'Sewing workshop',
  konserve: 'Jam workshop',
  asci: "Chef's kitchen",
  cit: 'Fence',
  duvar: 'Stone wall',
  citc: 'Flower fence',
  duvarc: 'Flower wall',
  saman: 'Hay bale',
  agac: 'Tree',
  bank: 'Bench',
  kuyu: 'Well',
  cesme: 'Fountain',
  posta: 'Mailbox',
  lamba: 'Street lamp',
  kopru: 'Bridge',
  golet: 'Pond',
  salincak: 'Swing',
  cardak: 'Pergola',
  gulcali: 'Rose bush',
  lavanta: 'Lavender bed',
  kusevi: 'Birdhouse',
  cam: 'Pine tree',
  kusbanyo: 'Bird bath',
  korkuluk: 'Scarecrow',
  elarabasi: 'Flower wheelbarrow',
  kulube: 'Doghouse',
  piknikmasa: 'Picnic table',
  sogut: 'Willow tree',
  kampatesi: 'Campfire',
  hamak: 'Hammock',
  kalpcali: 'Heart bush',
  kemer: 'Flower arch',
  traktor: 'Tractor',
  kalpheykel: 'Heart statue',
  piknikortu: 'Picnic blanket',
  cicekbahce: 'Flower garden',
  iskele: 'Wooden pier',
  sera: 'Greenhouse',
  degirmen: 'Flour mill',
  firin: 'Bakery',
  yag: 'Oil press',
  meyvesuyu: 'Juice workshop',
  tatli: 'Dessert workshop',
  cikolataci: 'Chocolatier',
  cicekci: 'Florist',
  sekerci: 'Sugar mill',
  dondurmaci: 'Ice cream shop',
  kahveci: 'Coffee shop',
};

export const BUILDING_NAME_EN: Record<string, string> = {
  kumes: 'Chicken coop',
  agil: 'Sheep pen',
  inekahiri: 'Cow barn',
  keciagili: 'Goat pen',
  kovan: 'Beehives',
};

export const TREE_NAME_EN: Record<string, string> = {
  elma: 'Apple tree',
  kiraz: 'Cherry tree',
  armut: 'Pear tree',
  zeytin: 'Olive tree',
  avokado: 'Avocado tree',
  kakao: 'Cocoa tree',
  limon: 'Lemon tree',
  hcevizi: 'Coconut tree',
  findik: 'Hazelnut tree',
};

export const ANIMAL_NAME_EN: Record<string, string> = {
  tavuk: 'Chicken',
  koyun: 'Sheep',
  inek: 'Cow',
  ari: 'Beehive',
  keci: 'Goat',
};

export const TOOL_NAME_EN: Record<string, string> = {
  balta: 'Axe',
  kazma: 'Pickaxe',
};

// Dile göre ad: İngilizcede karşılığı yoksa Türkçe ad (ya da kimlik) görünür.
const byLang = (en: Record<string, string>) => (lang: Lang, k: string, tr: string | undefined) =>
  (lang === 'en' ? en[k] : undefined) ?? tr ?? k;
export const productNameL = byLang(PRODUCT_NAME_EN);
export const decorNameL = byLang(DECOR_NAME_EN);
export const buildingNameL = byLang(BUILDING_NAME_EN);
export const treeNameL = byLang(TREE_NAME_EN);
export const animalNameL = byLang(ANIMAL_NAME_EN);
export const toolNameL = byLang(TOOL_NAME_EN);

// Küçük harf (cümle içinde): Türkçede İ/ı kuralıyla.
export const lowerL = (lang: Lang, s: string) => (lang === 'en' ? s.toLowerCase() : s.toLocaleLowerCase('tr-TR'));

// Kalan süre: "2 sa 15 dk" / "2 h 15 min".
export function timeLeftL(lang: Lang, ms: number) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  const [h, mn] = lang === 'en' ? ['h', 'min'] : ['sa', 'dk'];
  if (m >= 60) return `${Math.floor(m / 60)} ${h}${m % 60 ? ` ${m % 60} ${mn}` : ''}`;
  return `${m} ${mn}`;
}

// Saat: "14:30" (İngilizcede de 24 saat; uygulamanın geri kalanıyla aynı görünür).
export const clockL = (lang: Lang, ms: number) =>
  new Date(ms).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'tr-TR', { hour: '2-digit', minute: '2-digit' });
