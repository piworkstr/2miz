import { EN_ACTS, EN_PLAN_NAMES, EN_QUESTIONS } from './datePlanEn';
import type { Lang } from './i18n';
import type { PartnerCat } from './perks';

// Date planlayıcı: bütçe, tür ve süreye göre adım adım bir program kurar. Sunucu ve yapay zekâ yok;
// adımlar aşağıdaki hazır havuzdan, toplam bütçeyi aşmayacak biçimde seçilir. Fiyatlar iki kişi için yaklaşık tutardır.
export type DateType = 'romantik' | 'eglenceli' | 'macera' | 'sakin';
export type DateDur = 'short' | 'half' | 'full';
export const DATE_TYPES: Record<DateType, { label: string; en: string; icon: string }> = {
  romantik: { label: 'Romantik', en: 'Romantic', icon: 'heart' },
  eglenceli: { label: 'Eğlenceli', en: 'Fun', icon: 'happy' },
  macera: { label: 'Macera', en: 'Adventure', icon: 'compass' },
  sakin: { label: 'Sakin', en: 'Chill', icon: 'leaf' },
};
export const DATE_DURS: Record<DateDur, { label: string; en: string; mins: number; start: number; steps: [number, number] }> = {
  short: { label: '1-2 saat', en: '1-2 hours', mins: 110, start: 18 * 60, steps: [4, 4] },
  half: { label: 'Yarım gün', en: 'Half day', mins: 240, start: 14 * 60, steps: [5, 6] },
  full: { label: 'Tam gün', en: 'Full day', mins: 480, start: 10 * 60 + 30, steps: [8, 9] },
};
export const typeLabel = (type: DateType, lang: Lang = 'tr') => (lang === 'en' ? DATE_TYPES[type].en : DATE_TYPES[type].label);
export const durLabel = (dur: DateDur, lang: Lang = 'tr') => (lang === 'en' ? DATE_DURS[dur].en : DATE_DURS[dur].label);
export const BUDGETS = [500, 1000, 2000];

type Slot = 'start' | 'mid' | 'end';
type Act = {
  id: string;
  name: string;
  mins: number;
  cost: number;
  types: DateType[];
  slot: Slot[];
  cat?: PartnerCat; // anlaşmalı mekan türü (varsa kampanyası adımın altında görünür)
  kind?: 'question' | 'photo';
  long?: true; // yalnız yarım gün ve tam günde
  morn?: true; // sabah işi: yalnız tam günde (10:30 başlar)
  eve?: true; // akşam işi: yarım günde (14:00-18:00) çıkmaz
  warm?: true; // sıcak hava işi: kasım-mart arasında çıkmaz
};
// Yaşa göre uygunluk: [en az, en çok]. Çiftin yaş ortalaması aralığın dışındaysa o etkinlik geri plana düşer
// (tamamen yasaklanmaz; seçenek azsa yine çıkabilir). Listede olmayan etkinlik her yaşa uygundur.
const AGE: Record<string, [number, number]> = {
  milkshake: [0, 30],
  atari: [0, 32],
  trambolin: [0, 32],
  fotoavi: [0, 35],
  cesaret: [0, 35],
  vitrin: [0, 35],
  dans: [0, 40],
  scooter: [0, 38],
  paten: [0, 38],
  karaoke: [0, 42],
  lazer: [0, 40],
  kacis: [0, 45],
  macerapark: [0, 42],
  tirmanis: [0, 42],
  gokart: [0, 45],
  atv: [0, 48],
  durum: [0, 40],
  ziplama: [0, 38],
  basket: [0, 40],
  yuksekip: [0, 42],
  burger: [0, 40],
  aksan: [0, 40],
  meze: [25, 99],
  okey: [25, 99],
  lunapark: [0, 40],
  filmafisi: [0, 38],
  vr: [0, 42],
  hizlisoru: [0, 40],
  spa: [26, 99],
  sikyemek: [24, 99],
  sahaf: [27, 99],
  corba: [27, 99],
  pazar: [27, 99],
  cay: [24, 99],
  yemekkursu: [24, 99],
};
const ageOff = (id: string, age?: number) => {
  const g = AGE[id];
  return age && g ? age < g[0] || age > g[1] : false;
};
// Doğum tarihlerinden çiftin yaş ortalaması (biri girilmemişse diğeri; ikisi de yoksa undefined).
export function coupleAge(births: (string | undefined | null)[], now: number = Date.now()): number | undefined {
  const ages = births
    .map((b) => (b && /^\d{4}-\d{2}-\d{2}$/.test(b) ? (now - new Date(`${b}T00:00:00`).getTime()) / (365.25 * 86400000) : NaN))
    .filter((a) => a > 10 && a < 100);
  return ages.length ? Math.round(ages.reduce((x, y) => x + y, 0) / ages.length) : undefined;
}
const R: DateType = 'romantik';
const E: DateType = 'eglenceli';
const M: DateType = 'macera';
const S: DateType = 'sakin';

// Her etkinlik yalnızca gerçekten o türe ait olduğu türlerle etiketlenir: "macera" seçilince kahve ya da tatlı çıkmaz.
const POOL: Act[] = [
  // --- başlangıç ---
  { id: 'kahve', name: 'Kahve içmek', mins: 45, cost: 300, types: [R, S], slot: ['start', 'mid'], cat: 'kafe' },
  { id: 'cay', name: 'Çay bahçesinde çay ve simit', mins: 40, cost: 150, types: [S, R], slot: ['start', 'mid'] },
  {
    id: 'kahvalti',
    name: 'Uzun bir kahvaltı',
    mins: 90,
    cost: 900,
    types: [R, S],
    slot: ['start'],
    cat: 'restoran',
    long: true,
    morn: true,
  },
  {
    id: 'evkahvalti',
    name: 'Evde birlikte kahvaltı hazırlamak',
    mins: 75,
    cost: 250,
    types: [S, R],
    slot: ['start'],
    long: true,
    morn: true,
  },
  { id: 'firin', name: 'Fırından sıcak poğaça alıp parkta yemek', mins: 35, cost: 150, types: [S, E], slot: ['start'], morn: true },
  { id: 'termos', name: 'Termosa çay koyup yola çıkmak', mins: 20, cost: 50, types: [M], slot: ['start'], morn: true },
  { id: 'rastgele', name: 'Haritada rastgele bir nokta seçip oraya gitmek', mins: 35, cost: 100, types: [M], slot: ['start'] },
  {
    id: 'sondurak',
    name: 'İlk gelen otobüse binip bilmediğiniz bir durakta inmek',
    mins: 40,
    cost: 60,
    types: [M],
    slot: ['start', 'mid'],
  },
  { id: 'scooter', name: 'Scooter kiralayıp tur atmak', mins: 40, cost: 300, types: [M, E], slot: ['start', 'mid'], warm: true },
  { id: 'yazitura', name: 'Yazı turayla yön seçip yürümeye başlamak', mins: 20, cost: 0, types: [E, M], slot: ['start'] },
  { id: 'atistirma', name: 'Markette birbirinize sürpriz atıştırmalık seçmek', mins: 25, cost: 200, types: [E], slot: ['start'] },
  { id: 'milkshake', name: 'Milkshake ya da bubble tea içmek', mins: 30, cost: 350, types: [E], slot: ['start', 'mid'], cat: 'kafe' },
  // --- orta: romantik ve sakin ---
  { id: 'sahil', name: 'Sahilde yürüyüş', mins: 60, cost: 0, types: [R, S], slot: ['mid', 'start'] },
  { id: 'park', name: 'Parkta el ele yürüyüş', mins: 45, cost: 0, types: [R, S], slot: ['mid', 'start'] },
  { id: 'kitapci', name: 'Kitapçıda birbirinize kitap seçmek', mins: 40, cost: 0, types: [S, R], slot: ['mid'] },
  { id: 'sahaf', name: 'Sahaf ve antikacı gezmek', mins: 45, cost: 0, types: [S], slot: ['mid'] },
  { id: 'bank', name: 'Bir bankta oturup sohbet etmek', mins: 30, cost: 0, types: [S], slot: ['mid', 'end'] },
  { id: 'calgi', name: 'Sokak müzisyeni dinlemek', mins: 25, cost: 50, types: [R, E], slot: ['mid'] },
  { id: 'manzara', name: 'Şehrin manzara noktasına çıkmak', mins: 50, cost: 0, types: [R, M], slot: ['mid', 'end'] },
  { id: 'liste', name: 'Birlikte bir hayal listesi yazmak', mins: 30, cost: 0, types: [R, S], slot: ['mid'] },
  { id: 'mektup', name: 'Birbirinize kısa bir not yazıp okumak', mins: 25, cost: 0, types: [R], slot: ['mid'] },
  { id: 'calmalistesi', name: 'Ortak bir çalma listesi hazırlamak', mins: 30, cost: 0, types: [S, E], slot: ['mid'] },
  { id: 'muze', name: 'Müze ya da sergi gezmek', mins: 75, cost: 300, types: [S, R], slot: ['mid'] },
  { id: 'vapur', name: 'Vapur ya da tekne turu', mins: 60, cost: 200, types: [R, S, M], slot: ['mid'] },
  { id: 'atolye', name: 'Seramik ya da resim atölyesi', mins: 120, cost: 1500, types: [R, S], slot: ['mid'], long: true },
  { id: 'spa', name: 'Hamam ya da masaj', mins: 90, cost: 2000, types: [S, R], slot: ['mid'], long: true },
  { id: 'piknik', name: 'Marketten alışveriş yapıp piknik', mins: 90, cost: 400, types: [R, S], slot: ['mid'], long: true, warm: true },
  { id: 'cicek', name: 'Çiçekçiden birbirinize bir dal çiçek seçmek', mins: 20, cost: 200, types: [R], slot: ['mid'] },
  { id: 'at', name: 'At binmek', mins: 45, cost: 900, types: [M, R], slot: ['mid'] },
  // --- orta: eğlenceli ---
  { id: 'pazar', name: 'Semt pazarını gezip meyve almak', mins: 45, cost: 150, types: [E, S], slot: ['mid'] },
  { id: 'vitrin', name: 'Çarşıda birbirinize en komik kıyafeti seçmek', mins: 40, cost: 0, types: [E], slot: ['mid'] },
  { id: 'hediye', name: 'Birbirinize küçük bir sürpriz hediye almak', mins: 40, cost: 200, types: [E, R], slot: ['mid'] },
  { id: 'oyun', name: 'Kutu oyunu ya da tavla oynamak', mins: 45, cost: 0, types: [E, S], slot: ['mid'] },
  { id: 'sinema', name: 'Sinemada film izlemek', mins: 130, cost: 600, types: [E, S, R], slot: ['mid', 'end'], cat: 'sinema', long: true },
  { id: 'bowling', name: 'Bowling oynamak', mins: 60, cost: 700, types: [E], slot: ['mid'], cat: 'eglence' },
  { id: 'atari', name: 'Oyun salonunda kapışmak', mins: 45, cost: 400, types: [E], slot: ['mid'], cat: 'eglence' },
  { id: 'bilardo', name: 'Bilardo ya da langırt oynamak', mins: 45, cost: 300, types: [E], slot: ['mid'], cat: 'eglence' },
  { id: 'karaoke', name: 'Karaokede şarkı söylemek', mins: 60, cost: 600, types: [E], slot: ['mid', 'end'], cat: 'eglence', eve: true },
  { id: 'paten', name: 'Buz pateni ya da paten', mins: 60, cost: 600, types: [E, M], slot: ['mid'] },
  { id: 'ucurtma', name: 'Uçurtma uçurmak', mins: 45, cost: 150, types: [E], slot: ['mid'], warm: true },
  { id: 'trambolin', name: 'Trambolin parkında zıplamak', mins: 60, cost: 700, types: [E, M], slot: ['mid'], cat: 'eglence' },
  { id: 'yemekkursu', name: 'Birlikte yemek atölyesi', mins: 150, cost: 2000, types: [R, E], slot: ['mid'], long: true },
  { id: 'tatli', name: 'Tatlı yemek', mins: 40, cost: 350, types: [R, S, E], slot: ['mid', 'end'], cat: 'tatli' },
  { id: 'dondurma', name: 'Dondurma alıp yürümek', mins: 30, cost: 200, types: [E, R, S], slot: ['mid', 'end'], cat: 'tatli', warm: true },
  // --- orta: macera ---
  { id: 'eskisokak', name: 'Eski sokaklarda kaybolmak', mins: 60, cost: 0, types: [M, R], slot: ['mid'] },
  { id: 'kesif', name: 'Haritasız keşif: her köşede yazı turayla yön seçmek', mins: 45, cost: 0, types: [M, E], slot: ['mid'] },
  { id: 'tepe', name: 'Yakındaki bir tepeye tırmanmak', mins: 60, cost: 0, types: [M], slot: ['mid'] },
  { id: 'ilk', name: 'İkinizin de hiç yapmadığı bir şeyi denemek', mins: 45, cost: 300, types: [M], slot: ['mid'] },
  { id: 'bisiklet', name: 'Bisiklet kiralayıp tur atmak', mins: 75, cost: 300, types: [M, E], slot: ['mid'], warm: true },
  { id: 'okculuk', name: 'Okçuluk denemek', mins: 45, cost: 500, types: [M, E], slot: ['mid'] },
  { id: 'kano', name: 'Kano ya da deniz bisikleti', mins: 60, cost: 600, types: [M], slot: ['mid'], warm: true },
  { id: 'tirmanis', name: 'Tırmanış duvarı denemek', mins: 75, cost: 800, types: [M], slot: ['mid'] },
  { id: 'macerapark', name: 'Macera parkında ip parkuru', mins: 90, cost: 800, types: [M], slot: ['mid'] },
  { id: 'lazer', name: 'Lazer tag ya da paintball', mins: 60, cost: 900, types: [M, E], slot: ['mid'], cat: 'eglence' },
  { id: 'kacis', name: 'Kaçış odası', mins: 75, cost: 1200, types: [E, M], slot: ['mid'], cat: 'eglence' },
  { id: 'gokart', name: 'Go-kart yarışı', mins: 45, cost: 1200, types: [M, E], slot: ['mid'], cat: 'eglence' },
  { id: 'atv', name: 'ATV turu', mins: 60, cost: 1500, types: [M], slot: ['mid'] },
  { id: 'doga', name: 'Doğa yürüyüşü', mins: 120, cost: 0, types: [M], slot: ['mid'], long: true },
  { id: 'yenisemt', name: 'Hiç gitmediğiniz bir semti keşfetmek', mins: 90, cost: 150, types: [M], slot: ['mid'], long: true },
  { id: 'yakinkasaba', name: 'Yakın bir kasabaya kısa yolculuk', mins: 150, cost: 500, types: [M, R], slot: ['mid'], long: true },
  { id: 'sokak', name: 'Sokak lezzetleri turu', mins: 60, cost: 500, types: [E, M], slot: ['mid', 'end'] },
  // --- soru ve fotoğraf (her planda birer tane, türe göre) ---
  // --- ek öneriler: her yuvada daha çok seçenek ---
  { id: 'pastane', name: 'Pastanede kruvasan ve kahve', mins: 45, cost: 350, types: [R, S], slot: ['start'], cat: 'kafe' },
  { id: 'salep', name: 'Salep ya da sıcak çikolata içmek', mins: 35, cost: 300, types: [S, R, E], slot: ['start', 'mid'], cat: 'kafe' },
  { id: 'simit', name: 'Simit alıp martılarla paylaşmak', mins: 25, cost: 100, types: [E, S], slot: ['start'] },
  {
    id: 'kahvefal',
    name: 'Türk kahvesi içip birbirinize fal bakmak',
    mins: 40,
    cost: 300,
    types: [E, R, S],
    slot: ['start', 'mid'],
    cat: 'kafe',
  },
  { id: 'metro', name: 'Metroda rastgele bir durakta inmek', mins: 35, cost: 50, types: [M, E], slot: ['start'] },
  { id: 'pusula', name: 'Bir yön seçip 20 dakika dümdüz yürümek', mins: 25, cost: 0, types: [M], slot: ['start'] },
  { id: 'ilkyer', name: 'İlk buluştuğunuz yere gitmek', mins: 45, cost: 0, types: [R], slot: ['mid'] },
  { id: 'dilek', name: 'Birbiriniz için üç dilek yazmak', mins: 20, cost: 0, types: [R], slot: ['mid'] },
  { id: 'gelecekmektup', name: 'Bir yıl sonra açılacak bir mektup yazmak', mins: 30, cost: 0, types: [R, S], slot: ['mid'] },
  { id: 'plak', name: 'Plakçıda birbirinize şarkı dinletmek', mins: 40, cost: 0, types: [S, R], slot: ['mid'] },
  { id: 'botanik', name: 'Botanik bahçesi ya da sera gezmek', mins: 60, cost: 100, types: [S, R], slot: ['mid'] },
  { id: 'akvaryum', name: 'Akvaryum gezmek', mins: 75, cost: 900, types: [S, E, R], slot: ['mid'], cat: 'eglence' },
  { id: 'kutuphane', name: 'Kütüphanede birbirinize bir sayfa okumak', mins: 40, cost: 0, types: [S], slot: ['mid'] },
  { id: 'bulmaca', name: 'Kafede birlikte bulmaca çözmek', mins: 45, cost: 300, types: [S, E], slot: ['mid'], cat: 'kafe' },
  {
    id: 'elisi',
    name: 'Birlikte bir el işi denemek: mum, sabun ya da bileklik',
    mins: 90,
    cost: 700,
    types: [S, R],
    slot: ['mid'],
    long: true,
  },
  { id: 'minigolf', name: 'Mini golf oynamak', mins: 60, cost: 500, types: [E], slot: ['mid'], cat: 'eglence' },
  { id: 'dart', name: 'Dart ya da masa tenisi kapışması', mins: 45, cost: 250, types: [E], slot: ['mid'], cat: 'eglence' },
  { id: 'vr', name: 'Sanal gerçeklik salonunu denemek', mins: 45, cost: 800, types: [E, M], slot: ['mid'], cat: 'eglence' },
  { id: 'lunapark', name: 'Lunaparkta üç oyuncağa binmek', mins: 90, cost: 900, types: [E], slot: ['mid'], cat: 'eglence' },
  { id: 'hediyeyarisi', name: 'Küçük bütçeyle en iyi hediyeyi bulma yarışı', mins: 40, cost: 100, types: [E], slot: ['mid'] },
  { id: 'tadim', name: 'Gözü kapalı tadım oyunu', mins: 30, cost: 200, types: [E], slot: ['mid'] },
  { id: 'karikatur', name: 'Birbirinizin karikatürünü çizmek', mins: 25, cost: 0, types: [E, S], slot: ['mid'] },
  { id: 'bilgiyarisi', name: 'Kafede bilgi yarışması kapışması', mins: 45, cost: 300, types: [E], slot: ['mid'], cat: 'kafe' },
  { id: 'ipucu', name: 'Hazine avı: birbirinize ipucu bırakmak', mins: 60, cost: 0, types: [M, E], slot: ['mid'] },
  { id: 'duvarresmi', name: 'Duvar resimlerinin peşinde tur', mins: 60, cost: 0, types: [M, S], slot: ['mid'] },
  {
    id: 'karsiyaka',
    name: 'Karşı yakaya geçip bilmediğiniz bir sokağa dalmak',
    mins: 90,
    cost: 200,
    types: [M],
    slot: ['mid'],
    long: true,
  },
  { id: 'teraskule', name: 'Bir seyir terasına ya da kuleye çıkmak', mins: 45, cost: 300, types: [M, R], slot: ['mid'] },
  { id: 'tempoluyuruyus', name: 'Tempolu bir yürüyüşle şehri baştan sona geçmek', mins: 50, cost: 0, types: [M], slot: ['mid'] },
  { id: 'yerellezzet', name: 'Yerel bir lezzeti ilk kez denemek', mins: 40, cost: 300, types: [M, E], slot: ['mid'] },
  {
    id: 'ikincie',
    name: 'İkinci el dükkânında birbirinize hazine bulmak',
    mins: 45,
    cost: 200,
    types: [M, E, S],
    slot: ['mid'],
  },
  { id: 'yuruyussoru', name: 'Yürürken birbirinize 5 soru sorun', mins: 30, cost: 0, types: [R, S], slot: ['mid'], kind: 'question' },
  {
    id: 'tahminsoru',
    name: '5 soru: önce birbirinizin cevabını tahmin edin',
    mins: 30,
    cost: 0,
    types: [R, S, E],
    slot: ['mid'],
    kind: 'question',
  },
  { id: 'hizlisoru', name: 'Hızlı soru turu: düşünmeden cevap ver', mins: 20, cost: 0, types: [E, M], slot: ['mid'], kind: 'question' },
  {
    id: 'yolsoru',
    name: 'Yolda 5 soru: cevap vermeyen bir cesaret görevi yapar',
    mins: 30,
    cost: 0,
    types: [M, E],
    slot: ['mid'],
    kind: 'question',
  },
  {
    id: 'aynipoz',
    name: 'Eski bir fotoğrafınızı aynı pozla yeniden çekmek',
    mins: 20,
    cost: 0,
    types: [R, S],
    slot: ['mid'],
    kind: 'photo',
  },
  { id: 'golge', name: 'Gölgelerinizin fotoğrafını çekmek', mins: 15, cost: 0, types: [R, S, M], slot: ['mid'], kind: 'photo' },
  {
    id: 'fotokabin',
    name: 'Fotoğraf kabininde şerit fotoğraf çektirmek',
    mins: 20,
    cost: 200,
    types: [E, R],
    slot: ['mid'],
    kind: 'photo',
  },
  { id: 'filmafisi', name: 'Bir film afişini canlandırıp fotoğraflamak', mins: 25, cost: 0, types: [E], slot: ['mid'], kind: 'photo' },
  { id: 'enyuksek', name: 'Bulduğunuz en yüksek noktada fotoğraf', mins: 20, cost: 0, types: [M], slot: ['mid'], kind: 'photo' },
  { id: 'tabela', name: 'Yoldaki en ilginç tabelayla fotoğraf', mins: 15, cost: 0, types: [M, E], slot: ['mid'], kind: 'photo' },
  { id: 'sarkiyuruyus', name: 'Kulaklığı paylaşıp şarkınızla yürümek', mins: 30, cost: 0, types: [R, S], slot: ['end'] },
  { id: 'cikolatakapanis', name: 'Sıcak çikolata içip günü konuşmak', mins: 40, cost: 350, types: [R, S, E], slot: ['end'], cat: 'kafe' },
  { id: 'teras', name: 'Manzaralı bir terasta bir şeyler içmek', mins: 60, cost: 700, types: [R], slot: ['end'], eve: true },
  { id: 'cayev', name: 'Evde çay demleyip günün en güzel anını anlatmak', mins: 40, cost: 50, types: [S, R], slot: ['end'] },
  { id: 'kitapoku', name: 'Battaniye altında birbirinize kitap okumak', mins: 60, cost: 0, types: [S], slot: ['end'] },
  { id: 'waffle', name: 'Waffle ya da lokma yemek', mins: 35, cost: 350, types: [E, R], slot: ['end', 'mid'], cat: 'kafe' },
  { id: 'pizza', name: 'Pizza söyleyip dizi maratonu', mins: 120, cost: 500, types: [E, S], slot: ['end'], eve: true },
  { id: 'oyungecesi', name: 'Evde oyun gecesi: kaybeden bulaşığı yıkar', mins: 90, cost: 0, types: [E], slot: ['end'] },
  { id: 'standup', name: 'Stand-up ya da tiyatro izlemek', mins: 110, cost: 1200, types: [E, R], slot: ['end'], cat: 'eglence', eve: true },
  { id: 'geceyuruyus', name: 'Eve en uzun yoldan yürüyerek dönmek', mins: 40, cost: 0, types: [M, S], slot: ['end'] },
  { id: 'sokaklezzet', name: 'Sokak lezzetiyle kapanış', mins: 35, cost: 350, types: [M, E], slot: ['end'] },
  { id: 'zirvecay', name: 'Manzara karşısında termos çayı', mins: 30, cost: 50, types: [M, R], slot: ['end'] },
  { id: 'bisikletkahve', name: 'Bisikletle bir kahveciye gitmek', mins: 50, cost: 350, types: [M, E], slot: ['start'], cat: 'kafe' },
  { id: 'smoothie', name: 'Taze sıkılmış meyve suyu içmek', mins: 25, cost: 250, types: [E, S, M], slot: ['start', 'mid'] },
  { id: 'borek', name: 'Börekçide sıcak börek ve çay', mins: 35, cost: 300, types: [S, E, R], slot: ['start'] },
  {
    id: 'brunch',
    name: 'Geç kahvaltı: serpme yerine tek tabak brunch',
    mins: 70,
    cost: 800,
    types: [R, E],
    slot: ['start'],
    cat: 'restoran',
    long: true,
    morn: true,
  },
  { id: 'otobuscam', name: 'Otobüsün en arka koltuğunda şehir turu', mins: 40, cost: 50, types: [M, S], slot: ['start', 'mid'] },
  { id: 'cicekpazari', name: 'Çiçek pazarını gezmek', mins: 35, cost: 0, types: [R, S], slot: ['start', 'mid'] },
  {
    id: 'planetaryum',
    name: 'Planetaryum ya da bilim merkezi gezmek',
    mins: 75,
    cost: 400,
    types: [S, E, M],
    slot: ['mid'],
    cat: 'eglence',
  },
  { id: 'hayvanat', name: 'Hayvanat bahçesi ya da doğa parkı gezmek', mins: 100, cost: 500, types: [E, S], slot: ['mid'], long: true },
  { id: 'galeri', name: 'Küçük bir sanat galerisinde favori eserinizi seçmek', mins: 40, cost: 0, types: [S, R], slot: ['mid'] },
  { id: 'tarihiyer', name: 'Şehrin tarihi bir yerini rehbersiz gezmek', mins: 60, cost: 150, types: [S, M, R], slot: ['mid'] },
  { id: 'kedi', name: 'Kedi kafesinde vakit geçirmek', mins: 45, cost: 350, types: [S, E], slot: ['mid'], cat: 'kafe' },
  { id: 'barinak', name: 'Barınakta hayvanları sevip mama bırakmak', mins: 60, cost: 200, types: [S, R, M], slot: ['mid'] },
  { id: 'bitki', name: 'Birlikte bir saksı bitkisi seçip ad koymak', mins: 30, cost: 250, types: [S, R], slot: ['mid'] },
  { id: 'parfum', name: 'Parfümeride birbirinize koku seçmek', mins: 30, cost: 0, types: [R, E], slot: ['mid'] },
  { id: 'kurabiye', name: 'Evde birlikte kurabiye yapmak', mins: 75, cost: 200, types: [S, R, E], slot: ['mid'] },
  { id: 'resim', name: 'Aynı manzarayı ayrı ayrı çizip karşılaştırmak', mins: 45, cost: 100, types: [S, E, R], slot: ['mid'] },
  { id: 'polaroid', name: 'Günün her durağında tek kare çekip albüm yapmak', mins: 20, cost: 0, types: [R, E], slot: ['mid'] },
  { id: 'zamankapsulu', name: 'Küçük bir zaman kapsülü hazırlamak', mins: 40, cost: 50, types: [R, S], slot: ['mid'] },
  { id: 'sarkisoz', name: 'Birbirinize bir şarkı adamak ve nedenini anlatmak', mins: 20, cost: 0, types: [R], slot: ['mid'] },
  { id: 'ilkler', name: 'İlişkinizin ilklerini sırayla hatırlamak', mins: 25, cost: 0, types: [R, S], slot: ['mid'] },
  { id: 'yabanci', name: 'Bir saat boyunca turist gibi davranmak', mins: 60, cost: 0, types: [E, M], slot: ['mid'] },
  {
    id: 'aksan',
    name: 'Kafede sipariş verirken rol yapmak: yeni tanışmış gibi',
    mins: 45,
    cost: 300,
    types: [E, R],
    slot: ['mid'],
    cat: 'kafe',
  },
  { id: 'pingpong', name: 'Parkta badminton ya da frizbi', mins: 40, cost: 100, types: [E, M], slot: ['mid'] },
  { id: 'basket', name: 'Sahada bire bir basketbol ya da penaltı atışı', mins: 40, cost: 0, types: [E, M], slot: ['mid'] },
  { id: 'dansdersi', name: 'Bir dans dersi denemek', mins: 60, cost: 700, types: [E, R], slot: ['mid'], cat: 'eglence' },
  { id: 'okey', name: 'Kıraathanede okey ya da tavla turnuvası', mins: 60, cost: 150, types: [E, S], slot: ['mid'] },
  { id: 'legoyap', name: 'Oyuncakçıdan küçük bir set alıp birlikte yapmak', mins: 60, cost: 500, types: [E, S], slot: ['mid'] },
  {
    id: 'yuksekip',
    name: 'Zipline ya da salıncak gibi bir adrenalin denemesi',
    mins: 45,
    cost: 900,
    types: [M],
    slot: ['mid'],
    cat: 'eglence',
  },
  { id: 'yuzme', name: 'Kapalı havuzda yüzmek', mins: 75, cost: 600, types: [M, E], slot: ['mid'] },
  { id: 'yoga', name: 'Birlikte yoga ya da esneme dersi', mins: 60, cost: 500, types: [S, M], slot: ['mid'] },
  { id: 'koyyolu', name: 'Şehir dışında bir köy kahvesinde çay içmek', mins: 120, cost: 300, types: [M, S], slot: ['mid'], long: true },
  { id: 'orman', name: 'Ormanda sessiz bir yürüyüş ve termos molası', mins: 90, cost: 50, types: [M, S], slot: ['mid'], long: true },
  { id: 'fener', name: 'Bir fenere ya da iskelenin ucuna kadar yürümek', mins: 45, cost: 0, types: [M, R], slot: ['mid'] },
  { id: 'carsi', name: 'Kapalı çarşıda pazarlık yarışı', mins: 45, cost: 200, types: [M, E], slot: ['mid'] },
  { id: 'yerelotobus', name: 'Bir hatta son durağa kadar gidip dönmek', mins: 80, cost: 100, types: [M], slot: ['mid'], long: true },
  { id: 'ucurum', name: 'Şehrin en iyi gün batımı noktasını aramak', mins: 50, cost: 0, types: [M, R], slot: ['mid'] },
  { id: 'soruzar', name: 'Zar atın: çıkan sayı kadar soru sorun', mins: 25, cost: 0, types: [E, M], slot: ['mid'], kind: 'question' },
  { id: 'sorumasa', name: 'Yemek beklerken 5 soru', mins: 25, cost: 0, types: [R, S, E], slot: ['mid'], kind: 'question' },
  { id: 'aynakare', name: 'Aynada ya da vitrinde yansımanızı çekmek', mins: 15, cost: 0, types: [R, S, E], slot: ['mid'], kind: 'photo' },
  { id: 'elele', name: 'El ele bir kare: sadece elleriniz', mins: 10, cost: 0, types: [R, S], slot: ['mid'], kind: 'photo' },
  { id: 'ziplama', name: 'Aynı anda zıplayıp havada fotoğraf', mins: 15, cost: 0, types: [E, M], slot: ['mid'], kind: 'photo' },
  {
    id: 'yabancicektir',
    name: 'Bir yabancıdan fotoğrafınızı çekmesini istemek',
    mins: 10,
    cost: 0,
    types: [M, E, R],
    slot: ['mid'],
    kind: 'photo',
  },
  {
    id: 'meze',
    name: 'Meze ve ara sıcaklarla uzun bir sofra',
    mins: 100,
    cost: 1500,
    types: [R, S],
    slot: ['end'],
    cat: 'restoran',
    eve: true,
  },
  { id: 'ramen', name: 'Ramen ya da noodle denemek', mins: 60, cost: 800, types: [E, M], slot: ['end'], cat: 'restoran' },
  { id: 'burger', name: 'Burger yiyip günün en komik anını seçmek', mins: 50, cost: 700, types: [E], slot: ['end'], cat: 'restoran' },
  { id: 'kumpir', name: 'Kumpir ya da waffle ile sahilde kapanış', mins: 40, cost: 400, types: [E, R, M], slot: ['end'] },
  { id: 'evmakarna', name: 'Evde birlikte makarna yapıp mum yakmak', mins: 80, cost: 300, types: [R, S], slot: ['end'] },
  { id: 'filmsec', name: 'Birbirinizin en sevdiği filmi izlemek', mins: 120, cost: 100, types: [S, R, E], slot: ['end'], eve: true },
  { id: 'acikhava', name: 'Açık hava sineması ya da konseri', mins: 120, cost: 600, types: [R, E], slot: ['end'], eve: true, warm: true },
  { id: 'nargile', name: 'Bir kafede oyun oynayıp sohbet etmek', mins: 60, cost: 400, types: [E, S], slot: ['end'], cat: 'kafe' },
  { id: 'ruzgar', name: 'Sahilde ya da tepede sessizce oturmak', mins: 30, cost: 0, types: [S, M, R], slot: ['end'] },
  { id: 'gunozeti', name: 'Günü üç kelimeyle özetleyip not almak', mins: 15, cost: 0, types: [S, R, E, M], slot: ['end'] },
  { id: 'geceferi', name: 'Gece vapuruyla ya da otobüsle manzaralı dönüş', mins: 45, cost: 100, types: [M, R], slot: ['end'], eve: true },
  {
    id: 'gundogumu',
    name: 'Gün doğumunu izleyip sıcak bir şeyler içmek',
    mins: 60,
    cost: 150,
    types: [R, M],
    slot: ['start'],
    long: true,
    morn: true,
  },
  {
    id: 'pazarkahvalti',
    name: 'Pazardan alışveriş yapıp birlikte kahvaltı hazırlamak',
    mins: 100,
    cost: 400,
    types: [S, R],
    slot: ['start'],
    long: true,
    morn: true,
  },
  {
    id: 'ucuncunesil',
    name: 'Hiç gitmediğiniz bir kahvecide kahve tadımı',
    mins: 45,
    cost: 400,
    types: [S, R, M],
    slot: ['start', 'mid'],
    cat: 'kafe',
  },
  { id: 'donut', name: 'Fırından sıcak çörek alıp yürüyerek yemek', mins: 25, cost: 150, types: [E, R], slot: ['start'] },
  { id: 'rota', name: 'Kağıda üç durak yazıp sırayı zarla belirlemek', mins: 15, cost: 0, types: [M, E], slot: ['start'] },
  { id: 'kiyafet', name: 'Birbirinizin o günkü kıyafetini seçmek', mins: 20, cost: 0, types: [E, R], slot: ['start'] },
  { id: 'playlistyol', name: 'Yola çıkmadan üçer şarkılık yol listesi yapmak', mins: 15, cost: 0, types: [R, S, E, M], slot: ['start'] },
  { id: 'mektupkutu', name: 'Birbirinize mektup yazıp bir yere saklamak', mins: 30, cost: 0, types: [R], slot: ['mid'] },
  { id: 'ilkmesaj', name: 'İlk mesajlaşmalarınızı baştan okumak', mins: 30, cost: 0, types: [R, S], slot: ['mid'] },
  { id: 'dansev', name: 'Evde ışıkları kısıp bir şarkıda dans etmek', mins: 15, cost: 0, types: [R], slot: ['mid', 'end'] },
  { id: 'fotoalbum', name: 'Eski fotoğraflarınıza bakıp en sevdiğinizi seçmek', mins: 30, cost: 0, types: [R, S], slot: ['mid'] },
  { id: 'ciftfoto', name: 'Bir fotoğrafçıda ya da kabinde çift fotoğrafı çektirmek', mins: 40, cost: 500, types: [R, E], slot: ['mid'] },
  { id: 'yuzuk', name: 'Birbirinize küçük bir bileklik ya da yüzük seçmek', mins: 40, cost: 400, types: [R], slot: ['mid'] },
  { id: 'siir', name: 'Birbirinize bir şiir ya da şarkı sözü okumak', mins: 15, cost: 0, types: [R, S], slot: ['mid'] },
  { id: 'gelecekev', name: 'Hayalinizdeki evi birlikte çizmek', mins: 30, cost: 0, types: [R, S], slot: ['mid'] },
  { id: 'ortakhobi', name: 'Birlikte yeni bir hobi seçip ilk adımı atmak', mins: 60, cost: 300, types: [R, M, S], slot: ['mid'] },
  { id: 'kandil', name: 'Gün batımında sahilde ya da tepede oturmak', mins: 45, cost: 0, types: [R, S, M], slot: ['mid', 'end'] },
  {
    id: 'surprizdurak',
    name: 'Biriniz planlar, diğeri gözü kapalı gelir: sürpriz durak',
    mins: 60,
    cost: 300,
    types: [R, M, E],
    slot: ['mid'],
  },
  { id: 'yemekyarisi', name: 'Aynı malzemeyle ayrı tabak: evde yemek yarışması', mins: 90, cost: 400, types: [E, R], slot: ['mid', 'end'] },
  { id: 'taklit', name: 'Birbirinizi taklit etme oyunu', mins: 15, cost: 0, types: [E], slot: ['mid'] },
  { id: 'sessizsinema', name: 'İkiniz arasında sessiz sinema turnuvası', mins: 30, cost: 0, types: [E, S], slot: ['mid'] },
  { id: 'tiktok', name: 'Birlikte komik bir video çekmek', mins: 30, cost: 0, types: [E], slot: ['mid'] },
  { id: 'oyuncak', name: 'Oyuncakçıda çocukluğunuzun oyuncağını aramak', mins: 30, cost: 0, types: [E, S], slot: ['mid'] },
  { id: 'kartoyunu', name: 'Kafede iskambil ya da UNO turnuvası', mins: 45, cost: 300, types: [E, S], slot: ['mid'], cat: 'kafe' },
  { id: 'bilmece', name: 'Birbirinize üç bilmece sorup kaybedene ceza vermek', mins: 20, cost: 0, types: [E], slot: ['mid'] },
  { id: 'kostum', name: 'İkinci elden komik bir aksesuar alıp gün boyu takmak', mins: 30, cost: 150, types: [E], slot: ['mid'] },
  { id: 'marketkapisma', name: 'Markette beş dakikada en iyi piknik sepeti yarışı', mins: 30, cost: 300, types: [E, M], slot: ['mid'] },
  { id: 'pinpon', name: 'Masa tenisi ya da langırt maçı', mins: 45, cost: 200, types: [E], slot: ['mid'], cat: 'eglence' },
  { id: 'sokakoyunu', name: 'Çocukluk oyunları: seksek, ip atlama, yakar top', mins: 30, cost: 0, types: [E, M], slot: ['mid'] },
  { id: 'resimtahmin', name: 'Çiz ve tahmin et: on tur', mins: 25, cost: 0, types: [E, S], slot: ['mid'] },
  {
    id: 'cilginmenu',
    name: 'Menüden birbirinizin yerine sipariş vermek',
    mins: 60,
    cost: 800,
    types: [E, R],
    slot: ['mid', 'end'],
    cat: 'restoran',
  },
  { id: 'yenispor', name: 'Hiç denemediğiniz bir sporu denemek', mins: 75, cost: 600, types: [M, E], slot: ['mid'] },
  { id: 'sup', name: 'Kürek sörfü ya da kano denemek', mins: 75, cost: 700, types: [M], slot: ['mid'], warm: true },
  { id: 'bisikletrota', name: 'Bisikletle sahil ya da orman rotası', mins: 100, cost: 300, types: [M], slot: ['mid'], long: true },
  { id: 'gundogusu', name: 'Şehrin en yüksek noktasını bulmak', mins: 60, cost: 0, types: [M], slot: ['mid'] },
  {
    id: 'yabancimutfak',
    name: 'Adını okuyamadığınız bir yemeği sipariş etmek',
    mins: 60,
    cost: 700,
    types: [M, E],
    slot: ['mid', 'end'],
    cat: 'restoran',
  },
  { id: 'trenyolu', name: 'Trenle ya da otobüsle bir sonraki ilçeye gitmek', mins: 150, cost: 300, types: [M], slot: ['mid'], long: true },
  {
    id: 'gizlikoy',
    name: 'Haritada adını bilmediğiniz bir koy ya da köy seçmek',
    mins: 150,
    cost: 300,
    types: [M],
    slot: ['mid'],
    long: true,
  },
  { id: 'fotomisyon', name: 'Beş renk, beş fotoğraf: renk avı', mins: 40, cost: 0, types: [M, E, S], slot: ['mid'] },
  { id: 'eskiharita', name: 'Eski bir semti kâğıt haritayla gezmek', mins: 75, cost: 0, types: [M, S], slot: ['mid'] },
  { id: 'kampcay', name: 'Doğada kamp ocağında çay demlemek', mins: 75, cost: 100, types: [M, S], slot: ['mid'], long: true },
  { id: 'gecepazar', name: 'Gece pazarını ya da çarşıyı gezmek', mins: 60, cost: 200, types: [M, E], slot: ['end'], eve: true },
  { id: 'cayseremoni', name: 'Evde özenli bir çay ya da kahve sofrası kurmak', mins: 40, cost: 100, types: [S, R], slot: ['mid'] },
  { id: 'boyama', name: 'Yetişkin boyama kitabı ya da sulu boya yapmak', mins: 60, cost: 200, types: [S], slot: ['mid'] },
  { id: 'podcast', name: 'Yürürken aynı kulaklıkla bir bölüm dinlemek', mins: 45, cost: 0, types: [S, M], slot: ['mid'] },
  { id: 'muzikgecmis', name: 'Lise yıllarınızın şarkılarını birbirinize dinletmek', mins: 40, cost: 0, types: [S, R, E], slot: ['mid'] },
  { id: 'bahce', name: 'Bir fidan ya da çiçek dikmek', mins: 45, cost: 250, types: [S, R], slot: ['mid'] },
  { id: 'yildizharita', name: 'Gökyüzü uygulamasıyla yıldız adı öğrenmek', mins: 30, cost: 0, types: [S, R, M], slot: ['end'], eve: true },
  { id: 'masaj', name: 'Birbirinize omuz ve el masajı yapmak', mins: 30, cost: 0, types: [S, R], slot: ['mid', 'end'] },
  { id: 'kitapkafe', name: 'Kitap kafede yan yana okumak', mins: 75, cost: 300, types: [S], slot: ['mid'], cat: 'kafe' },
  { id: 'gunluk', name: 'Ortak bir deftere bugünü yazmak', mins: 20, cost: 0, types: [S, R], slot: ['end'] },
  { id: 'tarif', name: 'Büyükannenizin bir tarifini birlikte denemek', mins: 90, cost: 300, types: [S, R], slot: ['mid', 'end'] },
  { id: 'gecesimit', name: 'Gece yarısı simit ve çayla kapanış', mins: 30, cost: 150, types: [E, M, R], slot: ['end'], eve: true },
  { id: 'tatlicatal', name: 'Tek tatlı, iki çatal', mins: 35, cost: 350, types: [R, S], slot: ['end'], cat: 'tatli' },
  { id: 'dondurmakis', name: 'Sıcak tatlı: sufle, künefe ya da helva', mins: 40, cost: 400, types: [R, E, S], slot: ['end'], cat: 'tatli' },
  { id: 'enguzelan', name: 'Günün en güzel anını birbirinize anlatmak', mins: 15, cost: 0, types: [R, S, E, M], slot: ['end'] },
  { id: 'sonrakiplan', name: 'Bir sonraki date için birer fikir yazmak', mins: 15, cost: 0, types: [R, S, E, M], slot: ['end'] },
  { id: 'evsinema', name: 'Evde yastık kalesi kurup film izlemek', mins: 130, cost: 150, types: [E, S, R], slot: ['end'], eve: true },
  {
    id: 'gecesahil',
    name: 'Gece sahilde ayaklarınızı suya sokmak',
    mins: 30,
    cost: 0,
    types: [M, R],
    slot: ['end'],
    eve: true,
    warm: true,
  },
  { id: 'balkon', name: 'Balkonda battaniyeyle oturup sohbet etmek', mins: 40, cost: 0, types: [S, R], slot: ['end'] },
  { id: 'ikidogru', name: 'İki doğru bir yanlış: beş tur', mins: 20, cost: 0, types: [E, M, R], slot: ['mid'], kind: 'question' },
  { id: 'hayalsoru', name: 'Hayal turu: beş "keşke" sorusu', mins: 25, cost: 0, types: [R, S], slot: ['mid'], kind: 'question' },
  {
    id: 'ayniyer',
    name: 'Aynı yerde her date bir fotoğraf: bugün ilki',
    mins: 10,
    cost: 0,
    types: [R, S, E, M],
    slot: ['mid'],
    kind: 'photo',
  },
  { id: 'aynaselfie', name: 'Günün ilk ve son selfiesi', mins: 10, cost: 0, types: [E, R, S, M], slot: ['mid'], kind: 'photo' },
  { id: 'soru', name: 'Birbirinize 5 soru sorun', mins: 30, cost: 0, types: [R, S], slot: ['mid'], kind: 'question' },
  { id: 'cesaret', name: 'Doğruluk mu cesaret mi: 5 tur', mins: 30, cost: 0, types: [M, E], slot: ['mid'], kind: 'question' },
  { id: 'foto', name: 'Birlikte fotoğraf çekmek', mins: 20, cost: 0, types: [R, S], slot: ['mid'], kind: 'photo' },
  { id: 'gunbatimi', name: 'Gün batımında fotoğraf', mins: 30, cost: 0, types: [R, S], slot: ['mid', 'end'], kind: 'photo' },
  { id: 'fotoavi', name: 'Fotoğraf avı: 5 komik kare', mins: 30, cost: 0, types: [E], slot: ['mid'], kind: 'photo' },
  { id: 'zirve', name: 'Vardığınız yerde zafer fotoğrafı', mins: 15, cost: 0, types: [M], slot: ['mid'], kind: 'photo' },
  // --- bitiş ---
  { id: 'yemek', name: 'Akşam yemeği', mins: 90, cost: 1300, types: [R, S, E], slot: ['end'], cat: 'restoran' },
  { id: 'sikyemek', name: 'Şık bir restoranda akşam yemeği', mins: 110, cost: 2600, types: [R], slot: ['end'], cat: 'restoran', eve: true },
  { id: 'yenimutfak', name: 'Hiç denemediğiniz bir mutfaktan yemek', mins: 75, cost: 1100, types: [M, E], slot: ['end'], cat: 'restoran' },
  { id: 'durum', name: 'Dürüm ya da tost yiyip yürümek', mins: 35, cost: 350, types: [E, M], slot: ['end', 'mid'] },
  { id: 'balik', name: 'Sahilde balık ekmek', mins: 40, cost: 400, types: [M, E, R], slot: ['end', 'mid'], warm: true },
  { id: 'ates', name: 'Ateş yakıp mangal yapmak', mins: 90, cost: 500, types: [M], slot: ['end'], long: true, warm: true },
  { id: 'evyemek', name: 'Evde birlikte yemek yapmak', mins: 90, cost: 450, types: [R, S], slot: ['end'] },
  { id: 'corba', name: 'Sıcak bir çorba içip eve yürümek', mins: 40, cost: 300, types: [S], slot: ['end'] },
  { id: 'evfilm', name: 'Evde film gecesi ve patlamış mısır', mins: 120, cost: 150, types: [S, R], slot: ['end'], long: true, eve: true },
  { id: 'yildiz', name: 'Yıldızları izlemek', mins: 40, cost: 0, types: [R, M, S], slot: ['end'], eve: true, warm: true },
  { id: 'sahilcay', name: 'Sahilde çay içip sohbet', mins: 45, cost: 150, types: [R, S], slot: ['end', 'mid'] },
  { id: 'canli', name: 'Canlı müzik dinlemek', mins: 90, cost: 900, types: [E, R], slot: ['end'], cat: 'eglence', eve: true },
  { id: 'gecesurus', name: 'Gece şehir ışıklarını izlemek', mins: 45, cost: 100, types: [M, R], slot: ['end'], eve: true },
  { id: 'dans', name: 'Sevdiğiniz şarkıda sokakta dans etmek', mins: 15, cost: 0, types: [E, R], slot: ['end'] },
];

// Soru adımı için: plana göre seçilen beş soru.
const QUESTIONS = [
  'Benimle ilgili ilk hatırladığın şey ne?',
  'Bu yıl birlikte yaptığımız en güzel şey neydi?',
  'Beş yıl sonra bir pazar sabahımız nasıl geçsin istersin?',
  'Sana kendini en çok sevilmiş hissettirdiğim an hangisiydi?',
  'Birlikte öğrenmek istediğin bir şey var mı?',
  'Benden duymayı en çok sevdiğin söz ne?',
  'Çocukken hayalini kurduğun ama hiç anlatmadığın bir şey var mı?',
  'Birlikte gitmek istediğin ilk üç yer neresi?',
  'Son zamanlarda seni en çok ne yordu, nasıl destek olabilirim?',
  'Bizim şarkımız hangisi olmalı?',
  'İlişkimizde en çok neyle gurur duyuyorsun?',
  'Bugün seni en çok ne güldürdü?',
  'Bende en çok hangi huyumu seviyorsun?',
  'Birlikte başlatmak istediğin küçük bir gelenek var mı?',
  'İlk buluşmamızı yeniden yaşasak neyi aynı bırakırdın?',
  'Beni ilk gördüğünde aklından ne geçti?',
  'Birlikte yaşadığımız en komik an hangisiydi?',
  'Bir günlüğüne yer değiştirsek ilk ne yapardın?',
  'Bana söylemeye çekindiğin güzel bir şey var mı?',
  'Bizi en iyi anlatan film ya da şarkı hangisi?',
  'Yaşlandığımızda hangi huyumuz hiç değişmesin?',
  'Sence ben en çok ne zaman mutlu oluyorum?',
  'Birlikte asla vazgeçmeyeceğimiz bir alışkanlık ne olsun?',
  'Son bir ayda sana kendini özel hissettiren ne oldu?',
  'Bir süper gücümüz olsa ne olurdu?',
  'Hangi anımızı bir daha yaşamak isterdin?',
  'Bende ilk fark ettiğin detay neydi?',
  'Birlikte çıkacağımız hayalindeki yolculuk nasıl?',
  'Kavga ettiğimizde seni en çabuk ne yumuşatır?',
  'Bana bir lakap daha taksan ne olurdu?',
  'Gelecek yıl bu zamanlar neyi başarmış olalım?',
  'Çocukluğundan bana göstermek istediğin bir yer var mı?',
  'Sence birbirimizi en çok hangi konuda tamamlıyoruz?',
  'Bugün için bana bir teşekkürün var mı?',
  'Birlikte izlediğimiz en güzel gün batımı hangisiydi?',
];

export type Step = { id: string; n: string; m: number; c: number; cat?: PartnerCat; k?: 'question' | 'photo' };
export type Plan = { type: DateType; dur: DateDur; budget: number; start: number; steps: Step[]; total: number; seed: number };

// Tohumlu rastgele sayı (aynı tohum aynı planı verir).
function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = <T>(list: T[], r: () => number) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const toStep = (a: Act): Step => ({
  id: a.id,
  n: a.name,
  m: a.mins,
  c: a.cost,
  ...(a.cat ? { cat: a.cat } : {}),
  ...(a.kind ? { k: a.kind } : {}),
});
// Kasım-mart: açık havada üşüten işler (kano, piknik, dondurma…) çıkmaz.
const isCold = (now: number) => [10, 11, 0, 1, 2].includes(new Date(now).getMonth());
let cold = isCold(Date.now());
const fits = (a: Act, type: DateType, dur: DateDur) =>
  a.types.includes(type) && (dur !== 'short' || !a.long) && (dur === 'full' || !a.morn) && (dur !== 'half' || !a.eve) && !(cold && a.warm);

// avoid: az önce gösterilen planların adımları ("Başka plan oluştur" gerçekten başka plan versin diye geri plana itilir).
// age: çiftin yaş ortalaması; yaşa uymayan etkinlikler geri plana düşer.
export type PlanOpts = { avoid?: string[]; age?: number };
export function makePlan(type: DateType, dur: DateDur, budget: number, seed: number, now: number = Date.now(), opts: PlanOpts = {}): Plan {
  const avoid = new Set(opts.avoid ?? []);
  cold = isCold(now);
  const r = rng(seed);
  const D = DATE_DURS[dur];
  const count = D.steps[0] + Math.floor(r() * (D.steps[1] - D.steps[0] + 1));
  const pool = shuffle(
    POOL.filter((a) => fits(a, type, dur)),
    r,
  );
  const used = new Set<string>();
  // Bütçe 0: bütçe sınırı yok; tutar seçimde rol oynamaz (yalnız süre, tür ve çeşitlilik).
  const free = budget <= 0;
  let money = budget;
  let mins = D.mins;
  // Bir yuvaya en uygun etkinlik: bütçeye sığmalı; süresi o adıma düşen süre payına, tutarı bütçe payına yakın olmalı
  // (plan hem süreyi doldursun hem bütçeyi kullansın). Küçük bir rastgelelik her seferinde başka plan çıkarır.
  const pick = (ok: (a: Act) => boolean, left: number, moneyShare: number): Act | null => {
    const cands = pool.filter((a) => !used.has(a.id) && ok(a) && (free || a.cost <= money));
    const share = Math.max(20, mins / Math.max(1, left));
    const target = money * moneyShare;
    const score = (a: Act) =>
      Math.abs(a.mins - share) / share +
      (free ? 0 : (0.6 * Math.abs(a.cost - target)) / Math.max(target, 150)) +
      r() * 0.6 +
      (avoid.has(a.id) ? 6 : 0) +
      (ageOff(a.id, opts.age) ? 2.5 : 0);
    const a = cands.map((x) => [score(x), x] as const).sort((x, y) => x[0] - y[0])[0]?.[1] ?? null;
    if (a) {
      used.add(a.id);
      money -= a.cost;
      mins -= a.mins;
    }
    return a;
  };
  // Önce günün ana etkinliği seçilir (türün kendisi: macerada go-kart, sakinde müze…) ve bütçenin yarısı ona ayrılır;
  // sonra bitiş, soru ve fotoğraf. Kısa planda ayrı bir başlangıç adımı yoktur, doğrudan etkinlikle başlar.
  const main = pick((a) => a.slot.includes('mid') && !a.kind, 2.5, 0.5);
  const end = pick((a) => a.slot.includes('end') && !a.kind, count - 1, 0.6);
  const question = pick((a) => a.kind === 'question', count - 2, 0);
  const photo = pick((a) => a.kind === 'photo', count - 3, 0);
  const start = dur === 'short' ? null : pick((a) => a.slot.includes('start') && !a.kind, count - 4, 0.3);
  const mids: Act[] = main ? [main] : [];
  const midN = count - [start, end, question, photo, main].filter(Boolean).length;
  for (let i = 0; i < midN; i++) {
    const a = pick((x) => x.slot.includes('mid') && !x.kind, midN - i, 1 / (midN - i));
    if (a) mids.push(a);
  }
  // Sıra: başlangıç, ana etkinlik, soru, diğer etkinlikler, fotoğraf, bitiş.
  const middle: Act[] = [...mids];
  if (question) middle.splice(Math.min(middle.length, 1), 0, question);
  if (photo) middle.push(photo);
  const steps = [start, ...middle, end].filter((a): a is Act => !!a).map(toStep);
  return { type, dur, budget, start: D.start, steps, total: steps.reduce((s, x) => s + x.c, 0), seed };
}

// Tek adımı değiştir: aynı yerde durabilecek, bütçeye sığan başka bir etkinlik. Yoksa plan aynen döner.
export function swapStep(plan: Plan, index: number, seed: number, age?: number): Plan {
  const cur = plan.steps[index];
  const src = POOL.find((a) => a.id === cur.id);
  if (!src) return plan;
  const r = rng(seed);
  const used = new Set(plan.steps.map((s) => s.id));
  const room = plan.budget > 0 ? plan.budget - (plan.total - cur.c) : Infinity;
  const slot: Slot = index === 0 ? 'start' : index === plan.steps.length - 1 ? 'end' : 'mid';
  const all = shuffle(
    POOL.filter(
      (a) =>
        !used.has(a.id) && fits(a, plan.type, plan.dur) && a.cost <= room && a.kind === src.kind && (a.kind ? true : a.slot.includes(slot)),
    ),
    r,
  );
  // Yaşa uyanlar varsa yalnız onlar.
  const fitAge = all.filter((a) => !ageOff(a.id, age));
  const cands = fitAge.length ? fitAge : all;
  // Süresi yakın olan öne.
  const next = cands.sort((x, y) => Math.abs(x.mins - cur.m) - Math.abs(y.mins - cur.m)).slice(0, 4)[
    Math.floor(r() * Math.min(4, cands.length))
  ];
  if (!next) return plan;
  const steps = plan.steps.map((s, i) => (i === index ? toStep(next) : s));
  return { ...plan, steps, total: steps.reduce((s, x) => s + x.c, 0) };
}

export const clock = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const stepTimes = (plan: Pick<Plan, 'start' | 'steps'>) => {
  let t = plan.start;
  return plan.steps.map((s) => {
    const at = t;
    t += s.m;
    return at;
  });
};
export const minsLabel = (m: number, lang: Lang = 'tr') =>
  lang === 'en'
    ? m < 60
      ? `${m} min`
      : m === 60
        ? '1 hour'
        : `${m % 60 === 0 ? m / 60 : (m / 60).toFixed(1)} hours`
    : m < 60
      ? `${m} dk`
      : m % 60 === 0
        ? `${m / 60} saat`
        : `${(m / 60).toFixed(1).replace('.', ',')} saat`;
export const costLabel = (c: number) => (c ? `${c.toLocaleString('tr-TR')} TL` : 'ücretsiz');
export const planTitle = (type: DateType, dur: DateDur, lang: Lang = 'tr') =>
  lang === 'en'
    ? `${DATE_TYPES[type].en} date · ${DATE_DURS[dur].en.toLowerCase()}`
    : `${DATE_TYPES[type].label} ${DATE_DURS[dur].label.toLocaleLowerCase('tr-TR')}`;
// Plana akılda kalan bir ad: tür başına birkaç seçenek, tohumla seçilir (aynı plan hep aynı adı taşır).
const PLAN_NAMES: Record<DateType, string[]> = {
  romantik: [
    'Gün batımı kaçamağı',
    'İkimize ayrılmış bir gün',
    'İlk buluşma tadında',
    'Yavaş ve tatlı',
    'El ele bir gün',
    'Kalpten bir mola',
  ],
  eglenceli: ['Kapışma günü', 'Kahkaha garantili', 'Çocuk gibi bir gün', 'Kim kazanacak?', 'Şakası bol bir gün', 'Oyun bizde'],
  macera: ['Haritasız gün', 'Bilinmeyene doğru', 'Yeni bir şey deneme günü', 'Rotası belirsiz', 'Küçük bir kaçış', 'Cesaret turu'],
  sakin: ['Telefonsuz saatler', 'Yavaş bir gün', 'Kafa dinleme molası', 'Battaniye günü', 'Sessiz ve bizim', 'Çay demleme günü'],
};
export const planName = (type: DateType, seed: number, lang: Lang = 'tr') => {
  const list = lang === 'en' ? EN_PLAN_NAMES[type] : PLAN_NAMES[type];
  return list[Math.abs(seed) % list.length];
};

// Adımın yanındaki küçük simge: adına bakılarak seçilir (yeme içme, yürüyüş, oyun, sahne, ev, hediye…).
export function stepEmoji(s: Pick<Step, 'n' | 'k'>): string {
  if (s.k === 'question') return '💬';
  if (s.k === 'photo') return '📸';
  const n = s.n.toLocaleLowerCase('tr-TR');
  const has = (...w: string[]) => w.some((x) => n.includes(x));
  if (has('masaj', 'hamam')) return '💆';
  if (has('kahve', 'çay', 'salep', 'çikolata iç', 'milkshake', 'meyve suyu')) return '☕';
  if (has('tatlı', 'dondurma', 'waffle', 'lokma', 'çörek', 'kurabiye', 'kruvasan', 'sufle')) return '🍰';
  if (
    has(
      'yemek',
      'kahvaltı',
      'pizza',
      'burger',
      'ramen',
      'meze',
      'dürüm',
      'balık',
      'çorba',
      'börek',
      'simit',
      'kumpir',
      'lezzet',
      'mangal',
      'makarna',
      'tarif',
      'menü',
      'sipariş',
      'tadım',
      'patates',
      'poğaça',
    )
  )
    return '🍽️';
  if (has('film', 'sinema', 'tiyatro', 'stand-up', 'dizi')) return '🎬';
  if (has('müzik', 'şarkı', 'konser', 'plak', 'karaoke', 'dans', 'çalma liste', 'podcast')) return '🎵';
  if (has('hediye', 'çiçek', 'bileklik', 'parfüm', 'sürpriz')) return '🎁';
  if (has('mektup', 'not yaz', 'liste', 'dilek', 'şiir', 'defter', 'çiz', 'boya', 'resim', 'seramik', 'el işi', 'kitap')) return '✍️';
  if (
    has(
      'bisiklet',
      'scooter',
      'kano',
      'kürek',
      'paten',
      'tırman',
      'okçuluk',
      'go-kart',
      'atv',
      'zipline',
      'yüzme',
      'yoga',
      'spor',
      'koşu',
      'basket',
      'badminton',
      'at bin',
      'trambolin',
    )
  )
    return '🚴';
  if (
    has(
      'oyun',
      'bowling',
      'bilardo',
      'dart',
      'tavla',
      'okey',
      'turnuva',
      'yarış',
      'kapış',
      'kaçış odası',
      'lazer',
      'golf',
      'bilmece',
      'tahmin',
      'taklit',
      'zar',
      'maç',
      'lunapark',
      'gerçeklik',
    )
  )
    return '🎯';
  if (has('yıldız', 'gün batımı', 'gün doğumu', 'manzara', 'tepe', 'teras', 'fener', 'gökyüzü')) return '🌅';
  if (has('vapur', 'tekne', 'otobüs', 'tren', 'metro', 'yolculuk', 'kasaba', 'köy', 'koy', 'karşı')) return '🚌';
  if (has('müze', 'sergi', 'galeri', 'akvaryum', 'planetaryum', 'hayvanat', 'botanik', 'sahaf', 'antika', 'tarihi')) return '🏛️';
  if (has('evde', 'battaniye', 'balkon', 'yastık')) return '🏠';
  if (has('yürü', 'sahil', 'park', 'orman', 'doğa', 'sokak', 'semt', 'keşf', 'kaybol', 'gez', 'pazar', 'çarşı')) return '🚶';
  return '✨';
}

export const planSummary = (plan: Plan) => `${planTitle(plan.type, plan.dur)}: ${plan.steps.map((s) => s.n).join(', ')}`.slice(0, 140);
export function planQuestions(seed: number, lang: Lang = 'tr'): string[] {
  // Aynı tohum iki dilde aynı soruları seçer (sıralar eşleşik): biri Türkçe, biri İngilizce kullansa da aynı sorular.
  const idx = shuffle(
    QUESTIONS.map((_, i) => i),
    rng(seed + 17),
  ).slice(0, 5);
  return idx.map((i) => (lang === 'en' ? (EN_QUESTIONS[i] ?? QUESTIONS[i]) : QUESTIONS[i]));
}

// Adımın kullanıcının dilindeki adı. Kayıtlı planlarda ad Türkçe saklanır; İngilizcesi kimlikten bulunur.
export const stepName = (s: Pick<Step, 'id' | 'n'>, lang: Lang = 'tr') => (lang === 'en' ? (EN_ACTS[s.id] ?? s.n) : s.n);

// Kayıtlı bir date'in "ne yapılacak" yazısı, okuyanın dilinde. Planlayıcıdan gelen özet Türkçe saklanır;
// İngilizcede tür, süre ve adım kimliklerinden yeniden yazılır. Etkinlikten gelen yazı olduğu gibi kalır.
export function dateWhat(
  plan: { what?: string; type?: DateType; dur?: DateDur; steps?: Pick<Step, 'id' | 'n'>[] },
  lang: Lang = 'tr',
): string | undefined {
  if (lang !== 'en' || !plan.steps?.length || !plan.type || !plan.dur) return plan.what;
  return `${planTitle(plan.type, plan.dur, 'en')}: ${plan.steps.map((s) => stepName(s, 'en')).join(', ')}`.slice(0, 140);
}
