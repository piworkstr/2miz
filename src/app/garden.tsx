import { Wall, WALL_THEMES } from '../components/world/Wall';
import { WALL_BOX, type WallKind } from '../lib/wallArt';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from '../lib/haptics';
import { router } from 'expo-router';
import {
  createContext,
  forwardRef,
  Fragment,
  memo,
  useImperativeHandle,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Alert,
  Animated,
  AppState,
  Dimensions,
  Easing,
  Image,
  type ImageSourcePropType,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useKeyboardTop } from '../components/KeyboardSpace';
import { TourOnce } from '../components/Tour';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, LinearGradient, Path, Pattern, Polygon, Rect, Stop } from 'react-native-svg';
import { Avatar } from '../components/Avatar';
import { ScenePanel, type SceneMeta } from '../components/world/ScenePanel';
import { WorldChar } from '../components/world/WorldChar';
import {
  ANIMALS,
  animalReady,
  bigReady,
  gemsOf,
  BUILDINGS,
  buildingFor,
  canGive,
  CROPS,
  cropReady,
  DECOR,
  WILD,
  TOOLS,
  toolsOf,
  wildAt,
  collectDreamBank,
  farmAction,
  farmFlush,
  farmOf,
  barnTile,
  houseTile,
  pileTile,
  isWeekend,
  levelOf,
  xpOf,
  MARKET_BONUS,
  MIN,
  N,
  OFF,
  INNER,
  isOuter,
  outerPrice,
  NOTE_MAX,
  noteTile,
  boxable,
  boxKey,
  giftTile,
  NOTES_PER_DAY,
  notesToday,
  orderLeft,
  parcelNeed,
  parcelOf,
  parcelTiles,
  parcelAdjacent,
  PRODUCT_NAME,
  BASKETS,
  giftWait,
  hasAll,
  needsText,
  RECIPES,
  STOCK_EMOJI,
  type BasketId,
  type RecipeId,
  productNames,
  PRODUCTS,
  productValue,
  residentReady,
  residentReadyAt,
  needsFeed,
  rc,
  restNear,
  type FarmLog,
  readyTiles,
  SEASON_NAME,
  seasonOf,
  stockCount,
  stockValue,
  TILL,
  PAVE,
  STATIONS,
  stationJobs,
  hasStation,
  FEST,
  FEST_BOXES,
  BADGES,
  BADGE_REWARD,
  BADGE_TIER,
  MASTER_AT,
  badgeCount,
  badgeReady,
  masterReady,
  starsOf,
  type BadgeFam,
  festDay,
  festDaysLeft,
  festOn,
  PRICE,
  stationOf,
  stationSlots,
  type Station,
  BLOOM,
  timeLeft,
  treeReady,
  treeReadyAt,
  TREES,
  type Action,
  type AnimalId,
  type BuildingId,
  type CropId,
  type DecorId,
  type Farm,
  type Gift,
  type ProdJob,
  type Order,
  type Season,
  type Tile,
  type TreeId,
  applyAction,
  orderWho,
  sourceOf,
} from '../lib/farm';
import { reportFarm } from '../lib/chat';
import { randomArt } from '../lib/avatarArt';
import { liveFresh, overlayFarm, publishLive, usePartnerLive } from '../lib/farmLive';
import type { Profile } from '../lib/session';
import { logActivityCapped } from '../lib/bond';
import { FarmBonusGift } from '../components/world/FarmBonusGift';
import { FarmMarket } from '../components/world/FarmMarket';
import { StationPop } from '../components/world/StationPop';
import { buyListing, loadMine, settleMine, type Listing } from '../lib/market';
import { srvNow, syncClock } from '../lib/serverClock';
import {
  COLLECTION,
  collectionOf,
  depotCap,
  depotUpCost,
  depotUsed,
  BIG_BOTH,
  bigCanGive,
  bigLeft,
  bigOrderOf,
  nextUnlockLevel,
  unlocksAt,
  useFarmBonuses,
  weekEnd,
  type Unlock,
} from '../lib/farm';
import {
  Bubble,
  CREAM,
  GText,
  LevelBadge,
  Plaque,
  RoundButton,
  WOOD_INK,
  WoodBar,
  WoodButton,
  G,
  G_SHADOW,
  GAME_FONT,
  Label,
  Shelf,
  StatPill,
  FONT_TITLE_IT,
  FONT_TITLE,
  EmptyState,
  WoodPanel,
  SoftPanel,
  SoftButton,
  SoftClose,
  SoftBar,
  SoftTileBg,
  SOFT_INK,
  SOFT_MUTED,
  FONT_BODY,
  FONT_BOLD,
  SOFT_LINE,
} from '../components/world/FarmUI';
import { dayKey } from '../lib/date';
import { openPlus, usePlus } from '../lib/plus';
import { FarmGuide } from '../components/world/FarmGuide';
import { UI } from '../lib/farmUiArt';
import { usePublishFarm, useVisitors, type PublicChar } from '../lib/farmVisit';
import { setSfxMuted, sfx, sfxAmbient, sfxMuted } from '../lib/sfx';
import { hapticsOff, setHapticsOff } from '../lib/haptics';
import type { FarmBonus } from '../lib/farmBonus';
import { ANIM, MILL } from '../lib/farmAnim';
import { ANIM_KIS } from '../lib/farmAnimKis';
import { FEST_SKIN, SEASON_BG, SEASON_SKIN, seasonLook } from '../lib/season';

// Kış Şenliği açıkken görünüm değişir: binalar karlı ve ışıklı çizimleriyle, hayvanlar atkılı ve bereli kareleriyle çizilir.
// Yalnız görüntüdür; kayıttaki hiçbir şey değişmez ve şenlik bitince kendiliğinden eski hâline döner.
const ANIM_FEST = { ...ANIM, ...ANIM_KIS } as unknown as typeof ANIM;
let FEST_LIVE = festOn(Date.now());
// Geçerli mevsim görünümü (yaz = null): çizimler SEASON_SKIN'den, manzara SEASON_BG'den seçilir.
let LOOK: Season | null = seasonLook(Date.now());
let LIVE_ANIM: typeof ANIM = FEST_LIVE ? ANIM_FEST : ANIM;
import { ART, stockArt } from '../lib/farmArt';
import { finishScene, startScene, useOpenScene, type Scene } from '../lib/scenes';
import { useSession } from '../lib/session';

// Bizim Çiftlik: 2.5D ortak çiftlik. Bütün arazi tek ekranda; avatarın dokunduğun kareye yürüyüp işi yapar.
// Partnerinin avatarı en son çalıştığı yerde durur, o bir şey yapınca oraya yürür.
// İki kişilik sahneler: Hasat günü (büyük ürünler) ve hafta sonu Pazar. Depo ahırın önünde yığın olarak görünür.

export const FARM_SCENES: Record<string, SceneMeta> = {
  harvest: { title: 'Hasat günü', verb: 'hasadı birlikte kaldırmak', reward: { coins: 15 } },
  market: { title: 'Pazar', verb: 'pazarda tezgâh kurmak', reward: { coins: 10 } },
};
// Ahırın önündeki kare: depo işlerinde (satış, teslim) avatar buraya yürür.

const TW = 64;
const TH = TW / 2;
const OX = (N * TW) / 2 + TW * 2;
const OY = TW * 2.6;
const WW = N * TW + TW * 4;
const WH = OY + N * TH + TW * 5;
const center = (r: number, c: number) => ({ x: OX + ((c - r) * TW) / 2, y: OY + ((c + r) * TH) / 2 });
const zOf = (r: number, c: number) => (r + c) * 10;
const stand = (i: number, side: number) => {
  const [r, c] = rc(i);
  const { x, y } = center(r, c);
  // Katman sırası durduğu kareye göredir: önündeki bina ve ağaç onu örter, arkasındakinin önünde durur (binanın üstünde görünmez).
  return { x: x + side * TW * 0.32, y: y + TH * 0.36, z: zOf(r, c) + 8 };
};
function tileAt(px: number, py: number) {
  const dx = (px - OX) / (TW / 2);
  const dy = (py - OY) / (TH / 2);
  const c = Math.round((dy + dx) / 2);
  const r = Math.round((dy - dx) / 2);
  return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1;
}
// Manzara (2040×2880, dik): göksüz ve ufuksuz, nesnelerle aynı izometrik açıda çizilmiş bir vadi. Ortadaki eşkenar dörtgen
// çayır (merkez 1033, 1412; genişlik 1275 px) 28x28 arazinin tamamıdır; çevresinde dere, göletler, kayalar ve her yöne uzanan
// orman vardır. Resim dik telefonda en uzak görünümde bile ekranı kaplar; kamera resmin dışını göstermez.
// Dekoratif çevre bu resimdir ve oyun arazisinden bağımsızdır: arazi satın alındıkça yalnız karelerin içeriği değişir.
const BG_K = (N * TW) / 1275;
const BG = (() => {
  const c = center((N - 1) / 2, (N - 1) / 2);
  return { x: c.x - 1032.75 * BG_K, y: c.y - 1412.25 * BG_K, w: 2040 * BG_K, h: 2880 * BG_K };
})();
const SKY = '#42602A'; // resmin dışı hiç görünmez; yine de orman tonu
const FAR = '#42602A';

// Varsayılan görünüm iç çiftliğe (10x10) sığar; dış araziler sürükleyerek gezilir.
const BOUNDS = {
  x0: center(OFF + INNER - 1, OFF).x - TW / 2 - 4,
  x1: center(OFF, OFF + INNER - 1).x + TW / 2 + 4,
  y0: center(OFF, OFF).y - TH / 2 - TW * 1.7,
  y1: center(OFF + INNER - 1, OFF + INNER - 1).y + TH / 2 + TW * 0.4,
};
// Varsayılan kamera, çiftin sahip olduğu arazinin tamamını ortalar (yalnız iç 10x10'u değil): yeni çiftlikte kullanılan köşe,
// büyümüş çiftlikte satın alınan dış parseller de dengeli görünür.
const ownBoundsCache = new WeakMap<Tile[], typeof BOUNDS>();
function ownBounds(f: Farm) {
  let b = ownBoundsCache.get(f.tiles);
  if (b) return b;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  f.tiles.forEach((t, i) => {
    if (t.k === 'locked') return;
    const [r, c] = rc(i);
    const p = center(r, c);
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y);
    y1 = Math.max(y1, p.y);
  });
  if (x0 === Infinity) b = BOUNDS;
  else {
    // çok küçük çiftlikte aşırı yakınlaşmasın: en az 7 kare genişlik
    const mid = (x0 + x1) / 2;
    const half = Math.max((x1 - x0) / 2 + TW / 2 + 6, TW * 3.5);
    b = { x0: mid - half, x1: mid + half, y0: y0 - TH / 2 - TW * 1.7, y1: y1 + TH / 2 + TW * 0.5 };
  }
  ownBoundsCache.set(f.tiles, b);
  return b;
}
// Bütün arazi (28x28): sürükleme buraya kadar
const FULL = {
  x0: center(N - 1, 0).x - TW / 2,
  x1: center(0, N - 1).x + TW / 2,
  y0: OY - TH / 2 - TW * 1.2,
  y1: center(N - 1, N - 1).y + TH / 2 + TW * 0.4,
};

// Üst bilgi hapları (krem, yumuşak gölge): yeni minyatür tasarım diliyle uyumlu.
const HUD_INK = '#3E2C24';
const HUD_PILL = {
  height: 34,
  borderRadius: 17,
  backgroundColor: 'rgba(255,250,240,0.96)',
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  paddingHorizontal: 10,
  shadowColor: '#3C2814',
  shadowOpacity: 0.22,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 3 },
  elevation: 4,
};
const HUD_CHIP = { ...HUD_PILL, height: 26, borderRadius: 13, paddingHorizontal: 8, gap: 4 };
const HUD_NUM = { color: HUD_INK, fontFamily: 'DMSans_700Bold', fontSize: 12.5 };
type Phase = 'gundogumu' | 'gunduz' | 'gunbatimi' | 'gece';
// Dört atmosfer (telefonun yerel saati): 05.30–08.00 gün doğumu, 08.00–17.30 gündüz, 17.30–19.30 gün batımı, kalanı gece.
const dayPhase = (now: number): Phase => {
  const d = new Date(now);
  const h = d.getHours() + d.getMinutes() / 60;
  return h >= 5.5 && h < 8 ? 'gundogumu' : h >= 8 && h < 17.5 ? 'gunduz' : h >= 17.5 && h < 19.5 ? 'gunbatimi' : 'gece';
};
const PHASE_TINT: Record<Phase, string | null> = {
  gundogumu: 'rgba(255,196,170,0.07)', // hafif şeftali sabah (renkleri soldurmaz)
  gunduz: null,
  gunbatimi: 'rgba(255,140,50,0.08)', // hafif altın akşam (renkleri soldurmaz)
  gece: 'rgba(20,40,110,0.24)', // mavi gece: aydınlık, çiftlik rahat seçilir
};

// Yaşayan dünya: bacadan duman, çeşmede su, kelebekler; gece ateş böcekleri. Hepsi yerel sürücüyle döner, çiftliği yeniden çizdirmez.
function useLoop(make: (v: Animated.Value) => Animated.CompositeAnimation, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(make(v));
    const id = setTimeout(() => a.start(), delay);
    return () => {
      clearTimeout(id);
      a.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return v;
}
function Puff({ x, y, z, delay }: { x: number; y: number; z: number; delay: number }) {
  const v = useLoop(
    (q) => Animated.timing(q, { toValue: 1, duration: 3600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    delay,
  );
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - 4.5,
        top: y - 4.5,
        width: 9,
        height: 9,
        borderRadius: 5,
        backgroundColor: '#F4F1EC',
        zIndex: z,
        opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.6, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) },
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 7] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.7] }) },
        ],
      }}
    />
  );
}
function Drop({ x, y, z, delay, fall }: { x: number; y: number; z: number; delay: number; fall: number }) {
  const v = useLoop((q) => Animated.timing(q, { toValue: 1, duration: 900, easing: Easing.in(Easing.quad), useNativeDriver: true }), delay);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - 1.2,
        top: y,
        width: 2.4,
        height: 4,
        borderRadius: 1.2,
        backgroundColor: '#EAF6FF',
        zIndex: z,
        opacity: v.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 0.95, 0.9, 0] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, fall] }) }],
      }}
    />
  );
}
function Butterfly({ x, y, k }: { x: number; y: number; k: number }) {
  const R = TW * (1.6 + (k % 3) * 0.7);
  const fly = useLoop(
    (q) => Animated.timing(q, { toValue: 4, duration: 26000 + k * 3100, easing: Easing.linear, useNativeDriver: true }),
    k * 900,
  );
  const flap = useLoop((q) =>
    Animated.sequence([
      Animated.timing(q, { toValue: 1, duration: 170, useNativeDriver: true }),
      Animated.timing(q, { toValue: 0, duration: 170, useNativeDriver: true }),
    ]),
  );
  const s = k % 2 ? 1 : -1;
  const col = ['#F7B34B', '#F28FB0', '#FFFFFF', '#9CC8F2'][k % 4];
  const wing = { width: 5, height: 7, borderRadius: 3, backgroundColor: col };
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        flexDirection: 'row',
        zIndex: 2500,
        transform: [
          { translateX: fly.interpolate({ inputRange: [0, 1, 2, 3, 4], outputRange: [0, R * s, R * 0.3 * s, -R * 0.8 * s, 0] }) },
          { translateY: fly.interpolate({ inputRange: [0, 1, 2, 3, 4], outputRange: [0, -R * 0.35, R * 0.3, -R * 0.15, 0] }) },
        ],
      }}
    >
      <Animated.View style={[wing, { transform: [{ scaleX: flap.interpolate({ inputRange: [0, 1], outputRange: [1, 0.25] }) }] }]} />
      <Animated.View style={[wing, { transform: [{ scaleX: flap.interpolate({ inputRange: [0, 1], outputRange: [1, 0.25] }) }] }]} />
    </Animated.View>
  );
}
function Firefly({ x, y, k }: { x: number; y: number; k: number }) {
  const v = useLoop(
    (q) =>
      Animated.sequence([
        Animated.timing(q, { toValue: 1, duration: 1100 + (k % 5) * 260, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(q, { toValue: 0, duration: 1300 + (k % 4) * 300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    k * 230,
  );
  return (
    <Animated.Image
      source={ART.isik.src}
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - 9,
        top: y - 9,
        width: 18,
        height: 18,
        zIndex: 3003,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.05, 1] }),
        transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, k % 2 ? 6 : -6] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
        ],
      }}
    />
  );
}
// Bacası olan çizimler: bacanın ucu (genişliğe göre merkezden kayma, yüksekliğe göre alttan uzaklık).
const SMOKE: Record<string, [number, number]> = { house: [0.13, 0.97], firin: [0.21, 0.93], kahveci: [-0.2, 0.95] };
const Ambient = memo(
  function Ambient({ sprs, phase, cx, cy }: { sprs: Spr[]; phase: Phase; cx: number; cy: number }) {
    // Gündüz ara sıra kuş cıvıltısı (kısık; ses kapalıysa çalmaz).
    useEffect(() => {
      if (phase === 'gece') return;
      const t = setInterval(() => sfxAmbient('kus', 0.6, 20000), 38000);
      const first = setTimeout(() => sfxAmbient('kus', 1, 0), 4000);
      return () => {
        clearInterval(t);
        clearTimeout(first);
      };
    }, [phase]);
    const out: ReactNode[] = [];
    for (const sp of sprs) {
      const a = ART[sp.art];
      if (!a) continue;
      const h = sp.w * a.h;
      // Ev hep tüter. Atölyeler yalnız üretirken: bacası olan bacadan, olmayan çatısından hafif buhar çıkarır.
      const sm = sp.art === 'house' ? SMOKE.house : sp.busy ? (SMOKE[sp.art] ?? ([0, 0.92] as [number, number])) : null;
      if (sm)
        for (let k = 0; k < (SMOKE[sp.art] ? 3 : 2); k++)
          out.push(<Puff key={`m${sp.key}${k}`} x={sp.x + sp.w * sm[0]} y={sp.y - h * sm[1]} z={Math.floor(sp.z) + 1} delay={k * 1200} />);
      if (sp.art === 'fountain')
        for (let k = 0; k < 4; k++)
          out.push(
            <Drop
              key={`w${sp.key}${k}`}
              x={sp.x + (k - 1.5) * sp.w * 0.09}
              y={sp.y - h * 0.78}
              z={Math.floor(sp.z) + 1}
              delay={k * 230}
              fall={h * 0.32}
            />,
          );
    }
    if (phase === 'gece')
      for (let k = 0; k < 44; k++) {
        const v = Math.imul(k + 3, 2654435761) >>> 0;
        out.push(
          <Firefly
            key={`f${k}`}
            k={k}
            x={cx + (((v >>> 4) % 200) - 100) * (TW / 13)}
            y={cy + (((v >>> 12) % 200) - 100) * (TW / 22) - TW * 0.4}
          />,
        );
      }
    else
      for (let k = 0; k < 4; k++) {
        const v = ((k + 5) * 2654435761) >>> 0;
        if (k < 3) out.push(<Bird key={`k${k}`} k={k} cx={cx} cy={cy} />);
        out.push(
          <Butterfly key={`b${k}`} k={k} x={cx + (((v >>> 4) % 200) - 100) * (TW / 40)} y={cy + (((v >>> 12) % 200) - 100) * (TW / 70)} />,
        );
      }
    return <>{out}</>;
  },
  (a, b) =>
    a.phase === b.phase &&
    a.cx === b.cx &&
    a.cy === b.cy &&
    a.sprs.length === b.sprs.length &&
    a.sprs.every((x, i) => x.key === b.sprs[i].key && x.x === b.sprs[i].x && x.y === b.sprs[i].y && x.art === b.sprs[i].art),
);
const GRASS = '#A9D46C';
const GREEN = '#5FA83A';
const INK = '#2B1D22';
const MUTED = '#8A7479';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Shop = 'crop' | 'animal' | 'building' | 'workshop' | 'tree' | 'decor';
// Dükkandan seçilen, yere konacak şey: sonraki dokunuş o kareye yerleştirir.
type Placing =
  | { a: 'plant'; crop: CropId }
  | { a: 'build'; item: BuildingId }
  | { a: 'tree'; item: TreeId }
  | { a: 'decor'; item: DecorId }
  | { a: 'move'; from: number } // yerleştirilmiş bir şeyi taşı
  | { a: 'unstore'; key: DecorId } // depoya kaldırılmış süsü yere koy
  | { a: 'unbox'; g: string } // depoya kaldırılmış tarla, patika, ağaç, bina ya da hayvanı yere koy (o türden bitene kadar sürer)
  | { a: 'pave' } // patika döşe: kapatılana kadar her dokunuş bir kare döşer
  | { a: 'moveBarn'; what?: 'house' }; // depoyu ya da evi (2x2) taşı
// Arayüzdeki ekin simgesi: tarla karesi değil, hasat edilmiş ürünün kendisi (başak demeti, havuç…). Diğerleri kendi çizimi.
const iconArt = (k: string) => ((CROPS as Record<string, unknown>)[k] ? (stockArt(k) ?? ART[k]) : ART[k]);
type Spr = {
  key: string;
  art: string;
  x: number;
  y: number;
  w: number;
  z: number;
  o?: number;
  flip?: boolean; // yatay çevrilmiş (yabani ağaç ve kayalarda çeşitlilik)
  sh?: number; // temas gölgesi: genişlik çarpanı (yoksa gölge çizilmez)
  sway?: boolean; // rüzgârda hafifçe sallanır (ağaçlar)
  live?: { x0: number; x1: number; y0: number; y1: number; door?: { x: number; y: number } }; // canlı hayvan: dolaşabileceği alan
  busy?: boolean; // atölye şu an üretiyor: baca tüter, bina hafifçe çalışır gibi kıpırdar
  glow?: number; // gece ışığı: çizimin yüksekliğine göre ışığın merkezi (0 alt, 1 üst)
  wall?: { kind: WallKind; mask: number; flowers?: boolean; theme?: number };
};

// Binaların içi: hayvanların ayak noktaları (kaynak çizimin pikselinde, arkadan öne sıralı) ve çizimdeki genişlikleri.
const PENS: Partial<Record<string, { sw: number; sh: number; slots: [number, number][]; px: Record<string, number> }>> = {
  // Yeni çizimlerde hayvanlar binanın önündeki avluda durur (ön çit katmanı yok).
  agil: {
    sw: 440,
    sh: 343,
    slots: [
      [120, 262],
      [215, 285],
      [165, 302],
    ],
    px: { koyun: 96, inek: 112, keci: 92 },
  },
  inekahiri: {
    sw: 440,
    sh: 355,
    slots: [
      [140, 262],
      [250, 274],
      [195, 304],
    ],
    px: { inek: 120 },
  },
  keciagili: {
    sw: 440,
    sh: 332,
    slots: [
      [110, 238],
      [215, 252],
      [160, 278],
    ],
    px: { keci: 92 },
  },
  kumes: {
    sw: 345,
    sh: 355,
    slots: [
      [310, 318],
      [60, 332],
      [130, 352],
    ],
    px: { tavuk: 62 },
  },
};

function sprites(f: Farm, now: number): Spr[] {
  const barnAt = barnTile(f);
  const houseAt = houseTile(f);
  const giftAt = giftTile(f);
  const out: Spr[] = [];
  f.tiles.forEach((t, i) => {
    const [r, c] = rc(i);
    const { x, y } = center(r, c);
    const up = { x, y: y + TH * 0.32, z: zOf(r, c) + 6 };
    // Sürülmüş toprak yere yapışık bir çizim: hiçbir şeyi örtmemeli, bu yüzden zeminin hemen üstünde (en altta) çizilir;
    // kendi aralarında arkadan öne sıralı kalsınlar diye küçük bir kesir eklenir.
    // Toprak ızgaraya tam oturan bir dokudur (komşularıyla birleşir); ekin onun üstüne ayrı çizilir.
    const soil = { key: `g${i}`, art: 'soil', x, y: y + TH / 2 + 0.5, w: TW + 1, z: 3 + (r + c) / 1000 };
    if (t.k === 'soil') out.push({ ...soil, key: `s${i}` });
    // Taş patika da ızgaraya tam oturan dokudur: yan yana döşenenler kesintisiz yol olur.
    if (t.k === 'path') out.push({ key: `s${i}`, art: 'yol_tas', x, y: y + TH / 2 + 0.5, w: TW + 1, z: 2 + (r + c) / 1000 });
    if (t.k === 'crop') {
      const p = Math.min(1, (now - t.at) / Math.max(1, t.ready - t.at));
      out.push(soil);
      out.push({
        key: `s${i}`,
        art: cropReady(t, now) ? t.crop : p < 0.35 ? 'sprout' : ART[`g_${t.crop}`] ? `g_${t.crop}` : 'young', // filiz → ekine özel genç bitki → olgun
        x,
        y: y + TH * 0.42,
        z: zOf(r, c) + 5,
        w: TW * 0.9,
        sway: true, // ekinler rüzgârda hafifçe dalgalanır
      });
    }
    if (t.k === 'animal')
      out.push({
        key: `s${i}`,
        art: t.item,
        ...up,
        w: TW * ANIMALS[t.item].w,
        sh: 0.9,
        live: { x0: up.x - TW * 0.16, x1: up.x + TW * 0.16, y0: up.y - TH * 0.16, y1: up.y + TH * 0.16 },
      });
    // Yabani arazi: satılık dış arazide ne yetişiyorsa görünür (boşlukta durmasın); satın alınınca aynı ağaç ve kayalar
    // temizlenmeyi bekler.
    // Satın alınmamış arazide ağaçlar her karede değil, korular halinde görünür (3x3'lük bölgelerin yaklaşık üçte ikisi açıklıktır):
    // çiftliğin çevresinde duvar gibi dizilmez. Arazi alınınca üstündekiler yine eskisi gibi temizlenmeyi bekler.
    const grove = (Math.imul(Math.floor(r / 3) * 31 + Math.floor(c / 3) + 5, 2654435761) >>> 0) % 100 < 30;
    const wild = t.k === 'wild' ? t.item : t.k === 'locked' && isOuter(i) && grove ? wildAt(i) : null;
    if (wild) {
      const w = WILD[wild];
      // Aynı iki ağaç kopya gibi durmasın: kareye göre sabit bir boy (%82–%118) ve yön.
      const v = (i * 2654435761) >>> 0;
      out.push({
        key: t.k === 'wild' ? `s${i}` : `w${i}`,
        art: ART[w.art] ? w.art : w.alt,
        ...up,
        w: TW * w.w * (0.82 + ((v >>> 8) % 37) / 100),
        flip: (v >>> 4) % 2 === 1,
        sh: 0.7,
      });
    }
    if (t.k === 'tree')
      out.push({ key: `s${i}`, art: ART[t.item] ? t.item : 'tree', ...up, w: TW * TREES[t.item].w, sh: 0.6, sway: true, flip: !!t.fl });
    if (t.k === 'building') {
      // Binalar kendi karesinden az taşar: yan yana kurulanlar üst üste binmez.
      const bw = TW * Math.min(BUILDINGS[t.item].w, 1.3);
      const by = up.y + TH * 0.25;
      out.push({ key: `s${i}`, art: t.item, ...up, y: by, w: bw, sh: 0.95, glow: 0.3, flip: !!t.fl });
      const pen = PENS[t.item];
      if (pen) {
        // Hayvanlar binanın içinde durur: çizimdeki yerlerine konur, ön çit üstlerine yeniden çizilir.
        const bh = bw * ART[t.item].h;
        t.res.forEach((r, k) => {
          const [sx, sy] = pen.slots[k % pen.slots.length];
          out.push({
            key: `s${i}r${k}`,
            art: r.id,
            x: up.x - bw / 2 + (sx / pen.sw) * bw,
            y: by - bh + (sy / pen.sh) * bh,
            z: up.z + 1 + sy / 1000,
            w: ((pen.px[r.id] ?? 60) / pen.sw) * bw,
            // Avlu: çizimdeki hayvan yerlerinin çevresi. Hayvan bu kutunun dışına çıkmaz (binaya ve çite girmez).
            live: (() => {
              const xs = pen.slots.map((q) => q[0]);
              const ys = pen.slots.map((q) => q[1]);
              const wx = (v: number) => up.x - bw / 2 + (v / pen.sw) * bw;
              const wy = (v: number) => by - bh + (v / pen.sh) * bh;
              return {
                x0: wx(Math.min(...xs) - 14),
                x1: wx(Math.max(...xs) + 14),
                y0: wy(Math.min(...ys) - 6),
                y1: wy(Math.max(...ys) + 6),
                door: t.item === 'kumes' ? { x: wx(250), y: wy(300) } : undefined,
              };
            })(),
          });
        });
      }
    }
    if (t.k === 'decor') {
      const wall = DECOR[t.item].wall;
      if (wall) {
        // Aynı türden komşularla birleşir: 1 arka sağ, 2 ön sağ, 4 ön sol, 8 arka sol.
        const same = (rr: number, cc: number) => {
          if (rr < 0 || cc < 0 || rr >= N || cc >= N) return false;
          const q = f.tiles[rr * N + cc];
          return q?.k === 'decor' && DECOR[q.item].wall === wall; // çiçekli ve düz olan da birleşir
        };
        const mask = (same(r - 1, c) ? 1 : 0) | (same(r, c + 1) ? 2 : 0) | (same(r + 1, c) ? 4 : 0) | (same(r, c - 1) ? 8 : 0);
        out.push({
          key: `s${i}`,
          art: 'fence',
          x,
          y,
          z: zOf(r, c) + 6,
          w: TW,
          wall: { kind: wall, mask, flowers: DECOR[t.item].flowers, theme: f.wt ?? 0 },
        });
      } else
        out.push({
          key: `s${i}`,
          art: DECOR[t.item].sp,
          ...up,
          w: TW * Math.min(DECOR[t.item].w, DECOR[t.item].station ? 1.22 : 1.4),
          sh: 0.85,
          sway: ['agac', 'cam', 'sogut', 'lavanta', 'gulcali', 'cicekbahce', 'kalpcali'].includes(t.item),
          flip: !!t.fl,
          busy: DECOR[t.item].station ? stationJobs(f, t.item as Station).some((j) => j.at <= now && j.ready > now) : undefined,
          glow: DECOR[t.item].station
            ? 0.32
            : t.item === 'lamba'
              ? 0.82
              : t.item === 'kampatesi'
                ? 0.3
                : t.item === 'iskele'
                  ? 0.8
                  : t.item === 'golet'
                    ? 0.75
                    : undefined,
        });
    }
    if (i === giftAt && ART.sepet) out.push({ key: `s${i}`, art: 'sepet', ...up, y: up.y + TH * 0.2, w: TW * 0.95, flip: !!f.ff?.gift });
    if (t.k === 'fixed') {
      const [ar, ac] = rc(t.item === 'barn' ? barnAt : houseAt);
      if (r === ar && c === ac) {
        const a = center(ar, ac);
        const back = center(ar - 1, ac - 1);
        out.push({
          key: `s${i}`,
          art: t.item,
          x: (a.x + back.x) / 2,
          y: a.y + TH * 0.55,
          z: zOf(ar, ac) + 6,
          w: TW * 2.05,
          sh: 0.95,
          glow: t.item === 'house' ? 0.36 : undefined,
          flip: !!f.ff?.[t.item],
        });
      }
    }
  });
  return out;
}

// Çiftliğin çevresi: yalnızca süs.
// Sipariş posta kutusu: çiftliğin ön (sol alt) kenarının hemen dışında, toprak yolun başında sabit durur.
// Dokununca sipariş defteri açılır; teslim edilen siparişin sahibi çift yoldan yürüyerek buraya gelir.
const MAIL = (() => {
  const B = center(N - 1, N - 1);
  return { x: B.x - TW * 1.25, y: B.y + TH / 2 - TW * 0.15, z: zOf(N, N) + 40, w: TW * 0.72 };
})();
// Çiftçi pazarı tezgâhı: posta kutusunun karşısında, ön köşenin sağında sabit durur. Dokununca pazar açılır.
const STALL = (() => {
  const B = center(N - 1, N - 1);
  return { x: B.x + TW * 1.6, y: B.y + TH / 2 + TW * 0.45, z: zOf(N, N) + 40, w: TW * 1.7 };
})();
const stallHit = (wx: number, wy: number) =>
  Math.abs(wx - STALL.x) < STALL.w * 0.5 && wy < STALL.y + TW * 0.1 && wy > STALL.y - STALL.w * 0.85 - TW * 0.7;
const MAIL_FROM = { x: MAIL.x - TW * 0.25, y: MAIL.y + TW * 4 }; // yolun aşağısı: müşteriler buradan gelir, buraya döner
const mailHit = (wx: number, wy: number) => Math.abs(wx - MAIL.x) < TW * 0.45 && wy < MAIL.y + TW * 0.15 && wy > MAIL.y - TW * 1.75;
// Bekleyen çiftlerin yeri: posta kutusunun solunda, kenar boyunca yan yana (en çok 3 sipariş).
const visitSlot = (k: number) => {
  const dx = -(1.2 + 1.45 * k) * TW;
  return { x: MAIL.x + dx, y: MAIL.y + dx * 0.5 + TW * 0.18 };
};
const visitHit = (k: number, wx: number, wy: number) => {
  const p = visitSlot(k);
  return Math.abs(wx - p.x) < TW * 0.78 && wy < p.y + TW * 0.25 && wy > p.y - TW * 1.9;
};
// Teslim sırasında avatarın yürüdüğü kare: girişe en yakın köşe.
const VISIT_TILE = (N - 1) * N + (N - 3);
type Leaving = { id: string; who: string; slot: number };
// Her siparişin çifti aynı görünsün diye yüzler sipariş kimliğiyle saklanır.
const visitFaces = new Map<string, { f: Profile; m: Profile }>();
const facesOf = (id: string) => {
  let v = visitFaces.get(id);
  if (!v) {
    const mk = (g: 'f' | 'm') => ({ gender: g, avatar: { kind: 'art', opts: randomArt(g) } }) as unknown as Profile;
    v = { f: mk('f'), m: mk('m') };
    visitFaces.set(id, v);
  }
  return v;
};

const SCENERY: Spr[] = [
  { key: 'mail', art: 'posta', x: MAIL.x, y: MAIL.y, w: MAIL.w, z: MAIL.z },
  { key: 'stall', art: 'pazar', x: STALL.x, y: STALL.y, w: STALL.w, z: STALL.z },
];

// Çizim listesi her değişiklikte yeniden kurulur; değeri aynı kalan nesne yeniden çizilmez.
function sameSpr(p: { s: Spr }, q: { s: Spr }) {
  const a = p.s;
  const b = q.s;
  return (
    a === b ||
    (a.art === b.art &&
      a.x === b.x &&
      a.y === b.y &&
      a.z === b.z &&
      a.w === b.w &&
      a.o === b.o &&
      a.flip === b.flip &&
      a.sh === b.sh &&
      a.sway === b.sway &&
      a.busy === b.busy &&
      a.wall?.kind === b.wall?.kind &&
      a.wall?.mask === b.wall?.mask &&
      a.wall?.flowers === b.wall?.flowers &&
      a.wall?.theme === b.wall?.theme)
  );
}
// Rüzgâr: bütün ağaçlar tek bir zamanlayıcıyı paylaşır (yerel sürücü); her ağaç kökünden, kendi genliğiyle hafifçe sallanır.
const WIND = new Animated.Value(0);
let windOn = false;
function startWind() {
  if (windOn) return;
  windOn = true;
  Animated.loop(
    Animated.sequence([
      Animated.timing(WIND, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(WIND, { toValue: -1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]),
  ).start();
}
function SwayImg({ s, src, h }: { s: Spr; src: ImageSourcePropType; h: number }) {
  const amp = 0.9 + ((s.x * 7 + s.y * 13) % 9) / 10; // 0,9–1,7 derece
  const rot = WIND.interpolate({ inputRange: [-1, 1], outputRange: [`-${amp}deg`, `${amp}deg`] });
  return (
    <Animated.Image
      source={src}
      style={{
        position: 'absolute',
        left: s.x - s.w / 2,
        top: s.y - h,
        width: s.w,
        height: h,
        zIndex: Math.floor(s.z),
        opacity: s.o ?? 1,
        transformOrigin: 'bottom',
        transform: [{ rotate: rot }],
      }}
    />
  );
}
const SpriteImg = memo(function SpriteImg({ s }: { s: Spr }) {
  const a = ART[s.art];
  const skin = (FEST_LIVE && FEST_SKIN[s.art]) || (LOOK ? SEASON_SKIN[LOOK]?.[s.art] : undefined);
  if (s.wall)
    return (
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: s.x - WALL_BOX.cx, top: s.y - WALL_BOX.cy, zIndex: Math.floor(s.z), opacity: s.o ?? 1 }}
      >
        <Wall
          kind={s.wall.kind}
          mask={s.wall.mask}
          flowers={s.wall.flowers}
          theme={s.wall.theme}
          snow={LOOK === 'kis'}
          lights={FEST_LIVE}
        />
      </View>
    );
  if (!a) return null;
  const h = s.w * a.h;
  const img = (
    <Image
      source={skin ?? a.src}
      style={{
        position: 'absolute',
        left: s.x - s.w / 2,
        top: s.y - h,
        width: s.w,
        height: h,
        zIndex: Math.floor(s.z),
        opacity: s.o ?? 1,
        transform: s.flip ? [{ scaleX: -1 }] : undefined,
      }}
    />
  );
  if (!s.sh) return img;
  const body = s.sway ? (
    <SwayImg s={s} src={skin ?? a.src} h={h} />
  ) : s.busy ? (
    // Çalışan atölye: çok hafif, yavaş bir kabarıp inme (boşta duran bina kıpırdamaz)
    <Animated.Image
      source={skin ?? a.src}
      style={{
        position: 'absolute',
        left: s.x - s.w / 2,
        top: s.y - h,
        width: s.w,
        height: h,
        zIndex: Math.floor(s.z),
        opacity: s.o ?? 1,
        transformOrigin: 'bottom',
        transform: [
          { scaleX: s.flip ? -1 : 1 },
          { scaleY: GLOW.interpolate({ inputRange: [0, 1], outputRange: [1, 1.022] }) },
          { scaleX: GLOW.interpolate({ inputRange: [0, 1], outputRange: [1, 0.992] }) },
        ],
      }}
    />
  ) : (
    img
  );
  // Temas gölgesi: ışık sağ üstten gelir, gölge nesnenin dibinde hafif sola düşer. Zeminin üstünde, bütün nesnelerin altında.
  const sw = s.w * s.sh * 1.1;
  return (
    <>
      <Image
        source={ART.golge.src}
        style={{
          position: 'absolute',
          left: s.x - sw / 2 - s.w * 0.05,
          top: s.y - sw * 0.3,
          width: sw,
          height: sw * ART.golge.h,
          zIndex: 4,
          opacity: (s.o ?? 1) * 0.85,
        }}
      />
      {body}
    </>
  );
}, sameSpr);

// Siparişi almaya gelen çift. 'wait': yoldan yürüyüp girişte bekler, üstlerinde sepet balonu zıplar (dokununca teslim).
// 'thanks': sepeti alır, sevinçle zıplayıp teşekkür eder, sonra yoldan geri döner.
function Visitors({
  id,
  who,
  slot,
  mode,
  walkIn,
  onGone,
}: {
  id: string;
  who: string;
  slot: number;
  mode: 'wait' | 'thanks';
  walkIn: boolean;
  onGone?: () => void;
}) {
  const faces = facesOf(id);
  // Yeni hazırlanan siparişte ilk karede yolun aşağısında belirirler; hedef sonraki karede verilir ki yürüyerek gelsinler.
  const [started, setStarted] = useState(!walkIn);
  const [here, setHere] = useState(!walkIn);
  const [going, setGoing] = useState(false);
  useEffect(() => {
    if (started) return;
    const t = setTimeout(() => setStarted(true), 60);
    return () => clearTimeout(t);
  }, [started]);
  useEffect(() => {
    if (mode !== 'thanks') return;
    const t = setTimeout(() => setGoing(true), 2400);
    return () => clearTimeout(t);
  }, [mode]);
  // Bekleme balonu: hafifçe zıplar.
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: -6, duration: 450, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 450, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);
  const p = visitSlot(slot);
  const at = started && !going;
  const fx = at ? p.x - TW * 0.3 : MAIL_FROM.x - TW * 0.25;
  const mx = at ? p.x + TW * 0.32 : MAIL_FROM.x + TW * 0.3;
  const y = at ? p.y : MAIL_FROM.y;
  const z = MAIL.z + 20 - slot * 2;
  const thanks = mode === 'thanks' && !going;
  const basket =
    mode === 'thanks' ? (
      <Image source={ART.sepet_dolu.src} style={{ position: 'absolute', left: 40, top: 34, width: 24, height: 23 }} resizeMode="contain" />
    ) : null;
  return (
    <>
      <WorldChar profile={faces.f} name={who} x={fx} y={y} z={z} hop={thanks} say={thanks ? 'Teşekkürler!' : undefined} />
      <WorldChar
        profile={faces.m}
        name={who}
        x={mx}
        y={y + 3}
        z={z + 1}
        hop={thanks}
        tag={going ? undefined : who}
        tool={basket}
        onArrive={() => {
          if (!started) return;
          if (going) onGone?.();
          else setHere(true);
        }}
      />
      {mode === 'wait' && here && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: p.x - 19,
            top: p.y - 128,
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: '#fff',
            borderWidth: 2,
            borderColor: GREEN,
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9000,
            transform: [{ translateY: bob }],
          }}
        >
          <Image source={ART.sepet_dolu.src} style={{ width: 24, height: 23 }} resizeMode="contain" />
        </Animated.View>
      )}
      {thanks && (
        <View pointerEvents="none" style={{ position: 'absolute', left: p.x - 12, top: p.y - 112, zIndex: 9000 }}>
          <Ionicons name="heart" size={24} color="#E8516A" />
        </View>
      )}
    </>
  );
}

// memo: kaydırma ve sürükleme sırasında (çiftlik değişmediği sürece) 800 karelik zemin yeniden çizilmez.
const tilePts = (r: number, c: number) => {
  const { x, y } = center(r, c);
  return `${x},${y - TH / 2} ${x + TW / 2},${y} ${x},${y + TH / 2} ${x - TW / 2},${y}`;
};
// Zemin yalnızca karenin türüne (çim, yol, kapalı, diğer) bağlıdır. Ekme, sulama, toplama zemini değiştirmez;
// bu imza aynı kaldıkça 784 karelik zemin yeniden çizilmez (sürükleyerek ekerken takılmanın ana nedeni buydu).
const groundSigs = new WeakMap<Tile[], string>();
const groundSig = (f: Farm) => {
  let v = groundSigs.get(f.tiles);
  if (v === undefined) {
    v = f.tiles.map((t) => (t.k === 'grass' ? 'g' : t.k === 'path' ? 'p' : t.k === 'locked' ? 'l' : 'o')).join('');
    groundSigs.set(f.tiles, v);
  }
  return v;
};
// Seçili / hedef karenin vurgusu ayrı, küçük bir katmandır: parmak kare değiştirdikçe yalnızca bu çizilir.
// Ekime uygun tarlalar: tohum seçiliyken (ya da sürüklenirken) boş tarlalar altın ışıkla yanıp söner.
function SoilHint({ f }: { f: Farm }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  const list = f.tiles.map((t, i) => (t.k === 'soil' ? i : -1)).filter((i) => i >= 0);
  if (!list.length) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, zIndex: 5, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }}
    >
      <Svg width={WW} height={WH}>
        {list.map((j) => (
          <Polygon
            key={j}
            points={tilePts(...rc(j))}
            fill="rgba(255,232,140,0.38)"
            stroke="#FFE9A0"
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        ))}
      </Svg>
    </Animated.View>
  );
}
// Çoklu seçimde seçili kareler: zeytin yeşili çerçeve ve hafif dolgu.
function PickHint({ tiles }: { tiles: number[] }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: 5 }}>
      <Svg width={WW} height={WH}>
        {tiles.map((j) => (
          <Polygon
            key={j}
            points={tilePts(...rc(j))}
            fill="rgba(108,126,67,0.35)"
            stroke="#F3F6E4"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        ))}
      </Svg>
    </View>
  );
}
function GroundHi({ f, sel }: { f: Farm; sel: number | null }) {
  // sel arazinin dışına düşebilir (ör. sürüklenen binanın çatısından tutulduğunda): o zaman vurgu yok.
  const hiTiles = sel === null || !f.tiles[sel] ? [] : f.tiles[sel].k === 'locked' ? parcelTiles(f, sel) : [sel];
  if (!hiTiles.length) return null;
  return (
    <Svg width={WW} height={WH} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      {hiTiles.map((j) => (
        <Polygon
          key={`sel${j}`}
          points={tilePts(...rc(j))}
          fill="rgba(255,255,255,0.28)"
          stroke="#fff"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
// Zemin: çim çizilmez (manzaranın çayırı görünür); açılmamış parseller de boyanmaz, yalnız tabelayla belli olur.
// Yerleştirme kareleri (ızgara) yalnız düzenleme sırasında çizilir.
const GroundBase = memo(
  function GroundBase({ f, grid }: { f: Farm; grid: boolean }) {
    const pts = tilePts;
    return (
      <Svg width={WW} height={WH} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
        {grid &&
          f.tiles.map((t, i) => {
            if (t.k === 'locked') return null;
            const [r, c] = rc(i);
            const free = t.k === 'grass';
            return (
              <Polygon
                key={`g${i}`}
                points={pts(r, c)}
                fill={free ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0)'}
                stroke="rgba(255,255,255,0.55)"
                strokeWidth={0.8}
              />
            );
          })}
      </Svg>
    );
  },
  (a, b) => a.grid === b.grid && groundSig(a.f) === groundSig(b.f),
);
// Çimenin üstündeki doğal ayrıntılar: küçük çiçek öbekleri, otlar, taşlar ve açık/koyu yeşil yamalar. Boş çimene ve henüz
// açılmamış araziye serpilir; yerler kare numarasından türetilir (her açılışta aynı), bina ya da tarla kurulunca o karedeki kalkar.
const DECALS = ['z_papatya', 'z_kircicegi', 'z_dugun', 'z_cakil', 'z_gelincik', 'z_papatya', 'z_yosun', 'z_dugun'];
const GroundDecor = memo(
  function GroundDecor({ f }: { f: Farm }) {
    // Kışta çayır karla kaplıdır: yeşil yamalar, çiçek öbekleri ve otlar çizilmez (karın üstünde yapay yeşil parça kalmasın).
    if (LOOK === 'kis') return null;
    const out: ReactNode[] = [];
    f.tiles.forEach((t, i) => {
      if (t.k !== 'grass' && t.k !== 'locked') return;
      const v = ((i + 11) * 2654435761) >>> 0;
      const [r, c] = rc(i);
      const { x, y } = center(r, c);
      // geniş, yumuşak ton yamaları (yaklaşık 14 karede bir): çayır tek renk durmaz
      if (v % 14 === 0) {
        const light = (v >>> 4) % 2 === 0;
        const w = TW * (3.2 + ((v >>> 6) % 20) / 10);
        out.push(
          <Image
            key={`p${i}`}
            source={(light ? ART.acik : ART.golge).src}
            style={{ position: 'absolute', left: x - w / 2, top: y - w / 4, width: w, height: w / 2, opacity: light ? 0.5 : 0.3 }}
          />,
        );
      }
      // Seyrek ve dağınık: çayırın kendi dokusu zaten zengin; bunlar yalnız yer yer öne çıkan öbeklerdir.
      if (v % 100 >= 7) return;
      const art = DECALS[(v >>> 8) % DECALS.length];
      const a = ART[art];
      const w = TW * (0.38 + ((v >>> 12) % 26) / 100);
      const dx = (((v >>> 16) % 21) - 10) * (TW / 24);
      const dy = (((v >>> 20) % 11) - 5) * (TH / 12);
      out.push(
        <Image
          key={`d${i}`}
          source={a.src}
          style={{
            position: 'absolute',
            left: x + dx - w / 2,
            top: y + dy - w * a.h * 0.78,
            width: w,
            height: w * a.h,
            transform: (v >>> 3) % 2 ? [{ scaleX: -1 }] : undefined,
          }}
        />,
      );
    });
    return (
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: WW, height: WH }}>
        {out}
      </View>
    );
  },
  (a, b) => groundSig(a.f) === groundSig(b.f),
);
// Tarlalar: yan yana gelen tarlalar tek parça görünür. Dış kenara ince ahşap çerçeve, öne bakan kenarlara toprak yüzü,
// aradaki bölmelere ince çizgi çizilir. Toprak dokusunun (z 3) üstünde, ekinlerin altında durur.
const fieldSigs = new WeakMap<Tile[], string>();
const fieldSig = (f: Farm) => {
  let v = fieldSigs.get(f.tiles);
  if (v === undefined) {
    v = f.tiles.map((t) => (t.k === 'soil' || t.k === 'crop' ? '1' : '0')).join('');
    fieldSigs.set(f.tiles, v);
  }
  return v;
};
const FieldFrame = memo(
  function FieldFrame({ f }: { f: Farm }) {
    const is = (r: number, c: number) => {
      if (r < 0 || c < 0 || r >= N || c >= N) return false;
      const k = f.tiles[r * N + c].k;
      return k === 'soil' || k === 'crop';
    };
    const faces: ReactNode[] = [];
    const lines: ReactNode[] = [];
    const D = 4; // öne bakan toprak yüzünün yüksekliği
    f.tiles.forEach((t, i) => {
      if (t.k !== 'soil' && t.k !== 'crop') return;
      const [r, c] = rc(i);
      const { x, y } = center(r, c);
      const T = [x, y - TH / 2];
      const R = [x + TW / 2, y];
      const B = [x, y + TH / 2];
      const L = [x - TW / 2, y];
      if (!is(r + 1, c))
        faces.push(
          <Polygon key={`a${i}`} points={`${L[0]},${L[1]} ${B[0]},${B[1]} ${B[0]},${B[1] + D} ${L[0]},${L[1] + D}`} fill="#78543A" />,
        );
      if (!is(r, c + 1))
        faces.push(
          <Polygon key={`b${i}`} points={`${B[0]},${B[1]} ${R[0]},${R[1]} ${R[0]},${R[1] + D} ${B[0]},${B[1] + D}`} fill="#62442E" />,
        );
      const edge = (k: string, a: number[], b: number[], open: boolean) =>
        open
          ? lines.push(
              <Path key={`${k}${i}`} d={`M${a[0]},${a[1]} L${b[0]},${b[1]}`} stroke="#BA8C5C" strokeWidth={2.6} strokeLinecap="round" />,
              <Path
                key={`${k}h${i}`}
                d={`M${a[0]},${a[1] - 0.7} L${b[0]},${b[1] - 0.7}`}
                stroke="#DDB57E"
                strokeWidth={1}
                strokeLinecap="round"
              />,
            )
          : lines.push(<Path key={`${k}${i}`} d={`M${a[0]},${a[1]} L${b[0]},${b[1]}`} stroke="rgba(60,40,28,0.5)" strokeWidth={0.6} />);
      edge('t', T, R, !is(r - 1, c));
      edge('l', L, T, !is(r, c - 1));
      // ön kenarlar yalnız dışa bakıyorsa çizilir (iç bölme komşunun arka kenarıyla zaten çizildi)
      if (!is(r, c + 1)) edge('r', R, B, true);
      if (!is(r + 1, c)) edge('b', B, L, true);
    });
    if (!lines.length) return null;
    return (
      <Svg width={WW} height={WH} style={{ position: 'absolute', left: 0, top: 0, zIndex: 4 }} pointerEvents="none">
        {faces}
        {lines}
      </Svg>
    );
  },
  (a, b) => fieldSig(a.f) === fieldSig(b.f),
);
function Ground({ f, sel, grid }: { f: Farm; sel: number | null; grid: boolean }) {
  return (
    <>
      <GroundDecor f={f} />
      <GroundBase f={f} grid={grid} />
      <GroundHi f={f} sel={sel} />
    </>
  );
}

// Sürükleme katmanı. Parmak tarlaların üstünden geçerken bütün çiftlik yeniden çizilmez: hedef karenin vurgusu ve
// "buraya yapıldı" izi yalnızca bu küçük katmanda çizilir. Asıl sonuç (ekin, boş tarla…) kısa aralıklarla topluca işlenir.
type PaintApi = { hit: (i: number | null) => void; add: (i: number) => void; clearDone: () => void; reset: () => void };
const PaintLayer = forwardRef<PaintApi>(function PaintLayer(_p, ref) {
  const [st, setSt] = useState<{ hit: number | null; done: number[] }>({ hit: null, done: [] });
  useImperativeHandle(
    ref,
    () => ({
      hit: (i) => setSt((q) => (q.hit === i ? q : { ...q, hit: i })),
      add: (i) => setSt((q) => ({ ...q, done: [...q.done, i] })),
      clearDone: () => setSt((q) => (q.done.length ? { ...q, done: [] } : q)),
      reset: () => setSt({ hit: null, done: [] }),
    }),
    [],
  );
  if (st.hit === null && !st.done.length) return null;
  return (
    <Svg width={WW} height={WH} style={{ position: 'absolute', left: 0, top: 0, zIndex: 99990 }} pointerEvents="none">
      {st.done.map((j) => (
        <Polygon key={`d${j}`} points={tilePts(...rc(j))} fill="rgba(255,255,255,0.5)" />
      ))}
      {st.hit !== null && (
        <Polygon points={tilePts(...rc(st.hit))} fill="rgba(255,255,255,0.28)" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
      )}
    </Svg>
  );
});
// Sürüklenen şeyin yanındaki sayaç: kendi durumunu tutar, sayı değişince yalnızca bu etiket çizilir.
type CountApi = { set: (n: number) => void };
const SeedCount = forwardRef<CountApi, { cost: number; tool: boolean; top: number }>(function SeedCount({ cost, tool, top }, ref) {
  const [n, setN] = useState(0);
  useImperativeHandle(ref, () => ({ set: setN }), []);
  if (n <= 0) return null;
  return (
    <View
      style={{
        position: 'absolute',
        left: 28,
        top,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        borderWidth: 1.5,
        borderColor: '#EADBBB',
      }}
    >
      <Text
        maxFontSizeMultiplier={1.0}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={{ fontFamily: 'DMSans_700Bold', fontSize: 13, color: INK }}
      >
        {tool ? n : `${n} · ${(n * cost).toLocaleString('tr-TR')} altın`}
      </Text>
    </View>
  );
});

// Kapalı her parselin ortasında küçük tabela: ortak hasatla açılır.
function Signs({ f }: { f: Farm }) {
  const groups = new Map<string, number[]>();
  f.tiles.forEach((t, i) => {
    if (t.k !== 'locked') return;
    const p = parcelOf(i);
    groups.set(p, [...(groups.get(p) ?? []), i]);
  });
  // Dış arazide yalnızca çiftliğe komşu parsellerde tabela durur (manzara tabelayla dolmasın); uzaktakiler de dokununca alınır.
  const open = (j: number) => !!f.tiles[j] && f.tiles[j].k !== 'locked';
  const near = (i: number) => {
    const [r, c] = rc(i);
    return (r > 0 && open(i - N)) || (r < N - 1 && open(i + N)) || (c > 0 && open(i - 1)) || (c < N - 1 && open(i + 1));
  };
  for (const [p, ids] of [...groups.entries()]) if (isOuter(ids[0]) && !ids.some(near)) groups.delete(p);
  return (
    <>
      {[...groups.entries()].map(([p, ids]) => {
        const rs = ids.map((i) => rc(i)[0]);
        const cs = ids.map((i) => rc(i)[1]);
        const r = (Math.min(...rs) + Math.max(...rs)) / 2;
        const c = (Math.min(...cs) + Math.max(...cs)) / 2;
        const { x, y } = center(r, c);
        return (
          <Svg
            key={p}
            width={32}
            height={36}
            viewBox="0 0 32 36"
            style={{ position: 'absolute', left: x - 16, top: y + 4 - 36, zIndex: Math.round((r + c) * 10) + 6 }}
          >
            <Rect x={14.5} y={14} width={3} height={22} fill="#7A4E2A" />
            <Rect x={2} y={2} width={28} height={16} rx={3} fill="#C88A4E" stroke="#7A4E2A" strokeWidth={1.5} />
            <Ellipse cx={10} cy={10} rx={4.5} ry={4.5} fill="#8BC34F" stroke="#4F7F2A" />
            <Path d="M17 10h9 M21.5 5.5v9" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
          </Svg>
        );
      })}
    </>
  );
}

// ── Çiftlik göstergeleri (tek standart) ─────────────────────────────────────────────────────────────────────────────
// Tarla, ağaç, hayvan, barınak ve atölyede aynı küçük gösterge kullanılır; boşta duran binanın üstünde hiçbir şey olmaz.
//   ready: küçük ürün görseli + adet + yeşil hazır işareti. Dokununca toplanır. Zıplamaz; hafifçe parlar.
//   prog : ince ilerleme çubuğu + kalan süre (yakında ürün görseli de). Dokununca bina açılır.
//   water: küçük damla (partnerin ektiği susuz ekin).
// Ayrıntı kameraya göre değişir: uzakta yalnız küçük yeşil hazır noktası kalır, süren üretim hiç gösterilmez.
const GLOW = new Animated.Value(0);
let glowOn = false;
function startGlow() {
  if (glowOn) return;
  glowOn = true;
  Animated.loop(
    Animated.sequence([
      Animated.timing(GLOW, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(GLOW, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]),
  ).start();
}
type IndKind = 'ready' | 'prog' | 'water' | 'mail' | 'feed';
const Ind = memo(function Ind({
  x,
  y,
  z,
  kind,
  art,
  n,
  v,
  time,
  lod,
  k,
}: {
  x: number;
  y: number;
  z: number;
  kind: IndKind;
  art: string;
  n?: number;
  v?: number; // ilerleme 0..1
  time?: string;
  lod: 0 | 1 | 2; // 0 uzak, 1 olağan, 2 yakın
  k: number; // kameraya ters ölçek: ekrandaki boy sabit kalır
}) {
  const a = stockArt(art) ?? ART[art];
  const W = 120;
  const wrap = {
    position: 'absolute',
    left: x - W / 2,
    top: y - 40,
    width: W,
    height: 40,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: z,
    transformOrigin: 'bottom',
    transform: [{ scale: k }],
  } as const;
  const check = (d: number) => (
    <View
      style={{
        width: d,
        height: d,
        borderRadius: d / 2,
        backgroundColor: '#5E8A3A',
        borderWidth: 1.2,
        borderColor: '#FFFDF6',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name="checkmark" size={d * 0.62} color="#fff" />
    </View>
  );
  if (kind === 'water')
    return (
      <View pointerEvents="none" style={wrap}>
        <View
          style={{
            width: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: '#FFFDF6',
            borderWidth: 1,
            borderColor: '#8DB9D8',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="water" size={10} color="#4A9BD0" />
        </View>
      </View>
    );
  if (kind === 'feed')
    return (
      <View pointerEvents="none" style={wrap}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 2,
            height: 18,
            paddingHorizontal: 5,
            borderRadius: 9,
            backgroundColor: 'rgba(255,253,246,0.94)',
            borderWidth: 1,
            borderColor: '#B5625A',
          }}
        >
          {!!a && <Image source={a.src} style={{ width: 12, height: 12 }} resizeMode="contain" />}
          <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: 'DMSans_600SemiBold', fontSize: 10.5, color: '#B5625A' }}>
            {n}
          </Text>
        </View>
      </View>
    );
  if (kind === 'mail')
    return (
      <View pointerEvents="none" style={wrap}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            height: 18,
            paddingHorizontal: 6,
            borderRadius: 9,
            backgroundColor: 'rgba(255,253,246,0.94)',
            borderWidth: 1,
            borderColor: v ? '#6C7E43' : '#D9BE7C',
          }}
        >
          <Ionicons name="mail" size={11} color="#A97C52" />
          <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: 'DMSans_600SemiBold', fontSize: 10.5, color: '#4A2E1C' }}>
            {n}
          </Text>
          {!!v && lod > 0 && check(11)}
        </View>
      </View>
    );
  if (kind === 'prog') {
    if (lod === 0) return null;
    return (
      <View pointerEvents="none" style={wrap}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            height: 18,
            paddingHorizontal: 6,
            borderRadius: 9,
            backgroundColor: 'rgba(255,253,246,0.94)',
            borderWidth: 1,
            borderColor: '#D9BE7C',
          }}
        >
          {lod === 2 && !!a && <Image source={a.src} style={{ width: 13, height: 13 }} resizeMode="contain" />}
          <View style={{ width: 26, height: 4, borderRadius: 2, backgroundColor: '#EADBBB', overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(Math.max(0.04, Math.min(1, v ?? 0)) * 100)}%`, height: 4, backgroundColor: '#D2AD57' }} />
          </View>
          {!!time && (
            <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: 'DMSans_600SemiBold', fontSize: 10.5, color: '#4A2E1C' }}>
              {time}
            </Text>
          )}
        </View>
      </View>
    );
  }
  // hazır
  return (
    <View pointerEvents="none" style={wrap}>
      {lod === 0 ? (
        check(12)
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 2,
            height: 21,
            paddingLeft: 3,
            paddingRight: 3,
            borderRadius: 10.5,
            backgroundColor: '#FFFDF6',
            borderWidth: 1,
            borderColor: '#D9BE7C',
          }}
        >
          {!!a && <Image source={a.src} style={{ width: 16, height: 16 }} resizeMode="contain" />}
          {!!n && n > 1 && (
            <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: 'DMSans_700Bold', fontSize: 10.5, color: '#4A2E1C', marginRight: 1 }}>
              {n > 99 ? '99+' : n}
            </Text>
          )}
          {check(13)}
        </View>
      )}
    </View>
  );
});

const Badge = memo(function Badge({
  x,
  y,
  art,
  z,
  n,
  label,
  k = 1,
}: {
  x: number;
  y: number;
  art: string;
  z: number;
  n?: number;
  label?: string;
  k?: number; // kameraya göre ters ölçek: yakınlaştırıp uzaklaştırınca ekrandaki boyu sabit kalır
}) {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: -5, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    l.start();
    return () => l.stop();
  }, [bob]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - 19,
        top: y - 22,
        width: 38,
        alignItems: 'center',
        zIndex: z,
        transformOrigin: 'bottom',
        transform: [{ translateY: bob }, { scale: k }],
      }}
    >
      <Bubble size={38}>
        <Image source={(stockArt(art) ?? ART[art]).src} style={{ width: 23, height: 23 }} resizeMode="contain" />
      </Bubble>
      {!!label && (
        <View style={{ position: 'absolute', top: 35, left: -21, width: 80, alignItems: 'center' }}>
          <Text
            maxFontSizeMultiplier={1.0}
            style={{
              backgroundColor:
                label === 'Yemle'
                  ? '#B4521E'
                  : label === 'Aç'
                    ? '#E8516A'
                    : label === 'Hazır' || label === 'Topla'
                      ? '#4E8E2A'
                      : 'rgba(74,44,20,0.82)',
              color: '#fff',
              fontFamily: FONT_BOLD,
              fontSize: 10,
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 8,
              overflow: 'hidden',
            }}
          >
            {label}
          </Text>
        </View>
      )}
      {!!n && (
        <View
          style={{
            position: 'absolute',
            right: -8,
            top: -6,
            minWidth: 18,
            height: 18,
            borderRadius: 9,
            paddingHorizontal: 4,
            backgroundColor: '#FFD23F',
            borderWidth: 1.5,
            borderColor: '#fff',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text maxFontSizeMultiplier={1.0} style={{ fontSize: 10, fontFamily: 'DMSans_700Bold', color: '#5A3E00' }}>
            {n}
          </Text>
        </View>
      )}
    </Animated.View>
  );
});

function FloatText({ x, y, text, art, to }: { x: number; y: number; text: string; art?: string; to?: { x: number; y: number } }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: art ? 1700 : 1200, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [v, art]);
  const label = {
    color: '#fff',
    fontFamily: 'DMSans_700Bold' as const,
    fontSize: 16,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowRadius: 3,
  };
  const move = {
    opacity: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -46] }) }],
  };
  // Toplanan ürün: adedi olduğu yerde yukarı süzülür; ürünün küçük görseli kısa bir yay çizip depoya doğru uçar.
  if (art && ART[art]) {
    const dx = to ? to.x - x : 0;
    const dy = to ? to.y - y : -46;
    return (
      <>
        <Animated.Text
          pointerEvents="none"
          style={[
            { position: 'absolute', left: x - 70, top: y, width: 140, textAlign: 'center', zIndex: 4000 },
            label,
            { fontSize: 13 },
            move,
          ]}
        >
          {text}
        </Animated.Text>
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: x - 13,
            top: y + 18,
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: '#FFFDF6',
            borderWidth: 1,
            borderColor: '#D9BE7C',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 4001,
            opacity: v.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0, dx] }) },
              { translateY: v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, -18, dy] }) },
              { scale: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1.15, to ? 0.55 : 1] }) },
            ],
          }}
        >
          <Image source={(stockArt(art) ?? ART[art]).src} style={{ width: 19, height: 19 }} resizeMode="contain" />
        </Animated.View>
      </>
    );
  }
  return (
    <Animated.Text
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - 40, top: y, width: 80, textAlign: 'center', zIndex: 4000 }, label, move]}
    >
      {text}
    </Animated.Text>
  );
}

// Köpeğin gezdiği kareler: ortadaki başlangıç çiftliğinin (10x10) içinde.
// ── Canlı hayvanlar ──────────────────────────────────────────────────────────────────────────────────────────────────
// Hayvanlar tek çizimdir; canlılık hareketle verilir: avlusunda dolaşır, başını eğip yer/gagalar, dinlenir, zıplar,
// nefes alır. Her hayvanın sırası ve süreleri rastgeledir, o yüzden hiçbiri aynı anda aynı şeyi yapmaz.
// Yalnız görünümdür: üretim sürelerine, kayda ve yerleşime dokunmaz. Ekran dışındaki hayvan durur (active=false).
const play = (a: Animated.CompositeAnimation) => new Promise<void>((res) => a.start(() => res()));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
// tür: hız (dünya pikseli/sn), davranış ağırlıkları [yürü, ye, dinlen, zıpla/kanat], nefes süresi
const KIND: Record<string, { v: number; w: [number, number, number, number]; breath: number }> = {
  tavuk: { v: 26, w: [40, 36, 8, 16], breath: 900 },
  civciv: { v: 30, w: [40, 44, 6, 10], breath: 700 },
  inek: { v: 9, w: [22, 42, 30, 6], breath: 2100 },
  koyun: { v: 12, w: [30, 38, 24, 8], breath: 1700 },
  keci: { v: 17, w: [36, 24, 14, 26], breath: 1500 },
};
// Tavuğun yeri: civcivler annelerini buradan izler (çizimden bağımsız, yalnız görüntü).
const LEADS = new Map<string, { x: number; y: number }>();
const leadOf = (key: string, x: number, y: number) => {
  let v = LEADS.get(key);
  if (!v) LEADS.set(key, (v = { x, y }));
  return v;
};
function Critter({
  art,
  w,
  home,
  box,
  z0,
  active,
  track,
  lead,
  off,
  water,
}: {
  art: string;
  w: number;
  home: { x: number; y: number };
  box: NonNullable<Spr['live']>;
  z0: number;
  active: boolean;
  track?: { x: number; y: number }; // kendi yerini buraya yazar (civcivler izler)
  lead?: { x: number; y: number }; // izlediği anne
  off?: { x: number; y: number }; // annenin neresinde durur
  water?: { x: number; y: number }; // yalak: inek ara sıra gidip su içer
}) {
  const raw = (LIVE_ANIM as Record<string, { k: number; ax: number; h: number; f: Record<string, ImageSourcePropType> }>)[art];
  const an = raw?.f.idle ? raw : undefined; // duruş karesi olmayan türler tek çizimle kalır
  const kind = KIND[art] ?? KIND.koyun;
  const pos = useRef(new Animated.ValueXY(home)).current;
  const at = useRef({ ...home });
  const homeWas = useRef({ ...home });
  const tilt = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const rest = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const [flip, setFlip] = useState(false);
  const [z, setZ] = useState(z0);
  const [frame, setFrameState] = useState('idle');
  const cur = useRef('idle');
  const hx = home.x;
  const hy = home.y;
  useEffect(() => {
    // Bina taşındıysa hayvan yeni avlusuna geçer; yalnızca görünürlük değiştiyse olduğu yerden devam eder.
    if (homeWas.current.x !== hx || homeWas.current.y !== hy) {
      homeWas.current = { x: hx, y: hy };
      at.current = { x: hx, y: hy };
      pos.setValue({ x: hx, y: hy });
      setZ(z0);
    }
    if (track) {
      track.x = at.current.x;
      track.y = at.current.y;
    }
    if (!active) return;
    let alive = true;
    // Yeniden başlarken yarım kalmış hareket temizlenir (kümese girmişken durdurulan tavuk görünmez kalmasın).
    fade.setValue(1);
    rest.setValue(0);
    tilt.setValue(0);
    hop.setValue(0);
    cur.current = 'idle';
    setFrameState('idle');
    const has = (f: string) => !!an?.f[f];
    const show = (f: string) => {
      const g = has(f) ? f : 'idle';
      if (cur.current === g) return;
      cur.current = g;
      setFrameState(g);
    };
    const br = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: kind.breath, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breath, { toValue: 0, duration: kind.breath, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    br.start();
    // Göz kırpma (ve inekte kuyruk-kulak): yalnız dururken, rastgele aralıklarla kısa bir kare.
    let blinkT: ReturnType<typeof setTimeout> | null = null;
    const blink = () => {
      blinkT = setTimeout(
        () => {
          if (!alive) return;
          if (cur.current === 'idle' && has('blink')) {
            show('blink');
            setTimeout(() => alive && cur.current === 'blink' && show('idle'), art === 'inek' ? 420 : 170);
          }
          blink();
        },
        rnd(1800, 5200),
      );
    };
    blink();
    const flick = async (a: string, b: string, n: number, ms: number) => {
      for (let k = 0; k < n && alive; k++) {
        show(a);
        await sleep(ms);
        show(b);
        await sleep(ms * rnd(0.9, 1.4));
      }
    };
    const walkTo = async (tx: number, ty: number, speed: number) => {
      const d = Math.hypot(tx - at.current.x, ty - at.current.y);
      if (d < 1.5) return;
      setFlip(tx > at.current.x); // çizimler sola bakar
      setZ(z0 + (ty - hy) / 1000);
      if (track) {
        track.x = tx;
        track.y = ty;
      }
      const dur = (d / speed) * 1000;
      let done = false;
      const move = play(
        Animated.timing(pos, { toValue: { x: tx, y: ty }, duration: dur, easing: Easing.linear, useNativeDriver: true }),
      ).then(() => {
        done = true;
      });
      if (has('walk')) {
        // Yürüyüş: adım karesi ile duruş karesi sırayla
        const step = art === 'inek' ? 340 : art === 'civciv' ? 120 : 170;
        for (let k = 0; !done && alive; k++) {
          show(k % 2 ? 'idle' : 'walk');
          await sleep(step);
        }
      } else {
        const steps = Math.max(1, Math.round(dur / 300));
        play(
          Animated.loop(
            Animated.sequence([
              Animated.timing(hop, { toValue: 1, duration: dur / steps / 2, useNativeDriver: true }),
              Animated.timing(hop, { toValue: 0, duration: dur / steps / 2, useNativeDriver: true }),
            ]),
            { iterations: steps },
          ),
        );
      }
      await move;
      show('idle');
      at.current = { x: tx, y: ty };
    };
    const jump = (h: number) =>
      play(
        Animated.sequence([
          Animated.timing(hop, { toValue: h, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(hop, { toValue: 0, duration: 210, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        ]),
      );
    const eat = async () => {
      if (art === 'tavuk' || art === 'civciv') await flick('peck', 'idle', 2 + Math.floor(Math.random() * 5), 130);
      else if (art === 'inek') {
        show('graze');
        await sleep(rnd(700, 1400));
        await flick('chew', 'graze', 2 + Math.floor(Math.random() * 4), 430);
        show('idle');
        sfxAmbient('inek', 0.18);
      } else if (has('graze')) {
        show('graze');
        await sleep(rnd(2200, 5200));
        show('idle');
        if (art === 'koyun') sfxAmbient('koyun', 0.18);
      } else {
        // Çizimi olmayan türde baş eğme
        await play(Animated.timing(tilt, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
        await sleep(rnd(1500, 3500));
        await play(Animated.timing(tilt, { toValue: 0, duration: 550, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
      }
    };
    const loop = async () => {
      await sleep(rnd(0, 2500));
      while (alive) {
        if (lead) {
          // Civciv: annesinin yanında kalır; anne uzaklaşınca peşinden koşar, yanındayken yeri gagalar.
          const tx = Math.min(box.x1, Math.max(box.x0, lead.x + (off?.x ?? 0) + rnd(-3, 3)));
          const ty = Math.min(box.y1, Math.max(box.y0, lead.y + (off?.y ?? 0) + rnd(-2, 2)));
          if (Math.hypot(tx - at.current.x, ty - at.current.y) > w * 0.9) await walkTo(tx, ty, kind.v * rnd(0.9, 1.3));
          else if (Math.random() < 0.55) await eat();
          else if (Math.random() < 0.2) await jump(2.4);
          await sleep(rnd(250, 1300));
          continue;
        }
        const sum = kind.w[0] + kind.w[1] + kind.w[2] + kind.w[3];
        let r = Math.random() * sum;
        const pick = kind.w.findIndex((q) => (r -= q) < 0);
        if (pick === 0) {
          // Avlunun içinde rastgele bir noktaya yürür. Tavuk ara sıra kümese girip çıkar.
          if (box.door && Math.random() < 0.16) {
            await walkTo(box.door.x, box.door.y, kind.v);
            if (!alive) break;
            await play(Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: true }));
            await sleep(rnd(2000, 6000));
            await play(Animated.timing(fade, { toValue: 1, duration: 350, useNativeDriver: true }));
          } else await walkTo(rnd(box.x0, box.x1), rnd(box.y0, box.y1), kind.v * rnd(0.8, 1.2));
        } else if (pick === 1) {
          if (water && Math.random() < 0.3) {
            // Su içer: yalağın başına gider, başını eğer
            await walkTo(water.x, water.y, kind.v);
            if (!alive) break;
            setFlip(true);
            show('graze');
            await sleep(rnd(2600, 4600));
            show('idle');
          } else await eat();
        } else if (pick === 2) {
          // Dinlenir: çizimi varsa yatar (inek bazen uyur), yoksa çöker
          if (has('lie')) {
            show('lie');
            await sleep(rnd(3500, 7000));
            if (alive && has('sleep') && Math.random() < 0.5) {
              show('sleep');
              await sleep(rnd(4000, 9000));
              show('lie');
              await sleep(rnd(600, 1500));
            }
            show('idle');
          } else {
            await play(Animated.timing(rest, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }));
            await sleep(rnd(3500, 9000));
            await play(Animated.timing(rest, { toValue: 0, duration: 600, useNativeDriver: true }));
          }
        } else if (art === 'tavuk') {
          // Kanat çırpar: kanatlar açık kare ile duruş karesi hızla değişir, hafifçe havalanır
          jump(2.6);
          sfxAmbient('tavuk', 0.35);
          await flick('flap', 'idle', 3 + Math.floor(Math.random() * 3), 95);
        } else if (art === 'keci') {
          show('jump');
          sfxAmbient('keci', 0.3);
          await jump(4.5);
          show('idle');
          if (Math.random() < 0.5) {
            show('jump');
            await jump(3.5);
            show('idle');
          }
        } else await jump(1.8);
        if (!alive) break;
        await sleep(rnd(600, 3200));
      }
    };
    loop();
    return () => {
      alive = false;
      if (blinkT) clearTimeout(blinkT);
      br.stop();
      [tilt, hop, rest, fade].forEach((q) => q.stopAnimation());
      pos.stopAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, hx, hy, z0, box.x0, box.x1, box.y0, box.y1]);
  const a = ART[art];
  if (!an && !a) return null;
  const W = an ? w * an.k : w;
  const H = an ? W * an.h : w * a.h;
  const ax = an ? an.ax : 0.5;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, zIndex: Math.floor(z), opacity: fade, transform: pos.getTranslateTransform() }}
    >
      <View
        style={{
          position: 'absolute',
          left: -w * 0.32,
          top: -w * 0.09,
          width: w * 0.64,
          height: w * 0.16,
          borderRadius: w * 0.1,
          backgroundColor: 'rgba(40,30,10,0.2)',
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: -W * ax,
          top: -H,
          width: W,
          height: H,
          transformOrigin: `${ax * 100}% 100%`,
          transform: [
            { translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -w * 0.045] }) },
            { scaleX: flip ? -1 : 1 },
            { rotate: tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-12deg'] }) },
            {
              scaleY: Animated.multiply(
                rest.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] }),
                breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.022] }),
              ),
            },
          ],
        }}
      >
        {an ? (
          // Kareler üst üste durur; yalnız geçerli olan görünür (kare değişince titreme olmaz).
          Object.keys(an.f).map((f) => (
            <Image
              key={f}
              source={an.f[f]}
              style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: frame === f ? 1 : 0 }}
            />
          ))
        ) : (
          <Image source={a.src} style={{ width: W, height: H }} />
        )}
      </Animated.View>
    </Animated.View>
  );
}

// Değirmen: kule sabit durur, kanatlar göbeğin çevresinde ağır ağır döner.
function Mill({ s, active }: { s: Spr; active: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 11000, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [active, spin]);
  const w = s.w;
  const h = w * MILL.th;
  const sw = w * MILL.sw;
  const sh = sw * MILL.sh;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: s.x - w / 2,
        top: s.y - h,
        width: w,
        height: h,
        zIndex: Math.floor(s.z),
        opacity: s.o ?? 1,
        transform: [{ scaleX: s.flip ? -1 : 1 }],
      }}
    >
      <Image source={MILL.tower} style={{ width: w, height: h }} />
      <Animated.Image
        source={MILL.sails}
        style={{
          position: 'absolute',
          left: w * MILL.hub[0] - sw / 2,
          top: h * MILL.hub[1] - sh / 2,
          width: sw,
          height: sh,
          transform: [{ scaleX: 0.84 }, { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
        }}
      />
    </View>
  );
}

// Arı: kovandan çıkar, yakındaki bir çiçeğe (yoksa çevrede bir noktaya) kavisli uçar, üstünde kısa süre durur, döner.
// Her arının rotası, hızı ve bekleme süresi farklıdır; kanatlar sürekli çırpar.
function Bee({ hive, spots, active }: { hive: { x: number; y: number }; spots: { x: number; y: number }[]; active: boolean }) {
  const pos = useRef(new Animated.ValueXY(hive)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const wing = useRef(new Animated.Value(0)).current;
  const show = useRef(new Animated.Value(0)).current;
  const [flip, setFlip] = useState(false);
  const hx = hive.x;
  const hy = hive.y;
  const n = spots.length;
  useEffect(() => {
    pos.setValue({ x: hx, y: hy });
    if (!active) return;
    let alive = true;
    const loops = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(wing, { toValue: 1, duration: 45, useNativeDriver: true }),
          Animated.timing(wing, { toValue: 0, duration: 45, useNativeDriver: true }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(bob, { toValue: 1, duration: rnd(260, 420), easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(bob, { toValue: -1, duration: rnd(260, 420), easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    let cur = { x: hx, y: hy };
    const fly = async (to: { x: number; y: number }) => {
      // İki parçalı, yana açılan rota: düz çizgide uçmaz.
      const mid = { x: (cur.x + to.x) / 2 + rnd(-TW * 0.5, TW * 0.5), y: (cur.y + to.y) / 2 - rnd(TW * 0.1, TW * 0.5) };
      for (const p of [mid, to]) {
        const d = Math.hypot(p.x - cur.x, p.y - cur.y);
        setFlip(p.x > cur.x);
        await play(
          Animated.timing(pos, {
            toValue: p,
            duration: Math.max(300, (d / rnd(48, 72)) * 1000),
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        );
        cur = p;
        if (!alive) return;
      }
    };
    (async () => {
      await sleep(rnd(0, 5000));
      while (alive) {
        await play(Animated.timing(show, { toValue: 1, duration: 250, useNativeDriver: true }));
        const stops = 1 + Math.floor(Math.random() * 2);
        for (let k = 0; k < stops && alive; k++) {
          const sp = n ? spots[Math.floor(Math.random() * n)] : { x: hx + rnd(-TW * 1.6, TW * 1.6), y: hy + rnd(-TW * 0.3, TW * 0.9) };
          await fly({ x: sp.x + rnd(-6, 6), y: sp.y + rnd(-5, 3) });
          await sleep(rnd(1200, 2800)); // çiçeğin üstünde
        }
        if (!alive) break;
        await fly({ x: hx, y: hy });
        await play(Animated.timing(show, { toValue: 0, duration: 250, useNativeDriver: true }));
        await sleep(rnd(1500, 6000)); // kovanın içinde
      }
    })();
    return () => {
      alive = false;
      loops.forEach((l) => l.stop());
      pos.stopAnimation();
      show.stopAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, hx, hy, n]);
  const bw = TW * 0.24;
  const bh = bw * ANIM.ari.h;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, zIndex: 2600, opacity: show, transform: pos.getTranslateTransform() }}
    >
      <Animated.View
        style={{
          width: bw,
          height: bh,
          marginLeft: -bw / 2,
          marginTop: -bh / 2,
          transform: [{ translateY: bob.interpolate({ inputRange: [-1, 1], outputRange: [-2.5, 2.5] }) }, { scaleX: flip ? -1 : 1 }],
        }}
      >
        {/* Kanat çırpma: kanatlar yukarıda ve aşağıda iki kare hızla yer değiştirir */}
        <Animated.Image source={ANIM.ari.f.up} style={{ position: 'absolute', width: bw, height: bh, opacity: wing }} />
        <Animated.Image
          source={ANIM.ari.f.down}
          style={{ position: 'absolute', width: bw, height: bh, opacity: wing.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}
        />
      </Animated.View>
    </Animated.View>
  );
}

// Kuş: gündüz ara sıra çiftliğin üstünden süzülerek geçer; kanatları çırpar, her biri farklı yükseklik ve hızda.
function Bird({ k, cx, cy }: { k: number; cx: number; cy: number }) {
  const span = TW * 11;
  const fly = useLoop(
    (q) =>
      Animated.sequence([
        Animated.timing(q, { toValue: 1, duration: 15000 + k * 4200, easing: Easing.linear, useNativeDriver: true }),
        Animated.delay(6000 + k * 5000),
        Animated.timing(q, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    k * 6500,
  );
  const flap = useLoop((q) =>
    Animated.sequence([
      Animated.timing(q, { toValue: 1, duration: 210 + k * 30, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(q, { toValue: 0, duration: 210 + k * 30, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]),
  );
  const dir = k % 2 ? -1 : 1;
  const y0 = cy - TW * (2.2 + k * 0.9);
  const bw = TW * 0.42;
  const bh = bw * ANIM.kus.h;
  const up = flap.interpolate({ inputRange: [0, 0.5, 0.5, 1], outputRange: [1, 1, 0, 0] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: cx,
        top: y0,
        width: bw,
        height: bh,
        zIndex: 2700,
        opacity: fly.interpolate({ inputRange: [0, 0.06, 0.94, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [-span * dir, span * dir] }) },
          { translateY: fly.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [0, -TW * 0.5, TW * 0.25, -TW * 0.3] }) },
          { scaleX: dir > 0 ? -1 : 1 }, // çizim sola bakar
        ],
      }}
    >
      <Animated.Image source={ANIM.kus.f.up} style={{ position: 'absolute', width: bw, height: bh, opacity: up }} />
      <Animated.Image
        source={ANIM.kus.f.down}
        style={{ position: 'absolute', width: bw, height: bh, opacity: up.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}
      />
    </Animated.View>
  );
}

// Köpek: çiftlikte serbest dolaşır. Yürünebilir karelerden (çimen, patika) yol bulur; binaların ve çitlerin içinden geçmez.
// Ara sıra karakterlerin yanına koşar, oturup kuyruk sallar (gövdesi hafifçe sallanır), uyur, oynar. Dokununca zıplar, kalp çıkar.
const DOG_SPOTS = [22, 21, 12, 23, 34, 26, 2, 46].map((i) => center(Math.floor(i / 10) + OFF, (i % 10) + OFF));
// Köpeğin son durduğu yer (dokunuş için): bileşen dışında tutulur ki dokunma işleyicisi her an okuyabilsin.
const dogAt = { ...DOG_SPOTS[0] };
const dogHit = (wx: number, wy: number) => Math.abs(wx - dogAt.x) < TW * 0.5 && wy < dogAt.y + TW * 0.25 && wy > dogAt.y - TW * 0.9;
const dogFx: { poke: (() => void) | null; named: boolean } = { poke: null, named: false };
function dogPath(walk: Set<number>, from: number, to: number): number[] {
  if (from === to || !walk.has(to)) return [];
  const prev = new Map<number, number>([[from, -1]]);
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    if (i === to) break;
    const r = Math.floor(i / N);
    const c = i % N;
    for (const [dr, dc] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
      const j = rr * N + cc;
      if (prev.has(j) || !walk.has(j)) continue;
      prev.set(j, i);
      q.push(j);
    }
  }
  if (!prev.has(to)) return [];
  const out: number[] = [];
  for (let i = to; i !== from && i >= 0; i = prev.get(i)!) out.unshift(i);
  return out;
}
function Dog({ name, walk, friends }: { name?: string; walk?: Set<number>; friends?: number[] }) {
  const pos = useRef(new Animated.ValueXY(DOG_SPOTS[0])).current;
  const hop = useRef(new Animated.Value(0)).current;
  const wag = useRef(new Animated.Value(0)).current;
  const nap = useRef(new Animated.Value(0)).current;
  const heart = useRef(new Animated.Value(0)).current;
  const [flip, setFlip] = useState(false);
  const [z, setZ] = useState(50);
  const [zzz, setZzz] = useState(false);
  const [frame, setFrameState] = useState<keyof typeof ANIM.dog.f>('sit');
  const cur = useRef<keyof typeof ANIM.dog.f>('sit');
  const walkRef = useRef(walk);
  walkRef.current = walk;
  const friendsRef = useRef(friends);
  friendsRef.current = friends;
  const tile = useRef(-1);
  useEffect(() => {
    let alive = true;
    const show = (f: keyof typeof ANIM.dog.f) => {
      if (cur.current === f) return;
      cur.current = f;
      setFrameState(f);
    };
    // Otururken ara sıra göz kırpar.
    const blinkT = setInterval(
      () => {
        if (cur.current !== 'sit') return;
        show('blink');
        setTimeout(() => alive && cur.current === 'blink' && show('sit'), 170);
      },
      2600 + Math.random() * 1500,
    );
    const bob = (dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(hop, { toValue: 1, duration: 110, useNativeDriver: true }),
          Animated.timing(hop, { toValue: 0, duration: 110, useNativeDriver: true }),
        ]),
        { iterations: Math.max(1, Math.round(dur / 220)) },
      );
    const go = async (to: { x: number; y: number }, speed: number) => {
      const d = Math.hypot(to.x - dogAt.x, to.y - dogAt.y);
      if (d < 1) return;
      setFlip(to.x > dogAt.x); // çizimler sola bakar
      setZ(Math.round(((to.y - OY) / (TH / 2)) * 10) + 7);
      const dur = (d / speed) * 1000;
      let done = false;
      const move = play(
        Animated.parallel([Animated.timing(pos, { toValue: to, duration: dur, easing: Easing.linear, useNativeDriver: true }), bob(dur)]),
      ).then(() => {
        done = true;
      });
      // Koşarken iki koşu karesi sırayla; yürürken ayakta durur ve hafifçe sekerek ilerler.
      if (speed > 50)
        for (let k = 0; !done && alive; k++) {
          show(k % 2 ? 'run2' : 'run1');
          await sleep(120);
        }
      else show('stand');
      await move;
      dogAt.x = to.x;
      dogAt.y = to.y;
    };
    const wagTail = async (n: number) => {
      // Kuyruk sallar: kuyruğu öbür yanda, dili dışarıda kare ile oturuş karesi sırayla
      for (let k = 0; k < n && alive; k++) {
        show('happy');
        await sleep(230);
        show('sit');
        await sleep(200);
      }
    };
    const wagOld = (n: number) =>
      play(
        Animated.loop(
          Animated.sequence([
            Animated.timing(wag, { toValue: 1, duration: 120, useNativeDriver: true }),
            Animated.timing(wag, { toValue: -1, duration: 240, useNativeDriver: true }),
            Animated.timing(wag, { toValue: 0, duration: 120, useNativeDriver: true }),
          ]),
          { iterations: n },
        ),
      );
    dogFx.poke = () => {
      // Sevilince: iki kez zıplar, kuyruk sallar, üstünde kalp belirir.
      Haptics.selectionAsync().catch(() => {});
      sfx('kopek');
      show('happy');
      setTimeout(() => alive && cur.current === 'happy' && show('sit'), 1100);
      setZzz(false);
      nap.setValue(0);
      heart.setValue(0);
      Animated.parallel([
        Animated.sequence([
          Animated.timing(hop, { toValue: 4, duration: 140, useNativeDriver: true }),
          Animated.timing(hop, { toValue: 0, duration: 160, useNativeDriver: true }),
          Animated.timing(hop, { toValue: 3, duration: 130, useNativeDriver: true }),
          Animated.timing(hop, { toValue: 0, duration: 150, useNativeDriver: true }),
        ]),
        Animated.timing(heart, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]).start();
    };
    (async () => {
      // Başlangıç: yürünebilir bir kareye yerleşir.
      await sleep(600);
      while (alive) {
        const w = walkRef.current;
        const r = Math.random();
        if (r < 0.5) {
          // Bir yere gider: yarı yarıya bir karakterin yanına, yoksa rastgele bir kareye.
          if (w && w.size) {
            const list = [...w];
            if (tile.current < 0 || !w.has(tile.current)) {
              tile.current = list[Math.floor(Math.random() * list.length)];
              const p = center(...rc(tile.current));
              pos.setValue(p);
              dogAt.x = p.x;
              dogAt.y = p.y;
            }
            let to = list[Math.floor(Math.random() * list.length)];
            const fr = friendsRef.current ?? [];
            if (fr.length && Math.random() < 0.5) {
              const f = fr[Math.floor(Math.random() * fr.length)];
              const [fr0, fc0] = rc(f);
              const near = list.filter((i) => {
                const [a, b] = rc(i);
                return Math.abs(a - fr0) + Math.abs(b - fc0) <= 2 && i !== f;
              });
              if (near.length) to = near[Math.floor(Math.random() * near.length)];
            }
            const path = dogPath(w, tile.current, to).slice(0, 14);
            const run = path.length > 5;
            for (const i of path) {
              if (!alive) break;
              await go(center(...rc(i)), run ? 62 : 34);
              tile.current = i;
            }
            show('sit');
          } else {
            const to = DOG_SPOTS[Math.floor(Math.random() * DOG_SPOTS.length)];
            await go(to, 40);
            show('sit');
          }
        } else if (r < 0.72) {
          await wagTail(3 + Math.floor(Math.random() * 5)); // oturup kuyruk sallar
        } else if (r < 0.86) {
          // Oynar: olduğu yerde birkaç kez zıplar, sağa sola döner
          show('bow');
          await sleep(500);
          for (let k = 0; k < 3 && alive; k++) {
            setFlip((f) => !f);
            show(k % 2 ? 'bow' : 'stand');
            await play(
              Animated.sequence([
                Animated.timing(hop, { toValue: 3.5, duration: 150, useNativeDriver: true }),
                Animated.timing(hop, { toValue: 0, duration: 170, useNativeDriver: true }),
              ]),
            );
          }
          show('sit');
        } else {
          // Uyur: kıvrılıp yatar
          show('sleep');
          setZzz(true);
          await sleep(rnd(5000, 10000));
          setZzz(false);
          show('sit');
        }
        if (!alive) break;
        await sleep(rnd(700, 2600));
      }
    })();
    return () => {
      alive = false;
      clearInterval(blinkT);
      dogFx.poke = null;
      [hop, wag, nap, heart].forEach((q) => q.stopAnimation());
      pos.stopAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const w = TW * 0.55;
  const DW = w * LIVE_ANIM.dog.k;
  const DH = DW * LIVE_ANIM.dog.h;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, zIndex: z, transform: pos.getTranslateTransform() }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: -DW * LIVE_ANIM.dog.ax,
          top: -DH - w * 0.02,
          width: DW,
          height: DH,
          transformOrigin: 'bottom',
          transform: [
            { translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -w * 0.07] }) },
            { scaleX: flip ? -1 : 1 },
            { rotate: wag.interpolate({ inputRange: [-1, 1], outputRange: ['-4deg', '4deg'] }) },
          ],
        }}
      >
        {(Object.keys(LIVE_ANIM.dog.f) as (keyof typeof ANIM.dog.f)[]).map((f) => (
          <Image
            key={f}
            source={LIVE_ANIM.dog.f[f]}
            style={{ position: 'absolute', left: 0, top: 0, width: DW, height: DH, opacity: frame === f ? 1 : 0 }}
          />
        ))}
      </Animated.View>
      {zzz && (
        <Text
          maxFontSizeMultiplier={1.0}
          style={{ position: 'absolute', left: w * 0.2, top: -DH - 12, fontFamily: FONT_BOLD, fontSize: 11, color: '#fff' }}
        >
          z z
        </Text>
      )}
      <Animated.Text
        style={{
          position: 'absolute',
          left: -8,
          top: -DH - 14,
          fontSize: 15,
          opacity: heart.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
          transform: [{ translateY: heart.interpolate({ inputRange: [0, 1], outputRange: [0, -26] }) }],
        }}
      >
        ❤️
      </Animated.Text>
      {!!name && (
        <View style={{ position: 'absolute', left: -60, width: 120, top: -DH - 20, alignItems: 'center' }}>
          <Text
            maxFontSizeMultiplier={1.0}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={{
              fontSize: 11,
              fontFamily: FONT_BOLD,
              color: '#fff',
              backgroundColor: 'rgba(43,29,34,0.55)',
              borderRadius: 8,
              paddingHorizontal: 6,
              paddingVertical: 1,
              overflow: 'hidden',
            }}
          >
            {name}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

// Köpeğin yürüyebildiği kareler ve arıların uçtuğu çiçekler: çiftlik değişmedikçe yeniden hesaplanmaz.
const LIFE = new WeakMap<Farm, { walk: Set<number>; hives: { key: string; i: number; n: number; spots: { x: number; y: number }[] }[] }>();
const BEE_CROPS = ['gul', 'lale', 'lavanta', 'aycicegi', 'cilek', 'vanilya'];
const BEE_DECOR = ['lavanta', 'gulcali', 'cicekbahce', 'kalpcali', 'planter'];
function lifeOf(f: Farm) {
  let v = LIFE.get(f);
  if (v) return v;
  const walk = new Set<number>();
  f.tiles.forEach((t, i) => (t.k === 'grass' || t.k === 'path') && walk.add(i));
  const flowers = f.tiles
    .map((t, i) =>
      (t.k === 'crop' && BEE_CROPS.includes(t.crop)) || (t.k === 'decor' && BEE_DECOR.includes(t.item)) || t.k === 'tree' ? i : -1,
    )
    .filter((i) => i >= 0);
  const hives = f.tiles
    .map((t, i) => (t.k === 'building' && t.item === 'kovan' && t.res.length ? { i, n: t.res.length } : null))
    .filter((x): x is { i: number; n: number } => !!x)
    .map(({ i, n }) => {
      const [r, c] = rc(i);
      const spots = flowers
        .filter((j) => {
          const [a, b] = rc(j);
          return Math.abs(a - r) + Math.abs(b - c) <= 9;
        })
        .slice(0, 24)
        .map((j) => {
          const p = center(...rc(j));
          return { x: p.x, y: p.y - TH * (f.tiles[j].k === 'tree' ? 2.2 : 0.7) };
        });
      return { key: `h${i}`, i, n, spots };
    });
  v = { walk, hives };
  LIFE.set(f, v);
  return v;
}

export default function GardenScreen() {
  const insets = useSafeAreaInsets();
  // Klavye açılınca alt tabela klavyenin üstüne çıkar (Not Ağacı yazı alanı klavyenin altında kalıyordu).
  const kbTop = useKeyboardTop();
  const kbLift = Platform.OS === 'ios' && kbTop !== null ? Math.max(0, Dimensions.get('window').height - kbTop) : 0;
  const { user, couple, partnerId, partnerName, profile, partnerProfile } = useSession();
  // Yönetimden gelen, açılmayı bekleyen hediye paketleri.
  const bonuses = useFarmBonuses(couple?.id);
  const plusState = usePlus();
  // Gösterilen paket açılınca listeden düşer; kutlama ekranı kapanana kadar elde tutulur. Kapatılan paket bu girişte yeniden çıkmaz.
  const [gift, setGift] = useState<FarmBonus | null>(null);
  const seenGifts = useRef(new Set<string>());
  useEffect(() => {
    if (gift) return;
    const next = bonuses.find((b) => !seenGifts.current.has(b.id));
    if (next) setGift(next);
  }, [bonuses, gift]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [now, setNow] = useState(srvNow());
  const [sel, setSel] = useState<number | null>(null);
  const [shop, setShop] = useState<Shop>('crop');
  const [plantAll, setPlantAll] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showMarket, setShowMarket] = useState(false);
  // true: sipariş defteri · 'ws': atölye listesi (ikisi de aynı alt tabelada açılır)
  const [showOrders, setShowOrders] = useState<boolean | 'ws' | 'fest' | 'album'>(false);
  // Kış Şenliği: kar yağışı tercihi telefonda saklanır (varsayılan açık).
  const [snow, setSnow] = useState(true);
  useEffect(() => {
    AsyncStorage.getItem('farm.snow')
      .then((v) => v === '0' && setSnow(false))
      .catch(() => {});
  }, []);
  const [showShop, setShowShop] = useState(false);
  const [placing, setPlacing] = useState<Placing | null>(null);
  // Hızlı ekim paneli (boş tarlaya dokununca açılır). crop seçiliyken tek parmak tarlaların üstünde gezdikçe eker.
  const [qp, setQp] = useState<{ crop: CropId | null } | null>(null);
  const [quickTotal, setQuickTotal] = useState({ n: 0, spent: 0 });
  const quickRef2 = useRef<CropId | null>(null);
  const quickPaint = useRef(false);
  const qpClosing = useRef(false);
  // Düzenleme modu: yerleştirme kareleri görünür; eşyalar basılı tutmadan, dokunup sürükleyerek taşınır.
  const [editMode, setEditMode] = useState(false);
  const editRef = useRef(false);
  editRef.current = editMode;
  // Düzenleme geçmişi: taşıma, döndürme, depoya kaldırma ve depodan koyma geri alınabilir. Her kayıt, işi geri alan ve
  // yeniden yapan işlemleri tutar; "İptal" bu oturumdaki bütün kayıtları sondan başa geri alır.
  type EditStep = { undo: Action[]; redo: Action[] };
  const undoStack = useRef<EditStep[]>([]);
  const redoStack = useRef<EditStep[]>([]);
  const undoing = useRef(false);
  const undoGroup = useRef<EditStep | null>(null); // toplu işlem tek adım sayılır
  const [hist, setHist] = useState({ undo: 0, redo: 0 });
  // Çoklu seçim (Düzenle): null kapalı; dizi açık ve seçili kareler. move: seçilenler için hedef bekleniyor.
  const [multi, setMulti] = useState<number[] | null>(null);
  const [multiMove, setMultiMove] = useState(false);
  const multiRef = useRef<{ list: number[] | null; move: boolean }>({ list: null, move: false });
  multiRef.current = { list: multi, move: multiMove };
  const multiTap = useRef<(i: number) => void>(() => {});
  // Süpürme: düzenleme modunda açıkken tek parmak çiftliği kaydırmaz; üstünden geçtiği süsleri depoya kaldırır.
  const [sweep, setSweep] = useState(false);
  const sweepRef = useRef(false);
  sweepRef.current = sweep && editMode;
  const sweeping = useRef(false);
  const sweepSeen = useRef<Set<number>>(new Set());
  // Karakterlerin son durduğu kareler ve oraya giderken izlenecek ara noktalar (yol bulma).
  const routeRef = useRef<{
    my: number;
    p: number;
    myVia?: { x: number; y: number; z: number }[];
    pVia?: { x: number; y: number; z: number }[];
  }>({
    my: -1,
    p: -1,
  });
  const sweepApi = useRef<{ start: (i: number) => void; over: (i: number) => void; end: () => void }>({
    start: () => {},
    over: () => {},
    end: () => {},
  });
  const placingRef = useRef<Placing | null>(null);
  placingRef.current = placing;
  // Basılı tutup sürükleme: ağaç/bina/süs/hayvan parmağın altında taşınır, bırakınca boş çimene konur.
  const [lift, setLift] = useState<{ from: number; wx: number; wy: number } | null>(null);
  const liftRef = useRef(lift);
  liftRef.current = lift;
  const liftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liftableRef = useRef<(i: number) => boolean>(() => false);
  // Dokunulan noktadaki nesne (çizim kutusuna göre): ağaç/bina gövdesine basınca arkadaki kare değil, nesnenin karesi gelir.
  const objectAtRef = useRef<(wx: number, wy: number) => number>(() => -1);
  const liftDropRef = useRef<(from: number, to: number) => void>(() => {});
  // Kamera: dururken durumdan (state) okunur. Parmak ekrandayken (kaydırma, yakınlaştırma) durum HİÇ değişmez; değerler
  // camLive'da tutulur ve dünya görünümü Animated değerleriyle doğrudan taşınır. Eskiden her parmak hareketi bütün çiftlik
  // ekranını (yüzlerce parça, rozet hesabı) yeniden çizdiriyordu; kasmanın asıl sebebi buydu. Parmak kalkınca tek sefer işlenir.
  const [zoomS, setZoom] = useState(1);
  const [panS, setPan] = useState({ x: 0, y: 0 });
  const camLive = useRef<{ zoom: number; pan: { x: number; y: number } } | null>(null);
  const zoom = camLive.current?.zoom ?? zoomS;
  const pan = camLive.current?.pan ?? panS;
  const camAnim = useRef({ s: new Animated.Value(0.5), tx: new Animated.Value(0), ty: new Animated.Value(0) }).current;
  const touching = useRef(false);
  const [toast, setToast] = useState('');
  // Sürüklenen tohum: ekran konumu (pencereye göre) ve bu sürüklemede ekilen kareler.
  // Sürüklenen şey. Konumu Animated ile taşınır (her parmak hareketinde bütün çiftlik yeniden çizilmesin diye);
  // durum yalnızca hedef kare ya da sayaç değişince güncellenir.
  const [seed, setSeed] = useState<{ it: DragItem; hit: number; n: number } | null>(null);
  const seedXY = useRef(new Animated.ValueXY()).current;
  // Çizilecek nesnelerin önbelleği (çiftlik ya da 5 saniyelik dilim değişince yenilenir).
  const sprCache = useRef<{ f: Farm; tick: number; list: Spr[] } | null>(null);
  const seedIt = useRef<DragItem | null>(null);
  const seedLast = useRef({ x: 0, y: 0, hit: -1 });
  const seedApi = useRef<SeedDragApi | null>(null);
  // Kareye dokununca yanında açılan küçük balon: tohumlar, orak, kova ya da büyüme bilgisi.
  const [pop, setPop] = useState<{ i: number; kind: 'seed' | 'orak' | 'kova' | 'info' } | null>(null);
  const seedDone = useRef(new Set<number>());
  // Sürüklerken yapılan işler burada birikir, kısa aralıklarla topluca işlenir (her karede bütün ekran çizilmesin diye).
  const paintRef = useRef<PaintApi>(null);
  const countRef = useRef<CountApi>(null);
  const paintJobs = useRef<Action[]>([]);
  const paintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seedCoins = useRef(0);
  // Sürükleme boyunca tabela ve dükkân, başlangıçtaki çiftliği gösterir: ekilen kare yüzünden liste değişip parmağı bırakmasın.
  const seedFarm = useRef<Farm | null>(null);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const rootOff = useRef({ x: 0, y: 0 });
  const [say, setSay] = useState('');
  // Seviye ekranı: up = yeni seviyeye çıkıldı (kutlama), info = seviye rozetine dokunuldu.
  const [lvCard, setLvCard] = useState<{ level: number; up: boolean } | null>(null);
  const lvSeen = useRef<number | null>(null);
  const [mute, setMute] = useState(sfxMuted());
  const [naming, setNaming] = useState(false);
  const [tool, setTool] = useState<string | null>(null);
  const doneSeen = useRef(-1);
  const depotAt = useRef<{ x: number; y: number } | undefined>(undefined); // toplanan ürünün uçtuğu yer (depo)
  const [floats, setFloats] = useState<{ id: number; x: number; y: number; text: string; art?: string; to?: { x: number; y: number } }[]>(
    [],
  );
  // Teslim alan çift: sipariş tamamlanınca yoldan posta kutusuna yürür, sepeti alır, döner.
  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const seenPacked = useRef<Set<string> | null>(null);
  const visitTapRef = useRef<(wx: number, wy: number) => boolean>(() => false);
  const scene = useOpenScene(couple?.id, 'farm');

  // Canlı eşleşme: partnerin (ve benim) henüz kaydedilmemiş işleri çiftliğin üstüne uygulanır; iki ekran aynı anda aynı şeyi gösterir.
  const partnerLive = usePartnerLive(couple?.id, partnerId);
  const partnerHere = liveFresh(partnerLive);
  const partnerHereRef = useRef(partnerHere);
  partnerHereRef.current = partnerHere;
  const [mine, setMine] = useState<{ a: Action; sent: boolean; seq?: number }[]>([]);
  const savedFarm = farmOf(couple);
  // Kendi işlerim kaydın üstüne uygulanır. Sürüklerken her kare için liste baştan oynatılmasın diye son sonuç saklanır:
  // kayıt aynıysa ve listeye yalnızca yeni iş eklendiyse, yalnız eklenenler uygulanır.
  const mineCache = useRef<{ base: unknown; acts: Action[]; out: Farm } | null>(null);
  const farm = useMemo(
    () => {
      const acts = mine.map((x) => x.a);
      const mc = mineCache.current;
      const by = user?.uid ?? '';
      let own: Farm;
      if (mc && mc.base === couple && acts.length >= mc.acts.length && mc.acts.every((a, k) => a === acts[k]))
        own = overlayFarm(mc.out, acts.slice(mc.acts.length), by);
      else own = overlayFarm(savedFarm, acts, by);
      mineCache.current = { base: couple, acts, out: own };
      return overlayFarm(own, partnerHere ? (partnerLive?.acts ?? []) : [], partnerId ?? '');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [couple, mine, partnerLive, partnerHere],
  );
  // Kayıt geldi: kayda GEÇTİĞİ kesin olan işler üst katmandan düşer. Eskiden çift belgesindeki herhangi bir değişiklik
  // (partnerin işi, puan, başka bir paketin kaydı) gönderilmiş ama henüz kaydı gelmemiş işleri de düşürüyordu; yeni ekilen
  // tarla kayıt gelene kadar birkaç saniye boş görünüyordu. Artık paket numarası (farmAck) kayıtta görülmeden düşmez.
  const myAck = couple?.farmAck?.[user?.uid ?? ''] ?? 0;
  useEffect(() => {
    setMine((m) => (m.some((x) => x.sent && !!x.seq && x.seq <= myAck) ? m.filter((x) => !(x.sent && !!x.seq && x.seq <= myAck)) : m));
  }, [couple, myAck]);
  const seqRef = useRef(0);
  // Paketi "gönderildi" diye işaretler ve numarasını verir.
  const markSent = (acts: Action[]) => {
    const seq = (seqRef.current = Math.max(seqRef.current + 1, Date.now()));
    setMine((m) => m.map((x) => (acts.includes(x.a) ? { ...x, sent: true, seq } : x)));
    return seq;
  };
  // Paket sonuçlandı: kaydedilmediyse ekrandaki geçici hâli hemen geri alınır; kaydedildiyse kayıt gelince düşer
  // (kayıt bir sebeple gelmezse 8 sn sonra yine de düşer ki ekranda asılı kalmasın).
  const settle = (seq: number, saved: boolean) => {
    if (!saved) return setMine((m) => m.filter((x) => x.seq !== seq));
    setTimeout(() => setMine((m) => (m.some((x) => x.seq === seq) ? m.filter((x) => x.seq !== seq) : m)), 8000);
  };
  const BARN_TILE = barnTile(farm); // depo taşınabilir: yeri kayıttan gelir
  const HOUSE_TILE = houseTile(farm); // ev de taşınabilir
  const GIFT_TILE = giftTile(farm); // hediye sepeti tezgâhı ve Not Ağacı da taşınabilir
  const NOTE_TILE = noteTile(farm);
  const PILE_TILE = pileTile(farm); // deponun önü
  const uid = user?.uid ?? '';
  const myName = profile?.name ?? 'Ben';
  const [myTile, setMyTile] = useState<number>(() => farm.pos[uid] ?? (2 + OFF) * N + 2 + OFF);
  const myTileRef = useRef(myTile);
  const liveTile = partnerHere && partnerLive && partnerLive.tile >= 0 && partnerLive.tile < N * N ? partnerLive.tile : undefined;
  const partnerTile = liveTile ?? (partnerId ? farm.pos[partnerId] : undefined) ?? (2 + OFF) * N + 5 + OFF;
  // Partnerin elindeki alet (sulama kabı, tohum): iş geldiğinde kısa süre görünür.
  const [pTool, setPTool] = useState<string | null>(null);
  useEffect(() => {
    if (!partnerLive?.tool || !liveFresh(partnerLive)) return;
    setPTool(partnerLive.tool);
    const t = setTimeout(() => setPTool(null), 1600);
    return () => clearTimeout(t);
  }, [partnerLive]);
  // Kalp atışı: çiftlikte olduğumu partner bilsin (45 sn'de bir; çıkınca silinir). İş yazmaları yalnız ikimiz de buradayken yapılır.
  const liveCoupleId = couple?.id;
  useEffect(() => {
    if (!liveCoupleId || !uid) return;
    const beat = () => {
      if (!busy.current) publishLive(liveCoupleId, uid, { tile: myTileRef.current, tool: null, acts: [] });
    };
    beat();
    const iv = setInterval(beat, 45_000);
    return () => {
      clearInterval(iv);
      publishLive(liveCoupleId, uid, { tile: myTileRef.current, tool: null, acts: [], atMs: 0 });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveCoupleId, uid]);
  const partnerTileRef = useRef(partnerTile);
  partnerTileRef.current = partnerTile;
  // Partner öptüyse: kalpler benim üstümde uçar (yalnızca yeni öpücükte, bir kez).
  const kissSeen = useRef(farm.kiss?.at ?? 0);
  const kissAt = farm.kiss?.at ?? 0;
  const kissBy = farm.kiss?.by;
  useEffect(() => {
    if (!kissAt || kissAt <= kissSeen.current) return;
    kissSeen.current = kissAt;
    if (kissBy && kissBy !== uid && Date.now() - kissAt < 15000) {
      heartsRef.current(myTileRef.current);
      setSay('🥰');
      setTimeout(() => setSay(''), 2200);
    }
  }, [kissAt, kissBy, uid]);
  const heartsRef = useRef<(tile: number) => void>(() => {});

  useEffect(() => {
    // Parmak ekrandayken saat ilerletilmez: saniyelik yeniden çizim kaydırmayı takıltmasın (parmak kalkınca devam eder).
    const id = setInterval(() => {
      if (!touching.current) setNow(srvNow());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Partner bir şey yapınca üstte kısa bildirim.
  const mountedAt = useRef(Date.now());
  const last = farm.log[0];
  useEffect(() => {
    if (last && last.by === partnerId && last.at > mountedAt.current) {
      setToast(last.text);
      const id = setTimeout(() => setToast(''), 2800);
      return () => clearTimeout(id);
    }
  }, [last?.at, last?.by, last?.text, partnerId, last]);

  // "Sen yokken": çiftlik bildirim göndermez; partnerin son ziyaretten beri yaptıkları açılışta kartta listelenir.
  const [away, setAway] = useState<FarmLog[] | null>(null);
  useEffect(() => {
    if (!couple?.id) return;
    const key = `farm.seen.${couple.id}`;
    AsyncStorage.getItem(key)
      .then((v) => {
        const since = Number(v ?? 0);
        const items = farmOf(couple)
          .log.filter((l) => l.by === partnerId && l.at > since)
          .slice(0, 4);
        if (items.length) setAway(items);
      })
      .catch(() => {});
    return () => {
      AsyncStorage.setItem(key, String(Date.now())).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [couple?.id]);
  useEffect(() => {
    if (!away) return;
    const id = setTimeout(() => setAway(null), 12_000);
    return () => clearTimeout(id);
  }, [away]);

  // Kamera: bütün araziyi ekrana sığdır; + ile yaklaşılır, sürükleyerek gezilir.
  const top = insets.top + 72; // geri/ad hapı + altın, elmas, kalp satırı
  const bottom = 116 + insets.bottom; // Sula/Topla hapları + alçak alt menü
  const OWN = ownBounds(farm);
  // Manzara ekranı her zaman kaplar: sığdırma ölçeği bunun altına inmez, kaydırma da resmin kenarında durur.
  const cover = box.w ? Math.max(box.h / BG.h, box.w / BG.w) * 1.03 : 0;
  const fit = box.w ? Math.max(cover, Math.min(1.5, box.w / (OWN.x1 - OWN.x0), (box.h - top - bottom) / (OWN.y1 - OWN.y0))) : 0.5;
  const s = Math.max(cover, fit * zoom);
  // Dünyanın içindeki arayüz parçaları (bildirim balonları) kamerayla büyüyüp küçülmez: ekranda hep aynı boyda görünür.
  const uiK = s ? Math.min(2.1, Math.max(0.7, 0.8 / s)) : 1;
  const clampT = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
  const tx = clampT(box.w / 2 - ((OWN.x0 + OWN.x1) / 2) * s + pan.x, box.w - (BG.x + BG.w) * s, -BG.x * s);
  const ty = clampT(top + (box.h - top - bottom) / 2 - ((OWN.y0 + OWN.y1) / 2) * s + pan.y, box.h - (BG.y + BG.h) * s, -BG.y * s);
  const ox = box.w / 2;
  const oy = top + (box.h - top - bottom) / 2;
  const cx = (OWN.x0 + OWN.x1) / 2;
  const cy = (OWN.y0 + OWN.y1) / 2;
  const cam = useRef({ s, tx, ty, zoom, pan, fit, ox, oy, cx, cy });
  cam.current = { s, tx, ty, zoom, pan, fit, ox, oy, cx, cy };
  useLayoutEffect(() => {
    camAnim.s.setValue(s);
    camAnim.tx.setValue(tx);
    camAnim.ty.setValue(ty);
  }, [camAnim, s, tx, ty]);
  // Parmak hareketinde çağrılır: yeniden çizim olmadan kamerayı taşır (yukarıdaki s/tx/ty hesabının aynısı).
  const camMove = useRef<(z: number, p: { x: number; y: number }) => void>(() => {});
  camMove.current = (z, p) => {
    const s2 = Math.max(cover, fit * z);
    const tx2 = clampT(box.w / 2 - ((OWN.x0 + OWN.x1) / 2) * s2 + p.x, box.w - (BG.x + BG.w) * s2, -BG.x * s2);
    const ty2 = clampT(top + (box.h - top - bottom) / 2 - ((OWN.y0 + OWN.y1) / 2) * s2 + p.y, box.h - (BG.y + BG.h) * s2, -BG.y * s2);
    camLive.current = { zoom: z, pan: p };
    cam.current = { ...cam.current, s: s2, tx: tx2, ty: ty2, zoom: z, pan: p };
    camAnim.s.setValue(s2);
    camAnim.tx.setValue(tx2);
    camAnim.ty.setValue(ty2);
  };
  // Parmak kalkınca: canlı kamera değerleri duruma işlenir (tek yeniden çizim; rozet boyu, ayrıntı düzeyi, görünürlük güncellenir).
  const camCommit = useRef(() => {});
  camCommit.current = () => {
    touching.current = false;
    const l = camLive.current;
    if (!l) return;
    camLive.current = null;
    setZoom(l.zoom);
    setPan(l.pan);
  };
  const drag = useRef({ x: 0, y: 0, moved: false });
  // İki parmakla yakınlaştırma (fotoğraf gibi): parmakların ortasındaki nokta yerinde kalır.
  const pinch = useRef<{ d0: number; z0: number; wx: number; wy: number } | null>(null);
  // En yakın görünüm çizimlerin çözünürlüğüyle sınırlıdır: daha fazla yakınlaşınca bina ve hayvanlar bulanıklaşırdı.
  const MAX_ZOOM = fit ? Math.min(4, Math.max(1.6, 2.6 / fit)) : 4;
  const maxZoomRef = useRef(MAX_ZOOM);
  // 1 = iç çiftlik ekrana sığar; daha küçüğü uzaklaşır ve bütün araziyi gösterir.
  // Manzara resmi ekranı her zaman kaplasın (üstte ve altta boşluk kalmasın): uzaklaşma buna göre sınırlanır.
  const MIN_ZOOM = Math.max(INNER / N, box.h && fit ? (box.h * 1.02) / (BG.h * fit) : INNER / N);
  const minZoomRef = useRef(MIN_ZOOM);
  minZoomRef.current = MIN_ZOOM;
  maxZoomRef.current = MAX_ZOOM;
  // Kaydırma da manzaranın kenarında durur: resmin dışı (boş gök ya da düz zemin) görünmez.
  const boxRef = useRef(box);
  boxRef.current = box;
  const clampPan = (x: number, y: number, sc: number) => {
    const c = cam.current;
    const b = boxRef.current;
    const xMin = b.w - (BG.x + BG.w) * sc - c.ox + c.cx * sc;
    const xMax = -BG.x * sc - c.ox + c.cx * sc;
    const yMin = b.h - (BG.y + BG.h) * sc - c.oy + c.cy * sc;
    const yMax = -BG.y * sc - c.oy + c.cy * sc;
    return {
      x: xMin > xMax ? (xMin + xMax) / 2 : Math.min(xMax, Math.max(xMin, x)),
      y: yMin > yMax ? (yMin + yMax) / 2 : Math.min(yMax, Math.max(yMin, y)),
    };
  };
  const clampRef = useRef(clampPan);
  clampRef.current = clampPan;
  // Tek dokunuşla iş: rozete ya da tek işi belli olan kareye dokununca sormadan yapılır (her render'da yenilenir).
  const quickRef = useRef<(wx: number, wy: number) => boolean>(() => false);
  const kissRef = useRef<(wx: number, wy: number) => boolean>(() => false);
  const placeRef = useRef<(i: number) => void>(() => {});

  const pr = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: () => {
          camCommit.current();
          if (quickPaint.current) seedApi.current?.end();
          if (sweeping.current) {
            sweeping.current = false;
            sweepApi.current.end();
          }
          if (liftTimer.current) clearTimeout(liftTimer.current);
          liftTimer.current = null;
          setLift(null);
        },
        onPanResponderGrant: (e) => {
          touching.current = true;
          drag.current = { ...cam.current.pan, moved: false };
          pinch.current = null;
          // Hızlı ekim: ürün seçiliyken tek parmak çiftliği kaydırmaz, dokunduğu ve üstünden geçtiği boş tarlalara eker.
          if (quickRef2.current && e.nativeEvent.touches.length < 2) {
            const crop = quickRef2.current;
            quickPaint.current = true;
            seedApi.current?.start(
              { a: { a: 'plant', i: -1, crop }, art: crop, cost: CROPS[crop].cost },
              e.nativeEvent.pageX,
              e.nativeEvent.pageY + 54,
            );
            seedApi.current?.move(e.nativeEvent.pageX, e.nativeEvent.pageY + 54);
            return;
          }
          // Basılı tutma: 0,4 sn kıpırdamadan durulursa altındaki eşya kaldırılır
          if (liftTimer.current) clearTimeout(liftTimer.current);
          const c = cam.current;
          const wx = (e.nativeEvent.locationX - c.tx) / c.s;
          const wy = (e.nativeEvent.locationY - c.ty) / c.s;
          const obj = objectAtRef.current(wx, wy);
          const i = obj >= 0 ? obj : tileAt(wx, wy);
          if (sweepRef.current && !placingRef.current && e.nativeEvent.touches.length < 2) {
            sweeping.current = true;
            sweepApi.current.start(i);
            return;
          }
          // Taşıma yalnız düzenleme modunda: normal oyunda basılı tutmak hiçbir şeyi yerinden oynatmaz.
          if (i >= 0 && editRef.current && !placingRef.current && liftableRef.current(i)) {
            liftTimer.current = setTimeout(() => {
              liftTimer.current = null;
              if (drag.current.moved || pinch.current) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              setLift({ from: i, wx, wy });
            }, 140);
          }
        },
        onPanResponderMove: (e, g) => {
          if (liftRef.current) {
            const c = cam.current;
            setLift({ ...liftRef.current, wx: (e.nativeEvent.locationX - c.tx) / c.s, wy: (e.nativeEvent.locationY - c.ty) / c.s });
            return;
          }
          const t = e.nativeEvent.touches;
          if (sweeping.current) {
            if (t.length < 2) {
              const c = cam.current;
              sweepApi.current.over(tileAt((e.nativeEvent.locationX - c.tx) / c.s, (e.nativeEvent.locationY - c.ty) / c.s));
              return;
            }
            // İkinci parmak gelince süpürme biter, kaydırma ve yakınlaştırma başlar.
            sweeping.current = false;
            sweepApi.current.end();
            drag.current.moved = true;
          }
          if (quickPaint.current) {
            if (t.length < 2) {
              seedApi.current?.move(e.nativeEvent.pageX, e.nativeEvent.pageY + 54);
              return;
            }
            // İkinci parmak gelince ekim biter, kaydırma ve yakınlaştırma başlar.
            seedApi.current?.end();
            drag.current.moved = true;
          }
          if (Math.hypot(g.dx, g.dy) > 14 && liftTimer.current) {
            clearTimeout(liftTimer.current);
            liftTimer.current = null;
          }
          if (t.length >= 2) {
            drag.current.moved = true;
            const c = cam.current;
            const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
            const mx = (t[0].locationX + t[1].locationX) / 2;
            const my = (t[0].locationY + t[1].locationY) / 2;
            if (!pinch.current) {
              // Parmakların ortasındaki dünya noktası
              pinch.current = { d0: d, z0: c.zoom, wx: (mx - c.tx) / c.s, wy: (my - c.ty) / c.s };
              return;
            }
            const z = Math.min(maxZoomRef.current, Math.max(minZoomRef.current, (pinch.current.z0 * d) / pinch.current.d0));
            const s2 = c.fit * z;
            camMove.current(
              z,
              z === 1 && Math.abs(c.pan.x) + Math.abs(c.pan.y) < 1
                ? { x: 0, y: 0 }
                : clampRef.current(mx - c.ox - (pinch.current.wx - c.cx) * s2, my - c.oy - (pinch.current.wy - c.cy) * s2, s2),
            );
            return;
          }
          if (pinch.current) return; // iki parmaktan tek parmağa düşünce sürükleme başlamasın
          if (Math.hypot(g.dx, g.dy) > 6) drag.current.moved = true;
          if (drag.current.moved) {
            // ekran merkezindeki dünya noktası arazinin dışına çıkmasın
            const c = cam.current;
            const x = Math.min((c.cx - FULL.x0) * c.s, Math.max((c.cx - FULL.x1) * c.s, drag.current.x + g.dx));
            const y = Math.min((c.cy - FULL.y0) * c.s, Math.max((c.cy - FULL.y1) * c.s, drag.current.y + g.dy));
            camMove.current(c.zoom, clampRef.current(x, y, c.s));
          }
        },
        onPanResponderRelease: (e) => {
          camCommit.current();
          if (quickPaint.current) {
            seedApi.current?.end();
            return;
          }
          if (sweeping.current) {
            sweeping.current = false;
            sweepApi.current.end();
            return;
          }
          if (liftTimer.current) {
            clearTimeout(liftTimer.current);
            liftTimer.current = null;
          }
          if (liftRef.current) {
            const c = cam.current;
            const to = tileAt((e.nativeEvent.locationX - c.tx) / c.s, (e.nativeEvent.locationY - c.ty) / c.s);
            liftDropRef.current(liftRef.current.from, to);
            setLift(null);
            return;
          }
          if (drag.current.moved || pinch.current) return;
          const c = cam.current;
          const wx = (e.nativeEvent.locationX - c.tx) / c.s;
          const wy = (e.nativeEvent.locationY - c.ty) / c.s;
          // Yerleştirme modu: dükkandan seçilen şey dokunulan kareye konur.
          if (placingRef.current) {
            const i = tileAt(wx, wy);
            if (i >= 0) placeRef.current(i);
            return;
          }
          // Girişte bekleyen çift: dokununca hazırlanan ürünler teslim edilir.
          if (visitTapRef.current(wx, wy)) return;
          // Posta kutusu (ve üstündeki rozet): sipariş defteri açılır.
          if (mailHit(wx, wy)) {
            setSel(null);
            setShowLog(false);
            setShowShop(false);
            setShowOrders(true);
            return;
          }
          // Köpek: ad verme ekranı açılır.
          if (dogHit(wx, wy)) {
            // Adı varsa sevilir (zıplar, kalp çıkar); adı yoksa ad verme ekranı açılır. Ad üstteki rozetten de değişir.
            dogFx.poke?.();
            if (!dogFx.named) setNaming(true);
            return;
          }
          // Pazar tezgâhı: çiftçi pazarı açılır.
          if (stallHit(wx, wy)) {
            setSel(null);
            setShowLog(false);
            setShowOrders(false);
            setShowShop(false);
            setShowMarket(true);
            return;
          }
          // Aradaki öpücük balonu: dokununca avatar partnerin yanına yürür.
          if (kissRef.current(wx, wy)) return;
          setPop(null);
          // Düzenleme modunda dokunuş iş yapmaz (toplama, yemleme…); yalnız seçer.
          if (!editRef.current && quickRef.current(wx, wy)) {
            setSel(null);
            setShowLog(false);
            setShowOrders(false);
            setShowShop(false);
            return;
          }
          const obj = objectAtRef.current(wx, wy);
          const i = obj >= 0 ? obj : tileAt(wx, wy);
          if (editRef.current && multiRef.current.list) {
            // Çoklu seçim açık: dokunuş seçer / bırakır; taşıma bekleniyorsa hedefi belirler.
            if (i >= 0) multiTap.current(multiRef.current.move ? tileAt(wx, wy) : i);
            return;
          }
          setSel((old) => (i < 0 || old === i ? null : i));
          setShowLog(false);
          setShowOrders(false);
          setShowShop(false);
          setPlantAll(false);
        },
      }),
    [],
  );

  // Avatarın yürüyüşü bitince sıradaki iş yapılır.
  const arrived = useRef<(() => void) | null>(null);
  // İki kişilik sahnede avatar sahne karesinde durur; ekrandaki yeri değişmeyecekse yürüyüş beklenmez.
  const sceneTileRef = useRef<number | null>(null);
  const walkTo = (i: number) =>
    new Promise<void>((res) => {
      // Yarıda kalan önceki yürüyüşü bekleyen varsa serbest bırak (asılı kalmasın).
      arrived.current?.();
      arrived.current = null;
      if (i === myTileRef.current) return res();
      myTileRef.current = i;
      setMyTile(i);
      if (sceneTileRef.current !== null) return res();
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (arrived.current === finish) arrived.current = null;
        res();
      };
      // Güvenlik: "vardım" haberi herhangi bir nedenle gelmezse iş sırası kilitlenmesin.
      const timer = setTimeout(finish, 7000);
      arrived.current = finish;
    });
  const queue = useRef<Action[]>([]);
  const busy = useRef(false);
  // Yürünüp henüz kaydedilmemiş iş (ekran kapanırsa sıradakilerle birlikte topluca kaydedilir).
  const current = useRef<Action | null>(null);
  // Yürünüp bitirilmiş, topluca kaydedilmeyi bekleyen işler. Art arda verilen işler (hepsini sula, topla, çit diz…)
  // tek tek değil 10'arlı tek yazmayla kaydedilir: hem hızlı, hem veritabanı kotasını yemez.
  const batch = useRef<Action[]>([]);
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toolTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushing = useRef(false);
  const retries = useRef(0); // art arda başarısız kayıt denemesi
  const retryAt = useRef(false);
  const [pending, setPending] = useState(0); // bağlantı bekleyen iş sayısı (ekranda küçük uyarı)
  // Tempolu iş sırası (henüz ekranda yapılmamış işler) ve onu yürüten döngünün bayrağı.
  const paceQ = useRef<Action[]>([]);
  const pacing = useRef(false);
  const doQuickRef = useRef<(job: Action) => void>(() => {});
  // Aynı çizimde art arda verilen işler birbirinin sonucunu görsün diye yerel deneme zinciri; her çizimde sıfırlanır.
  const simFarm = useRef<Farm | null>(null);
  simFarm.current = null;
  const farmRef = useRef(farm);
  farmRef.current = farm;
  // Atölye seçilince kamera makineyi ekranın ortasının biraz altına getirir. Atölye ekranı açıkken çiftlik kaydırılamaz;
  // böylece ürünler, kurdele ve sıra hep aynı yerde durur (kaydırınca çerçeveler oynamaz).
  // Yakınlık da sabitlenir (atölye ekranda hep ~150 genişlikte): yerleşim her atölyede ve her kamerada aynı görünür.
  // Ekran kapanınca kamera eski yerine ve yakınlığına döner.
  const camBack = useRef<{ zoom: number; pan: { x: number; y: number } } | null>(null);
  const panNow = useRef(pan);
  panNow.current = pan;
  const zoomNow = useRef(zoom);
  zoomNow.current = zoom;
  useEffect(() => {
    const t = sel === null ? undefined : farmRef.current.tiles[sel];
    if (sel === null || !(t?.k === 'decor' && DECOR[t.item].station)) {
      if (camBack.current) {
        setZoom(camBack.current.zoom);
        setPan(camBack.current.pan);
        camBack.current = null;
      }
      return;
    }
    const c = cam.current;
    const at = center(...rc(sel));
    if (!camBack.current) camBack.current = { zoom: zoomNow.current, pan: panNow.current };
    const base = c.s / zoomNow.current; // yakınlık 1 iken ölçek
    const z = Math.min(3, Math.max(minZoomRef.current, 176 / (TW * DECOR[t.item].w) / base));
    const s2 = base * z;
    setZoom(z);
    setPan(clampRef.current(box.w / 2 - c.ox + (c.cx - at.x) * s2, box.h * 0.62 - c.oy + (c.cy - at.y) * s2, s2));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);
  // Ekran kapanınca ya da uygulama arka plana geçince telefon uygulamayı durdurur; avatar yürüyemez.
  // Bekleyen işler o anda animasyonsuz, tek yazmayla kaydedilir. Geri dönünce yarıda kalmış yürüyüş serbest bırakılır.
  const flushCtx = useRef({ coupleId: couple?.id, uid, myName, partnerName });
  flushCtx.current = { coupleId: couple?.id, uid, myName, partnerName };
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        // Uygulama öne geldi: saat yeniden sunucuyla eşitlenir (arada telefon saati değiştirilmiş olabilir).
        const cc = flushCtx.current;
        if (cc.coupleId && cc.uid) syncClock(cc.coupleId, cc.uid);
        arrived.current?.();
        arrived.current = null;
        // Bağlantı bekleyen iş varsa hemen yeniden denenir.
        if (batch.current.length && !flushing.current) flushSoonRef.current(200);
        return;
      }
      // iOS'ta bildirim paneli, izin penceresi gibi geçici durumlar 'inactive' gelir; işler yalnız gerçekten arka plana geçince kaydedilir.
      if (state !== 'background') return;
      const pending = [...batch.current, ...paceQ.current, ...(current.current ? [current.current] : []), ...queue.current];
      batch.current = [];
      paceQ.current = [];
      current.current = null;
      queue.current = [];
      const c = flushCtx.current;
      if (pending.length && c.coupleId) farmFlush(c.coupleId, c.uid, c.myName, c.partnerName, pending).catch(() => {});
      setMine([]);
      // Arka plana geçtim: partner beni çiftlikte saymasın.
      if (c.coupleId && c.uid) publishLive(c.coupleId, c.uid, { tile: myTileRef.current, tool: null, acts: [], atMs: 0 });
    });
    return () => {
      sub.remove();
      // Çiftlikten çıkılırken bekleyen işler kaybolmasın: son toplu kayıt hemen gönderilir.
      if (flushTimer.current) clearTimeout(flushTimer.current);
      const left = [...batch.current.splice(0), ...paceQ.current.splice(0)];
      const c = flushCtx.current;
      if (left.length && c.coupleId) farmFlush(c.coupleId, c.uid, c.myName, c.partnerName, left).catch(() => {});
    };
  }, []);
  const closeQuickRef = useRef<() => void>(() => {});
  const closeQuick = () => closeQuickRef.current();
  const flash = (text: string) => {
    setSay(text);
    setTimeout(() => setSay(''), 1800);
  };
  useEffect(() => {
    if (couple?.id && uid) syncClock(couple.id, uid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [couple?.id, uid]);
  // Günlük görevden gelen altın çiftlik açılınca kendiliğinden alınır (ekranda ayrı düğmesi yok).
  const bankNow = couple?.dreamBank ?? 0;
  useEffect(() => {
    if (!couple?.id || !uid || bankNow <= 0) return;
    collectDreamBank(couple.id, uid, myName)
      .then((n) => n && flash(`+${n} altın kumbaradan geldi`))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankNow > 0, couple?.id, uid]);

  // Çiftçi pazarı: çiftlik açılınca satılan ilanların bedeli tahsil edilir, süresi dolanlar depoya döner (tek sorgu).
  const coupleId = couple?.id;
  useEffect(() => {
    if (!coupleId || !uid) return;
    settleMine({ coupleId, uid, name: myName, partnerName })
      .then((r) => {
        if (r.sold) {
          setSay(`Pazarda ${r.sold} ilanın satıldı: +${r.coins} altın 🧺`);
          setTimeout(() => setSay(''), 3500);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coupleId, uid]);

  // Öpücük efekti: verilen karenin üstünde kalpler uçar.
  const hearts = (tile: number) => {
    const { x, y } = center(...rc(tile));
    ['💋', '❤️', '💕'].forEach((text, k) => {
      const id = Date.now() + Math.random();
      setTimeout(() => {
        setFloats((f) => [...f, { id, x: x + (k - 1) * 18, y: y - TW * (0.7 + k * 0.15), text }]);
        setTimeout(() => setFloats((f) => f.filter((q) => q.id !== id)), 1300);
      }, k * 220);
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  heartsRef.current = hearts;

  // Sıradan işler (ekme, sulama, toplama, taşıma, kurma, atölyede üretim…) anında yapılır: kural yerelde denenir, sonuç hemen ekranda
  // görünür, avatar beklenmeden o kareye yürür, kayıt arkadan toplu gider. Böylece hiçbir iş yürüyüşü ya da ağı beklemez.
  const NOT_PLAIN = ['kiss', 'deliver', 'handover', 'note', 'sell', 'harvestDay', 'unlock', 'gift', 'openGift'];
  const isPlain = (job: Action) => !('scene' in job && job.scene) && !NOT_PLAIN.includes(job.a);
  const flushSoonRef = useRef<(ms: number) => void>(() => {});
  const flushSoon = (ms: number) => {
    if (flushTimer.current) clearTimeout(flushTimer.current);
    flushTimer.current = setTimeout(flushBatch, ms);
  };
  flushSoonRef.current = flushSoon;
  async function flushBatch() {
    flushTimer.current = null;
    if (flushing.current || !couple) return;
    flushing.current = true;
    try {
      while (batch.current.length) {
        const acts = batch.current.splice(0, 10);
        const together = acts.some((x) => {
          const tl = x.a === 'water' ? farmOf(couple).tiles[x.i] : undefined;
          return tl?.k === 'crop' && tl.by !== uid;
        });
        const seq = markSent(acts);
        let n = -2;
        // Kayıt isteği: önce 12 sn beklenir; yanıt gelmezse "bağlantı yavaş" denir ama istek bırakılmaz, sonucu beklenir
        // (aynı işi ikinci kez göndermek çift kayda yol açabilirdi).
        const req = farmFlush(couple.id, uid, myName, partnerName, acts, seq).catch(() => -2);
        n = await Promise.race([req, sleep(12000).then(() => -1)]);
        if (n === -1) {
          setPending(acts.length + batch.current.length);
          n = await req;
        }
        if (n === -2) {
          // Kaydedilemedi (bağlantı yok): işler silinmez, sırada bekler ve bağlantı gelince kendiliğinden yeniden denenir.
          retries.current++;
          if (retries.current <= 8) {
            batch.current.unshift(...acts);
            setMine((m) => m.map((x) => (acts.includes(x.a) ? { a: x.a, sent: false } : x)));
            setPending(batch.current.length);
            retryAt.current = true;
            break;
          }
          retries.current = 0;
          setPending(0);
          flash('Kaydedilemedi; bağlantı gelince tekrar dene');
        } else {
          retries.current = 0;
          setPending(0);
        }
        if (n === -2) {
          // yukarıda bildirildi
        } else if (n < acts.length) flash(n ? `${n} iş yapıldı, ${acts.length - n} olmadı` : 'Olmadı');
        // Hiçbiri kaydedilmediyse kayıt değişmez; ekrandaki geçici hâl elle geri alınır.
        settle(seq, n > 0);
        if (n > 0) logActivityCapped(couple.id, uid, together ? 'farmTogether' : 'farm');
      }
      if (!busy.current && !queue.current.length && !paceQ.current.length) {
        const rest = restNear(farmOf(couple), myTileRef.current);
        if (partnerHereRef.current) publishLive(couple.id, uid, { tile: rest, tool: null, acts: [] });
        if (rest !== myTileRef.current) void walkTo(rest);
      }
    } finally {
      flushing.current = false;
      if (retryAt.current) {
        // Yeniden deneme: 4, 8, 16 … en çok 30 saniye arayla; uygulama öne gelince de hemen denenir.
        retryAt.current = false;
        flushSoon(Math.min(30000, 2000 * 2 ** retries.current));
      } else if (batch.current.length) flushSoon(50);
    }
  }
  // İşler sırayla, kısa bir tempoyla yapılır: avatar kareden kareye yürür, her iş o vardıkça görünür. Ağ beklenmez
  // (kayıt arkadan toplu gider) ama hepsi aynı anda da olmaz; çok iş birikince tempo hızlanır.
  function quick(job: Action) {
    paceQ.current.push(job);
    if (pacing.current) return;
    pacing.current = true;
    (async () => {
      try {
        while (paceQ.current.length) {
          const next = paceQ.current.shift()!;
          const far =
            ![
              'skipOrder',
              'bigGive',
              'rename',
              'nameDog',
              'depotUp',
              'colClaim',
              'visitOpen',
              'plusBox',
              'festBox',
              'festKit',
              'badge',
              'master',
              'storeAll',
              'unboxAll',
              'wallTheme',
            ].includes(next.a) &&
            next.i >= 0 &&
            next.i < N * N &&
            next.i !== myTileRef.current;
          const left = paceQ.current.length;
          // Ekim beklemez: tohum bırakıldığı anda tarlada görünür (eskiden karakter her kareye yürüyene kadar tarla boş duruyor,
          // art arda ekimde son kareler saniyelerce ekilmemiş görünüyordu). Karakter yalnız son ekilen kareye yürür.
          const instant = next.a === 'plant';
          if (far && !(instant && left > 0)) void walkTo(next.i);
          if (!instant) await sleep(!far ? 120 : left > 20 ? 150 : left > 6 ? 230 : 340);
          doQuickRef.current(next);
        }
      } finally {
        pacing.current = false;
      }
    })();
  }
  function doQuick(job: Action) {
    if (!couple) return;
    const base = simFarm.current ?? farmRef.current;
    const sim = applyAction(base, job, uid, (by) => (by === uid ? 'kendi' : `${partnerName}’in`), myName, srvNow(), null);
    if (typeof sim === 'string') return flash(sim);
    simFarm.current = sim.farm;
    if (job.a === 'plusBox') flash(`Plus sandığı: ${sim.text.split(': ')[1] ?? ''}`);
    // Toplama işleri: depoya ne girdiği hemen gösterilir.
    if (['collect', 'gather', 'harvest', 'pick', 'collectProd'].includes(job.a)) {
      const got = Object.entries(sim.farm.stock)
        .map(([k, n]) => [k, n - (base.stock[k] ?? 0)] as const)
        .filter(([, n]) => n > 0);
      const at = center(...rc(job.i));
      got.forEach(([k, n], idx) => {
        const fid = Date.now() + Math.random();
        setTimeout(() => {
          setFloats((f) => [
            ...f,
            { id: fid, x: at.x, y: at.y - TW * 1.1, text: `+${n} ${PRODUCT_NAME[k] ?? ''}`.trim(), art: k, to: depotAt.current },
          ]);
          setTimeout(() => setFloats((f) => f.filter((q) => q.id !== fid)), 1750);
        }, idx * 350);
      });
    }
    if (job.a === 'bigGive') {
      flash(sim.gained ? `Büyük sipariş tamamlandı: +${sim.gained} altın, 2 balta, 1 kazma 🎉` : 'Ürünler büyük siparişe verildi');
      if (sim.gained) sfx('altin');
    }
    if (sim.drop) {
      const d = sim.drop;
      const at = center(...rc(job.i));
      const fid = Date.now() + Math.random();
      setTimeout(() => {
        setFloats((f) => [...f, { id: fid, x: at.x, y: at.y - TW * 1.5, text: `Sürpriz! ${d.text}`, art: d.art }]);
        setTimeout(() => setFloats((f) => f.filter((q) => q.id !== fid)), 1750);
        sfx('altin');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }, 350);
    }
    if (['collect', 'gather', 'harvest', 'pick', 'collectProd'].includes(job.a)) sfx('topla');
    else if (job.a === 'cook') sfx('uretim');
    else if (['build', 'tree', 'decor', 'adopt'].includes(job.a)) sfx('satinal');
    else if (['plant', 'till'].includes(job.a)) sfx('ek');
    else if (job.a === 'water') sfx('sulama');
    if (job.a === 'plant') {
      const at = center(...rc(job.i));
      const fid = Date.now() + Math.random();
      const cropId = job.crop;
      setFloats((f) => [...f, { id: fid, x: at.x, y: at.y - TW * 0.5, text: `-${CROPS[cropId].cost}`, art: 'coin' }]);
      setTimeout(() => setFloats((f) => f.filter((q) => q.id !== fid)), 1750);
    }
    batch.current.push(job);
    setMine((m) => [...m, { a: job, sent: false }]);
    const tl = job.a === 'water' ? 'can' : job.a === 'plant' || job.a === 'till' ? 'seed' : null;
    setTool(tl);
    if (toolTimer.current) clearTimeout(toolTimer.current);
    toolTimer.current = setTimeout(() => setTool(null), 700);
    if (partnerHereRef.current) publishLive(couple.id, uid, { tile: job.i, tool: tl, acts: [...batch.current] });
    // Art arda gelen işler tek yazmada toplanır: son işten kısa süre sonra ya da 10 iş birikince gönderilir.
    flushSoon(batch.current.length >= 10 ? 0 : 450);
  }

  doQuickRef.current = doQuick;

  // Sürükleyerek yapılan işlerin toplu hâli: hepsi tek seferde denenir, ekran bir kez çizilir, ses ve uçan yazı bir kez çıkar.
  function doQuickMany(jobs: Action[]) {
    if (!couple || !jobs.length) return;
    if (jobs.length === 1) return doQuick(jobs[0]);
    const base = simFarm.current ?? farmRef.current;
    let cur = base;
    const ok: Action[] = [];
    let err = '';
    let spent = 0;
    for (const job of jobs) {
      const sim = applyAction(cur, job, uid, (by) => (by === uid ? 'kendi' : `${partnerName}’in`), myName, srvNow(), null);
      if (typeof sim === 'string') {
        err = err || sim;
        continue;
      }
      cur = sim.farm;
      ok.push(job);
      if (job.a === 'plant') spent += CROPS[job.crop].cost;
      if (sim.drop) {
        const d = sim.drop;
        const at = center(...rc(job.i));
        const fid = Date.now() + Math.random();
        setTimeout(() => {
          setFloats((f) => [...f, { id: fid, x: at.x, y: at.y - TW * 1.5, text: `Sürpriz! ${d.text}`, art: d.art }]);
          setTimeout(() => setFloats((f) => f.filter((q) => q.id !== fid)), 1750);
          sfx('altin');
        }, 350);
      }
    }
    if (err) flash(err);
    if (!ok.length) return;
    simFarm.current = cur;
    const last = ok[ok.length - 1];
    const at = center(...rc(last.i));
    const texts: { text: string; art: string }[] = Object.entries(cur.stock)
      .map(([k, n]) => [k, n - (base.stock[k] ?? 0)] as const)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => ({ text: `+${n} ${PRODUCT_NAME[k] ?? ''}`.trim(), art: k }));
    if (spent > 0) texts.push({ text: `-${spent.toLocaleString('tr-TR')}`, art: 'coin' });
    if (texts.length) {
      // Uçan yazılar tek seferde eklenir ve tek seferde kaldırılır (her biri için ekran ayrı ayrı çizilmez).
      const ids = texts.map(() => Date.now() + Math.random());
      setFloats((f) => [
        ...f,
        ...texts.map((x, k) => ({ id: ids[k], x: at.x + (k - (texts.length - 1) / 2) * 46, y: at.y - TW * 1.1, ...x })),
      ]);
      setTimeout(() => setFloats((f) => f.filter((q) => !ids.includes(q.id))), 1750);
    }
    const a0 = last.a;
    if (['collect', 'gather', 'harvest', 'pick', 'collectProd'].includes(a0)) sfx('topla');
    else if (a0 === 'cook') sfx('uretim');
    else if (['build', 'tree', 'decor', 'adopt'].includes(a0)) sfx('satinal');
    else if (['plant', 'till'].includes(a0)) sfx('ek');
    else if (a0 === 'water') {
      sfx('sulama');
      Haptics.selectionAsync().catch(() => {});
    } else if (a0 === 'feed') Haptics.selectionAsync().catch(() => {});
    else if (a0 === 'sellOne' || a0 === 'sell') sfx('altin');
    batch.current.push(...ok);
    setMine((m) => [...m, ...ok.map((a) => ({ a, sent: false }))]);
    const tl = a0 === 'water' ? 'can' : a0 === 'plant' || a0 === 'till' ? 'seed' : null;
    setTool(tl);
    if (toolTimer.current) clearTimeout(toolTimer.current);
    toolTimer.current = setTimeout(() => setTool(null), 700);
    if (partnerHereRef.current) publishLive(couple.id, uid, { tile: last.i, tool: tl, acts: [...batch.current] });
    flushSoon(batch.current.length >= 10 ? 0 : 450);
    void walkTo(last.i);
  }
  const paintCommit = () => {
    if (paintTimer.current) clearTimeout(paintTimer.current);
    paintTimer.current = null;
    const jobs = paintJobs.current.splice(0);
    if (!jobs.length) return;
    doQuickMany(jobs);
    paintRef.current?.clearDone();
  };
  const paintCommitRef = useRef(paintCommit);
  paintCommitRef.current = paintCommit;

  // "Hepsini sat" geri alınmaz: önce kaç ürünün kaç altına gideceği ve açık siparişlerin beklediği ürünler sorulur.
  const confirmSellAll = () => {
    const f = couple ? farmOf(couple) : null;
    if (!f) return;
    const n = stockCount(f);
    if (!n) return flash('Depo boş');
    const need = f.orders
      .filter((o) => o.openAt <= srvNow() && !o.packed)
      .reduce((a, o) => a + Object.entries(orderLeft(o)).reduce((b, [k, q]) => b + Math.min(q, f.stock[k] ?? 0), 0), 0);
    Alert.alert(
      'Depodaki her şey satılsın mı?',
      `${n} ürün ${stockValue(f).toLocaleString('tr-TR')} altına satılacak. Bu geri alınmaz.` +
        (need
          ? `\n\nDikkat: bunların ${need} tanesi açık siparişlerde isteniyor; satarsan o siparişler için yeniden üretmen gerekir.`
          : ''),
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Hepsini sat', style: 'destructive', onPress: () => work({ a: 'sell', i: PILE_TILE }) },
      ],
    );
  };
  // Düzenleme modunda yapılan geri alınabilir işi geçmişe yazar (önce yerelde denenir; kural reddediyorsa yazılmaz).
  const recordEdit = (a: Action) => {
    const f = farmRef.current;
    if (typeof applyAction(f, a, uid, () => '', myName, srvNow(), null) === 'string') return;
    const t = f.tiles[a.i];
    let undo: Action[] | null = null;
    if (a.a === 'move') undo = [{ a: 'move', i: a.from, from: a.i }];
    else if (a.a === 'flip') undo = [{ a: 'flip', i: a.i }];
    else if (a.a === 'store' && t?.k === 'decor') undo = [{ a: 'unstore', i: a.i, key: t.item }];
    else if (a.a === 'store' && boxable(f, a.i)) undo = [{ a: 'unbox', i: a.i, g: boxKey(t) }];
    else if (a.a === 'unstore' || a.a === 'unbox') undo = [{ a: 'store', i: a.i }];
    else if (a.a === 'unboxAll')
      undo = (f.box ?? []).flatMap((e): Action[] => (f.tiles[e.from]?.k === 'grass' ? [{ a: 'store', i: e.from }] : []));
    else if (a.a === 'moveBarn') undo = [{ a: 'moveBarn', i: a.what === 'house' ? houseTile(f) : barnTile(f), what: a.what }];
    else if (a.a === 'storeAll') {
      const note = noteTile(f);
      undo = [
        ...f.tiles.flatMap((x, j): Action[] => (x.k === 'decor' && j !== note ? [{ a: 'unstore', i: j, key: x.item }] : [])),
        { a: 'unboxAll', i: 0 },
      ];
    } else if (a.a === 'storeWalls')
      undo = f.tiles.flatMap((x, j): Action[] => (x.k === 'decor' && DECOR[x.item].wall ? [{ a: 'unstore', i: j, key: x.item }] : []));
    if (!undo) return;
    if (undoGroup.current) {
      undoGroup.current.undo.unshift(...undo);
      undoGroup.current.redo.push(a);
      return;
    }
    undoStack.current.push({ undo, redo: [a] });
    redoStack.current = [];
    setHist({ undo: undoStack.current.length, redo: 0 });
  };
  const stepEdit = (dir: 'undo' | 'redo') => {
    const from = dir === 'undo' ? undoStack.current : redoStack.current;
    const step = from.pop();
    if (!step) return;
    (dir === 'undo' ? redoStack.current : undoStack.current).push(step);
    undoing.current = true;
    (dir === 'undo' ? step.undo : step.redo).forEach((x) => void work(x));
    undoing.current = false;
    setHist({ undo: undoStack.current.length, redo: redoStack.current.length });
    Haptics.selectionAsync().catch(() => {});
  };
  const clearEdit = () => {
    undoStack.current = [];
    redoStack.current = [];
    setHist({ undo: 0, redo: 0 });
    setMulti(null);
    setMultiMove(false);
    setSweep(false);
  };
  // Çoklu seçim: dokunulan taşınabilir şeyi seçer ya da bırakır; taşıma bekleniyorsa hepsini aynı kaydırmayla hedefe taşır.
  multiTap.current = (i: number) => {
    const list = multi ?? [];
    if (!multiMove) {
      if (!liftableRef.current(i)) return flash('Bu taşınamaz');
      Haptics.selectionAsync().catch(() => {});
      setMulti(list.includes(i) ? list.filter((x) => x !== i) : [...list, i]);
      return;
    }
    if (!list.length || i < 0) return;
    const [r0, c0] = rc(list[0]);
    const [r1, c1] = rc(i);
    const dr = r1 - r0;
    const dc = c1 - c0;
    if (!dr && !dc) return;
    const f = farmRef.current;
    const to = list.map((j) => {
      const [r, c] = rc(j);
      const rr = r + dr;
      const cc = c + dc;
      return rr < 0 || cc < 0 || rr >= N || cc >= N ? -1 : rr * N + cc;
    });
    // Çakışma kontrolü: her parçanın hedefi boş çimen olmalı (ya da bu taşımada boşalacak bir kare).
    const bad = to.filter((j) => j < 0 || !(f.tiles[j]?.k === 'grass' || list.includes(j))).length;
    if (bad) return flash(`${bad} parça oraya sığmıyor; başka bir yer seç`);
    // Sıra: hedefi hâlâ dolu olan parça bekler (zincirleme kaydırmada önce öndeki taşınır).
    const order: number[] = [];
    const left = list.map((_, k) => k);
    while (left.length) {
      const k = left.findIndex((q) => !left.some((w) => w !== q && list[w] === to[q]));
      if (k < 0) return flash('Bu kaydırma parçaları birbirinin üstüne getiriyor; başka bir yer seç');
      order.push(left.splice(k, 1)[0]);
    }
    undoGroup.current = { undo: [], redo: [] };
    order.forEach((k) => void work({ a: 'move', i: to[k], from: list[k] }));
    const g = undoGroup.current;
    undoGroup.current = null;
    if (g.redo.length) {
      undoStack.current.push(g);
      redoStack.current = [];
      setHist({ undo: undoStack.current.length, redo: 0 });
    }
    setMulti(to);
    setMultiMove(false);
  };
  sweepApi.current = {
    start: (i) => {
      sweepSeen.current = new Set();
      undoGroup.current = { undo: [], redo: [] };
      sweepApi.current.over(i);
    },
    over: (i) => {
      if (i < 0 || sweepSeen.current.has(i)) return;
      const f = farmRef.current;
      const tl = f.tiles[i];
      if (!tl || (tl.k !== 'decor' && !boxable(f, i))) return;
      sweepSeen.current.add(i);
      if (i === noteTile(f)) return flash('Not Ağacı yerinde kalır');
      Haptics.selectionAsync().catch(() => {});
      void work({ a: 'store', i });
    },
    end: () => {
      const g = undoGroup.current;
      undoGroup.current = null;
      if (g?.redo.length) {
        undoStack.current.push(g);
        redoStack.current = [];
        setHist({ undo: undoStack.current.length, redo: 0 });
      }
    },
  };
  const multiStore = () => {
    const list = (multi ?? []).filter((j) => farmRef.current.tiles[j]?.k === 'decor');
    if (!list.length) return flash('Seçilenler arasında depoya kaldırılacak süs yok');
    undoGroup.current = { undo: [], redo: [] };
    list.forEach((j) => void work({ a: 'store', i: j }));
    const g = undoGroup.current;
    undoGroup.current = null;
    if (g.redo.length) {
      undoStack.current.push(g);
      redoStack.current = [];
      setHist({ undo: undoStack.current.length, redo: 0 });
    }
    setMulti([]);
  };
  async function work(a: Action) {
    if (editRef.current && !undoing.current) recordEdit(a);
    if (isPlain(a)) return quick(a);
    queue.current.push(a);
    if (busy.current || !couple || !partnerId) return;
    busy.current = true;
    // Kalp için: bu partide tek başına mı iş yapıldı, yoksa birlikte bir şey mi?
    let solo = false;
    let together = false;
    try {
      while (queue.current.length) {
        const job = queue.current.shift()!;
        current.current = job;
        const tl = job.a === 'water' ? 'can' : job.a === 'plant' || job.a === 'till' ? 'seed' : null;
        // Toplu kayıt: sahnesiz, sıradan işler birikir; sıra bitince ya da 10 olunca tek yazmayla gider.
        const plain =
          !('scene' in job && job.scene) &&
          !['kiss', 'deliver', 'handover', 'note', 'sell', 'harvestDay', 'unlock', 'gift', 'openGift'].includes(job.a);
        // Partner de çiftlikteyse nereye gittiğimi ve henüz kaydedilmemiş işlerimi anında görür.
        if (partnerHereRef.current)
          publishLive(couple.id, uid, { tile: job.i, tool: tl, acts: plain ? [...batch.current, job] : batch.current });
        // Yürüyüş yalnızca anlamı olduğu yerde beklenir (öpücük, elden teslim, sahneler); diğerlerinde avatar arkadan gelir.
        if (job.a === 'kiss' || job.a === 'handover' || job.a === 'harvestDay' || ('scene' in job && job.scene)) {
          await walkTo(job.i);
          await sleep(250);
        } else void walkTo(job.i);
        // Bu iş ekran kapanırken topluca kaydedildiyse yeniden gönderme.
        if (current.current !== job) continue;
        current.current = null;
        const before = farmOf(couple).tiles[job.i];
        const farmBefore = farmOf(couple);
        const ordBefore = job.a === 'deliver' ? farmBefore.orders.find((o) => o.id === job.order) : undefined;
        // Toplama işleri: depoya ne girdiği hemen gösterilir (iş topluca kaydedilse bile). Aynı kural yerelde denenir,
        // depo farkı alınır; kural reddederse (hazır değil vb.) bir şey gösterilmez.
        if (['collect', 'gather', 'harvest', 'pick', 'collectProd'].includes(job.a)) {
          const sim = applyAction(farmBefore, job, uid, () => '', myName, srvNow(), null);
          if (typeof sim !== 'string') {
            const got = Object.entries(sim.farm.stock)
              .map(([k, n]) => [k, n - (farmBefore.stock[k] ?? 0)] as const)
              .filter(([, n]) => n > 0);
            const at = center(...rc(job.i));
            got.forEach(([k, n], idx) => {
              const fid = Date.now() + Math.random();
              setTimeout(() => {
                setFloats((f) => [
                  ...f,
                  { id: fid, x: at.x, y: at.y - TW * 1.1, text: `+${n} ${PRODUCT_NAME[k] ?? ''}`.trim(), art: k, to: depotAt.current },
                ]);
                setTimeout(() => setFloats((f) => f.filter((q) => q.id !== fid)), 1750);
              }, idx * 350);
            });
          }
        }
        const packedBefore = farmBefore.orders.filter((o) => o.packed);
        const handBefore = job.a === 'handover' ? farmBefore.orders.find((o) => o.id === job.order) : undefined;
        if (plain && (queue.current.length > 0 || batch.current.length > 0)) {
          if (job.a === 'water' && before?.k === 'crop' && before.by !== uid) together = true;
          else solo = true;
          batch.current.push(job);
          setMine((m) => [...m, { a: job, sent: false }]);
          if (queue.current.length > 0 && batch.current.length < 10) continue;
        }
        if (batch.current.length) {
          const acts = batch.current;
          batch.current = [];
          // Gönderilen işler kayıt gelince üst katmandan düşer (bkz. mine).
          const seq = markSent(acts);
          try {
            const n = await Promise.race([farmFlush(couple.id, uid, myName, partnerName, acts, seq), sleep(12000).then(() => -1)]);
            if (n === -1) flash('Bağlantı yavaş, tekrar dene');
            else if (n < acts.length) flash(n ? `${n} iş yapıldı, ${acts.length - n} olmadı` : 'Olmadı');
            // Yanıt gecikse de istek sürüyor olabilir: kayda geçerse farmAck ile, geçmezse 8 sn sonra düşer.
            settle(seq, n !== 0);
          } catch {
            flash('Olmadı, tekrar dene');
            settle(seq, false);
          }
          if (acts.includes(job)) continue;
        }
        try {
          // Bağlantı takılırsa sıra sonsuza dek beklemesin.
          const r = await Promise.race([
            farmAction(couple.id, uid, myName, partnerName, job),
            sleep(12000).then(() => 'Bağlantı yavaş, tekrar dene' as const),
          ]);
          if (typeof r === 'string') flash(r);
          else {
            const helped = job.a === 'water' && before.k === 'crop' && before.by !== uid;
            if (job.a === 'kiss') hearts(partnerTileRef.current);
            // Sipariş hazırlandı: defter kapanır, çift girişe gelir.
            if (
              job.a === 'deliver' &&
              ordBefore &&
              canGive(farmBefore, ordBefore) >= Object.values(orderLeft(ordBefore)).reduce((a, b) => a + b, 0)
            ) {
              flash(`${orderWho(ordBefore)} almaya geliyor`);
              setShowOrders(false);
            }
            // Elden teslim: çift teşekkür eder, ödül girişte belirir.
            if (job.a === 'handover' && r.gained && handBefore) {
              const slot = Math.max(
                0,
                packedBefore.findIndex((o) => o.id === handBefore.id),
              );
              setLeaving((l) => [...l, { id: handBefore.id, who: orderWho(handBefore), slot }]);
              const sp = visitSlot(slot);
              const fid = Date.now() + Math.random();
              setFloats((f) => [
                ...f,
                { id: fid, x: sp.x, y: sp.y - TW * 2.1, text: `+${handBefore.coins} altın · +${handBefore.xp} tecrübe` },
              ]);
              setTimeout(() => setFloats((f) => f.filter((q) => q.id !== fid)), 1600);
            }
            if (
              helped ||
              ('scene' in job && job.scene) ||
              job.a === 'harvestDay' ||
              job.a === 'handover' ||
              job.a === 'note' ||
              job.a === 'kiss'
            )
              together = true;
            else solo = true;
            if (r.gained && !['handover', 'collect', 'gather', 'harvest', 'pick', 'collectProd'].includes(job.a)) {
              const { x, y } = center(...rc(job.a === 'sell' ? PILE_TILE : job.i));
              const id = Date.now() + Math.random();
              setFloats((f) => [
                ...f,
                {
                  id,
                  x,
                  y: y - TW * 0.6,
                  text: job.a === 'sell' ? `+${r.gained} altın` : job.a === 'harvestDay' ? `${r.gained} ürün 🌾` : `+${r.gained}`,
                },
              ]);
              setTimeout(() => setFloats((f) => f.filter((q) => q.id !== id)), 1300);
            }
            if (job.a === 'plant') {
            }
            if (job.a === 'note') void 0; // Not Ağacı: bildirim yok, çiftlik açılınca kartta görünür
            if (job.a === 'water' && before.k === 'crop' && before.by !== uid) {
              // Bildirim döngü sonunda tek seferde gider (10 tarla → 10 bildirim olmasın)
            }
          }
        } catch {
          flash('Olmadı, tekrar dene');
        }
      }
      // İş bitti: tarlanın içinde dikilme, yanındaki yola çekil.
      const rest = restNear(farmOf(couple), myTileRef.current);
      if (partnerHereRef.current) publishLive(couple.id, uid, { tile: rest, tool: null, acts: [] });
      if (rest !== myTileRef.current) void walkTo(rest);
      if (together) logActivityCapped(couple.id, uid, 'farmTogether');
      else if (solo) logActivityCapped(couple.id, uid, 'farm');
      // Çiftlik işleri için bildirim gitmez; partner çiftliği açınca "sen yokken" kartında görür.
    } finally {
      // Ne olursa olsun sıra yeniden açılır; aksi hâlde sonraki hiçbir komut çalışmaz.
      current.current = null;
      busy.current = false;
    }
  }

  // Seviye atlandıysa kutlama açılır (çiftlik ilk yüklendiğinde değil; yalnız ekran açıkken artınca).
  const lvNow = couple ? levelOf(xpOf(farm)).level : null;
  useEffect(() => {
    if (lvNow == null) return;
    if (lvSeen.current != null && lvNow > lvSeen.current) {
      setLvCard({ level: lvNow, up: true });
      sfx('seviye');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    lvSeen.current = lvNow;
  }, [lvNow]);

  // Ziyaret için herkese açık kopya (yalnızca görünüm; altın, depo ve notlar yok).
  usePublishFarm(couple?.id, couple ? farm : null, [profile, partnerProfile]);

  // Kış Şenliği süsleri bir kez, kendiliğinden gelir: gerçek süs olarak evin çevresindeki boş çimenlere konur (taşınabilir).
  const kitAsked = useRef(false);
  const kitDue = !!couple && !!partnerId && !!user && festOn(Date.now()) && !(farm.fest?.id === FEST.id && farm.fest.kit);
  useEffect(() => {
    if (!kitDue || kitAsked.current) return;
    kitAsked.current = true;
    const id = setTimeout(() => work({ a: 'festKit', i: 0 }), 1500);
    return () => clearTimeout(id);
  }, [kitDue]); // eslint-disable-line react-hooks/exhaustive-deps

  // Partner eski sürümdeyse (22x22 araziye yazmaya devam ediyorsa) yaptıkları bu çiftliğe yansımaz: bir kez uyar.
  const staleWarned = useRef(false);
  useEffect(() => {
    if (staleWarned.current || !couple || !partnerId) return;
    const logOf = (f: unknown) => ((f as { log?: { by: string; at: number }[] } | undefined)?.log ?? []) as { by: string; at: number }[];
    const mine = logOf(couple.farm5);
    const old = logOf(couple.farm4).find((x) => x.by === partnerId);
    if (!mine.length || !old) return;
    const since = mine[mine.length - 1].at;
    if (old.at > since && Date.now() - old.at < 3 * 24 * 3600_000) {
      staleWarned.current = true;
      setSay(`${partnerName} eski sürümde oynuyor; yaptıkları buraya yansımaz. Uygulamayı kapatıp açmasını iste.`);
      setTimeout(() => setSay(''), 7000);
    }
  }, [couple, partnerId, partnerName]);

  if (!user || !couple || !partnerId) return null;

  const lv = levelOf(xpOf(farm));
  const season = seasonOf(now);
  // Günün saati (telefonun yerel saati): 07.00–17.30 gündüz, 17.30–19.30 ve 06.00–07.00 gün batımı/doğumu, kalanı gece.
  const phase = dayPhase(now);
  const ready = readyTiles(farm, now);
  // Atölyelerde bitmiş iş sayısı: Topla düğmesi bunları da sayar.
  const prodReady = (farm.prod ?? []).filter((j) => j.ready <= now && hasStation(farm, j.st ?? stationOf(j.recipe))).length;
  const hungryNow = farm.tiles.reduce(
    (a, x) => a + (x.k === 'building' ? x.res.filter((r) => needsFeed(r.id) && r.fed === null).length : 0),
    0,
  );
  const bigIds = bigReady(farm, now);
  const live = scene && scene.status === 'live' ? scene : null;
  // Hasat günü canlıyken ikisi tarlada yan yana; pazar canlıyken yığının başında.
  const sceneTile = live ? (live.kind === 'harvest' && bigIds.length ? bigIds[0] : PILE_TILE) : null;
  async function begin(kind: 'harvest' | 'market') {
    if (scene) return flash('Önce açık sahneyi bitirin.');
    try {
      // Çiftlik sahnelerinde soru yok: hasat ve pazar iş günüdür, sohbet sorusu hayal dünyalarında kalır.
      await startScene(couple!.id, uid, { world: 'farm', kind, place: 'Bizim Çiftlik', windowMin: 120, qkind: 'none' });
    } catch {
      flash('Sahne başlatılamadı');
    }
  }
  // Sahneye katılan kişi işi yapar: hasadı kaldırır ya da tezgâhı açıp satar.
  const doScene = async (sc: Scene) => {
    await (sc.kind === 'harvest'
      ? work({ a: 'harvestDay', i: bigIds[0] ?? PILE_TILE, scene: sc.id })
      : work({ a: 'sell', i: PILE_TILE, scene: sc.id }));
    // soru yoksa sahne işle biter; açık kalıp yenisini engellemesin
    if (!sc.question && couple) setTimeout(() => finishScene(couple.id, sc.id), 8000);
  };
  const thirsty = farm.tiles.filter((x) => x.k === 'crop' && x.by === partnerId && !x.watered && !cropReady(x, now)).length;
  const fields = farm.tiles.filter((x) => x.k === 'soil' || x.k === 'crop').length;
  // Tohum parmağın biraz üstünde gezer; hedef kare tohumun altındaki karedir (parmak tarlayı kapatmasın).
  // Sürüklenen şeyin resmi parmağın üstünde, tam hedef noktasına ortalı durur: resmin ortası neredeyse iş orada yapılır.
  const SEED_UP = 54;
  const seedWorld = (px: number, py: number) => {
    const c = cam.current;
    return { x: (px - rootOff.current.x - c.tx) / c.s, y: (py - SEED_UP - rootOff.current.y - c.ty) / c.s };
  };
  const seedTileAt = (px: number, py: number) => {
    const w = seedWorld(px, py);
    return tileAt(w.x, w.y);
  };
  // Aletler (orak, kova) geniş süpürür: hedef karenin yanı sıra, noktaya yakın komşu kareler de sayılır.
  // Böylece ekinlerin üstünden kabaca geçmek yeter; tek tek kare tutturmak gerekmez.
  const seedBrush = (px: number, py: number): number[] => {
    const w = seedWorld(px, py);
    const base = tileAt(w.x, w.y);
    if (base < 0) return [];
    const [r0, c0] = rc(base);
    const out = [base];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const r = r0 + dr;
        const cc = c0 + dc;
        if ((!dr && !dc) || r < 0 || cc < 0 || r >= N || cc >= N) continue;
        const ct = center(r, cc);
        if (Math.hypot(ct.x - w.x, (ct.y - w.y) * 2) <= TW * 0.66) out.push(r * N + cc);
      }
    return out;
  };
  // Sürüklenen şeyin konabileceği kare mi?
  // Aletin bir karede yapacağı iş (yoksa null).
  const toolAct = (tool: 'orak' | 'kova', i: number): Action | null => {
    const tl = farm.tiles[i];
    if (!tl) return null;
    if (tool === 'kova') return tl.k === 'crop' && tl.by !== uid && !tl.watered && !cropReady(tl, now) ? { a: 'water', i } : null;
    if (tl.k === 'crop') return cropReady(tl, now) ? { a: 'harvest', i } : null;
    if (tl.k === 'tree') return treeReady(tl, now) ? { a: 'pick', i } : null;
    if (tl.k === 'animal') return animalReady(tl, now) ? { a: 'collect', i } : null;
    if (tl.k === 'building') return tl.res.some((r) => residentReady(r, now)) ? { a: 'gather', i } : null;
    return null;
  };
  const dragFits = (it: DragItem, i: number) => {
    const tl = farm.tiles[i];
    if (!tl) return false;
    if (it.tool) return !!toolAct(it.tool, i);
    if (it.a.a === 'plant') return tl.k === 'soil';
    if (it.a.a === 'adopt') {
      const need = buildingFor(it.a.item);
      return tl.k === 'building' && tl.item === need && tl.res.length < BUILDINGS[need].cap;
    }
    return tl.k === 'grass';
  };
  // Tohum ve çit "boyanır": parmak üstünden geçtikçe konur. Diğerleri bırakınca bir kez konur.
  const dragPaints = (it: DragItem) => !!it.tool || it.a.a === 'plant' || (it.a.a === 'decor' && !!DECOR[it.a.item].wall);
  seedApi.current = {
    start: (it, px, py) => {
      rootRef.current?.measureInWindow((x: number, y: number) => (rootOff.current = { x, y }));
      seedDone.current = new Set();
      seedCoins.current = farm.coins;
      seedFarm.current = farm;
      seedIt.current = it;
      seedLast.current = { x: px, y: py, hit: -1 };
      seedXY.setValue({ x: px - rootOff.current.x, y: py - rootOff.current.y });
      Haptics.selectionAsync().catch(() => {});
      // Alet, balonu açan kareden başlar: dokunulan ekin hemen toplanır/sulanır, sonra parmak nereye giderse.
      let n0 = 0;
      if (it.tool && pop && dragFits(it, pop.i)) {
        seedDone.current.add(pop.i);
        doQuickRef.current(toolAct(it.tool, pop.i)!);
        n0 = 1;
      }
      paintJobs.current = [];
      paintRef.current?.reset();
      setSeed({ it, hit: -1, n: n0 });
      // Sayaç etiketi bu çizimden sonra oluşur.
      setTimeout(() => countRef.current?.set(n0), 0);
    },
    move: (px, py) => {
      const it = seedIt.current;
      if (!it) return;
      seedXY.setValue({ x: px - rootOff.current.x, y: py - rootOff.current.y });
      const i = seedTileAt(px, py);
      const moved = i !== seedLast.current.hit;
      seedLast.current = { x: px, y: py, hit: i };
      let painted = false;
      if (dragPaints(it)) {
        for (const j of it.tool ? seedBrush(px, py) : [i]) {
          if (j < 0 || seedDone.current.has(j) || !dragFits(it, j)) continue;
          if (seedCoins.current < it.cost) {
            if (!seedDone.current.has(-1)) flash('Altın yetmiyor');
            seedDone.current.add(-1);
            break;
          }
          seedDone.current.add(j);
          seedCoins.current -= it.cost;
          // Kare hemen "yapıldı" iziyle işaretlenir; asıl iş birikir ve kısa aralıklarla topluca işlenir.
          paintJobs.current.push(it.tool ? toolAct(it.tool, j)! : ({ ...it.a, i: j } as Action));
          paintRef.current?.add(j);
          painted = true;
        }
        if (painted) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          countRef.current?.set([...seedDone.current].filter((k) => k >= 0).length);
          if (!paintTimer.current) paintTimer.current = setTimeout(() => paintCommitRef.current(), 240);
        }
      }
      // Hedef karenin vurgusu yalnızca küçük katmanda çizilir; çiftliğin tamamı yeniden çizilmez.
      if (moved) paintRef.current?.hit(i >= 0 && !seedDone.current.has(i) && dragFits(it, i) ? i : null);
    },
    end: () => {
      const it = seedIt.current;
      seedIt.current = null;
      paintCommitRef.current();
      paintRef.current?.reset();
      let done = [...seedDone.current].some((i) => i >= 0);
      setSeed(null);
      if (quickPaint.current) {
        // Hızlı ekim: seçim açık kalır; ekilenler ve harcanan altın çubukta birikir.
        quickPaint.current = false;
        const n = [...seedDone.current].filter((i) => i >= 0).length;
        if (n && it) setQuickTotal((t) => ({ n: t.n + n, spent: t.spent + n * it.cost }));
        return;
      }
      if (it && !dragPaints(it)) {
        const i = seedTileAt(seedLast.current.x, seedLast.current.y);
        if (i >= 0 && dragFits(it, i)) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          work({ ...it.a, i } as Action);
          done = true;
        } else if (i >= 0) {
          flash(it.a.a === 'adopt' ? 'Hayvanı boş yeri olan binasına bırak' : 'Boş bir çimene bırak');
        }
      }
      if (done) {
        setSel(null);
        setShowShop(false);
        setPlantAll(false);
        setPop(null);
      }
    },
  };
  // Hızlı ekim yalnız çiftlik boştayken açıktır: dükkân, defter, düzenleme ya da başka bir seçim açılınca kapanır.
  const qpOn = !!qp && !showShop && !showOrders && !showLog && !editMode && !scene && (!!qp.crop || sel === null);
  quickRef2.current = qpOn ? (qp?.crop ?? null) : null;
  if (!qp) qpClosing.current = false;
  else if (!qpOn && !qpClosing.current) {
    qpClosing.current = true;
    setTimeout(() => closeQuickRef.current(), 0);
  }
  // Hızlı ekim biterken özet: kaç ürün ekildi, kaç altın harcandı.
  closeQuickRef.current = () => {
    if (quickTotal.n > 0) flash(`${quickTotal.n} ürün ekildi · ${quickTotal.spent.toLocaleString('tr-TR')} altın harcandı`);
    if (qp) setQp(null);
    if (quickTotal.n) setQuickTotal({ n: 0, spent: 0 });
  };
  // Atölye seçiliyse pencere açılmaz: ürünler makinenin çevresinde, çiftliğin içinde açılır (StationPop).
  const selTile = sel !== null ? farm.tiles[sel] : undefined;
  // Düzenleme modunda atölyeye dokununca üretim ekranı değil düzenleme paneli açılır.
  const stSel =
    sel !== null && !editMode && !scene && !showLog && !showOrders && !showShop && selTile?.k === 'decor' && !!DECOR[selTile.item].station;
  const panelOn = !!(scene || (sel !== null && !stSel) || showLog || showOrders) && !showShop;
  // Boş çimen ve patika küçük, bağlamsal bir seçimdir: pencere açılmaz, altta ince bir panelle kalır (çiftlik görünür).
  const lightSel = !scene && !showLog && !showOrders && (selTile?.k === 'grass' || selTile?.k === 'path');
  const panelMid = panelOn && !lightSel;
  const closePanels = () => {
    setSel(null);
    setShowLog(false);
    setShowOrders(false);
    setShowShop(false);
    setPlantAll(false);
  };
  // Balonun karesi değiştiyse (ekildi, toplandı, kaldırıldı) balon kapanır; sürükleme sırasında dokunulmaz.
  const popTile = pop ? farm.tiles[pop.i] : undefined;
  const popOk =
    !pop ||
    (pop.kind === 'seed'
      ? popTile?.k === 'soil'
      : popTile?.k === 'crop' && (pop.kind === 'orak' ? cropReady(popTile, now) : pop.kind === 'kova' ? !popTile.watered : true));
  // (Kanca kullanılmaz: bu satırlar erken dönüşten sonra gelir.) Eskimiş balon çizilmez; bir sonraki dokunuşta temizlenir.
  const popNow = pop && (popOk || seed) ? pop : null;
  const seedHit = seed ? seed.hit : -1;
  const seedTarget = seed && seedHit >= 0 && dragFits(seed.it, seedHit) ? seedHit : null;
  // Kaldırılan eşya yerinde görünmez; parmağın altında yarı saydam kopyası gezer
  const liftSrc = lift ? farm.tiles[lift.from] : undefined;
  const liftFixed = liftSrc?.k === 'fixed' ? liftSrc.item : null; // depo ya da ev: dört karesi birden kalkar
  const farmView = lift
    ? {
        ...farm,
        tiles: farm.tiles.map((t, j) =>
          j === lift.from || (liftFixed && t.k === 'fixed' && t.item === liftFixed) ? ({ k: 'grass' } as Tile) : t,
        ),
        ...(lift.from === GIFT_TILE ? { giftSpot: -1 } : {}),
      }
    : farm;
  // 5 saniyede bir yenilenir (büyüme aşamaları için yeterli); kaydırma ve sürüklemede yeniden hesaplanmaz.
  FEST_LIVE = festOn(now);
  LOOK = seasonLook(now);
  LIVE_ANIM = FEST_LIVE ? ANIM_FEST : ANIM;
  const sprTick = Math.floor(now / 5000);
  if (!sprCache.current || sprCache.current.f !== farmView || sprCache.current.tick !== sprTick)
    sprCache.current = { f: farmView, tick: sprTick, list: [...SCENERY, ...sprites(farmView, now)].sort((a, b) => a.z - b.z) };
  const sprs = sprCache.current.list;
  // Duman ve su yalnız sahip olunan birkaç nesnede döner; liste, çiftlik değişmedikçe aynı kalır.
  // (Buradan önce erken dönüş olduğu için kanca kullanılmaz; Ambient içeriği aynıysa yeniden çizilmez.)
  const ambientSprs = sprs.filter((sp) => sp.art === 'house' || sp.busy || sp.art === 'fountain');
  startWind();
  objectAtRef.current = (wx, wy) => {
    let best = -1;
    let bz = -1;
    for (const sp of sprs) {
      const m = /^s(\d+)$/.exec(sp.key);
      if (!m) continue;
      const i = Number(m[1]);
      if (sp.wall) continue; // çit/duvar kendi karesinden seçilir
      const k = farm.tiles[i]?.k;
      const tl = farm.tiles[i];
      const barn = tl?.k === 'fixed';
      if (k !== 'tree' && k !== 'building' && k !== 'decor' && k !== 'animal' && k !== 'wild' && !barn && i !== GIFT_TILE) continue;
      const a = ART[sp.art];
      if (!a) continue;
      const h = sp.w * a.h;
      if (wx >= sp.x - sp.w / 2 && wx <= sp.x + sp.w / 2 && wy >= sp.y - h && wy <= sp.y && sp.z > bz) {
        best = i;
        bz = sp.z;
      }
    }
    return best;
  };
  let ghost: Spr[] = [];
  let liftTarget: number | null = null;
  if (lift) {
    const one = { ...farm, tiles: farm.tiles.map((t, j) => (j === lift.from ? t : ({ k: 'grass' } as Tile))) };
    const o = center(...rc(lift.from));
    // Yalnızca kaldırılan eşyanın (ve binaysa içindekilerin) kopyası; sabit tezgâh gibi başka çizimler karışmasın.
    ghost = sprites(one, now)
      .filter((sp) => sp.key === `s${lift.from}` || sp.key.startsWith(`s${lift.from}r`))
      .map((sp) => ({ ...sp, x: sp.x + lift.wx - o.x, y: sp.y + lift.wy - o.y - TH * 0.6, z: 9000, o: 0.8 }));
    const target = tileAt(lift.wx, lift.wy);
    liftTarget = target >= 0 ? target : null; // parmak arazinin dışındaysa hedef yok
  }
  // Göstergeler (bkz. Ind): hazır ürün, süren üretim, susuz ekin. Boşta duran binanın üstünde hiçbir şey durmaz;
  // malzeme eksiği, aç hayvan gibi ayrıntılar yalnızca bina seçilince penceresinde görünür.
  type Bdg = {
    key: string;
    i: number;
    x: number;
    y: number;
    z: number;
    kind: IndKind;
    art: string;
    n?: number;
    v?: number;
    time?: string;
    tiles?: number[]; // tarla: hazır ekinlerin kareleri
    group?: Bdg[]; // üst üste gelmesin diye bu göstergeyle birleştirilenler
  };
  const badges: Bdg[] = [];
  // Üretim bitti sesi: hazır iş sayısı arttıysa (çiftlik açıkken bir üretim tamamlandı) kısa bir zil.
  {
    const doneN = (farm.prod ?? []).filter((j) => j.ready <= now).length;
    if (doneSeen.current >= 0 && doneN > doneSeen.current) setTimeout(() => sfx('hazir'), 0);
    doneSeen.current = doneN;
  }
  const lod: 0 | 1 | 2 = zoom < 0.85 ? 0 : zoom > 1.5 ? 2 : 1;
  // Ekranda sabit boy. Alt sınır yok: yakınlaştırınca gösterge dünyayla birlikte büyütülmez (büyütülen yazı bulanır);
  // her zaman kendi çözünürlüğünde çizilir.
  const indK = s ? Math.min(2.4, 1 / s) : 1;
  startGlow();
  {
    const [ar, ac] = rc(BARN_TILE);
    const a = center(ar, ac);
    depotAt.current = { x: a.x, y: a.y - TW * 0.9 };
  }
  const prodBadge = (key: string, i: number, x: number, y: number, z: number, jobs: ProdJob[]) => {
    const done = jobs.filter((j) => j.ready <= now);
    if (done.length)
      return badges.push({ key, i, x, y, z, kind: 'ready', art: done[0].recipe, n: done.reduce((q, j) => q + (j.n ?? 1), 0) });
    const run = jobs.slice().sort((p, q) => p.ready - q.ready)[0];
    if (!run) return;
    const total = Math.max(1, run.ready - run.at);
    badges.push({ key, i, x, y, z, kind: 'prog', art: run.recipe, v: 1 - (run.ready - now) / total, time: timeLeft(run.ready - now) });
  };
  {
    // Ev (eski kayıtlardan kalan mutfak işleri)
    const [hr, hc] = rc(HOUSE_TILE);
    const h = center(hr, hc);
    const hb = center(hr - 1, hc - 1);
    prodBadge('mutfak', hr * N + hc, (h.x + hb.x) / 2, h.y - TW * 1.2, zOf(hr, hc) + 420, stationJobs(farm, 'mutfak'));
    // Sepet tezgâhı: yalnız açılmayı bekleyen sepet varsa.
    const [gr, gc] = rc(GIFT_TILE);
    const gp = center(gr, gc);
    if ((farm.gifts ?? []).some((x) => x.from !== uid))
      badges.push({
        key: 'sepetb',
        i: GIFT_TILE,
        x: gp.x,
        y: gp.y - TW * 0.7,
        z: zOf(gr, gc) + 420,
        kind: 'ready',
        art: ART.sepet ? 'sepet' : 'coin',
      });
  }
  // Hazırlanmış siparişlerin çiftleri girişte bekler. Bu oturumda yeni hazırlananlar yoldan yürüyerek gelir;
  // çiftlik açıldığında zaten hazır olanlar yerlerinde durur.
  const packed = farm.orders.filter((o) => o.packed && !leaving.some((l) => l.id === o.id)).slice(0, 3);
  if (!seenPacked.current) seenPacked.current = new Set(packed.map((o) => o.id));
  const walkIns = new Set(packed.filter((o) => !seenPacked.current!.has(o.id)).map((o) => o.id));
  visitTapRef.current = (wx, wy) => {
    const k = packed.findIndex((_, n) => visitHit(n, wx, wy));
    if (k < 0) return false;
    work({ a: 'handover', i: VISIT_TILE, order: packed[k].id });
    return true;
  };
  {
    // Posta kutusu: verilebilecek sipariş varsa.
    // Zarf + bekleyen sipariş sayısı; içlerinden verilebilecek olan varsa yeşil onay da görünür.
    const open = farm.orders.filter((o) => o.openAt <= now);
    const giv = open.filter((o) => canGive(farm, o) > 0).length;
    if (open.length)
      badges.push({
        key: 'siparis',
        i: -1,
        x: MAIL.x,
        y: MAIL.y - TW * 1.15,
        z: MAIL.z + 400,
        kind: 'mail',
        art: 'posta',
        n: open.length,
        v: giv ? 1 : 0,
      });
  }
  // Hasat: bitişik tarlaların oluşturduğu her tarla için tek gösterge (hazır ürün sayısıyla).
  {
    const seen = new Set<number>();
    const isField = (k: number) => farm.tiles[k].k === 'soil' || farm.tiles[k].k === 'crop';
    farm.tiles.forEach((tl0, i0) => {
      if (seen.has(i0) || !isField(i0)) return;
      const ready: number[] = [];
      const stack = [i0];
      seen.add(i0);
      while (stack.length) {
        const k = stack.pop() as number;
        const tk = farm.tiles[k];
        if (tk.k === 'crop' && cropReady(tk, now)) ready.push(k);
        const [r, c] = rc(k);
        for (const [dr, dc] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
          const j = rr * N + cc;
          if (!seen.has(j) && isField(j)) {
            seen.add(j);
            stack.push(j);
          }
        }
      }
      if (!ready.length) return;
      const pts = ready.map((k) => center(...rc(k)));
      const mx = pts.reduce((a, q) => a + q.x, 0) / pts.length;
      const my = pts.reduce((a, q) => a + q.y, 0) / pts.length;
      let best = 0;
      pts.forEach((q, k) => {
        if (Math.hypot(q.x - mx, q.y - my) < Math.hypot(pts[best].x - mx, pts[best].y - my)) best = k;
      });
      const at = ready[best];
      const [r, c] = rc(at);
      const tk = farm.tiles[at];
      badges.push({
        key: `h${at}`,
        i: at,
        x: pts[best].x,
        y: pts[best].y - TW * 0.5,
        z: zOf(r, c) + 409,
        kind: 'ready',
        art: tk.k === 'crop' ? tk.crop : 'coin',
        n: ready.length,
        tiles: ready,
      });
    });
  }
  farm.tiles.forEach((tl, i) => {
    const [r, c] = rc(i);
    const { x, y } = center(r, c);
    const z = zOf(r, c) + 409;
    // Susuz ürün çoksa tek tek damla yerine alttaki "Sula" düğmesi kullanılır; göstergeler tarlayı kapatmasın.
    if (tl.k === 'crop' && !cropReady(tl, now) && tl.by !== uid && !tl.watered && thirsty <= 3 && lod > 0)
      badges.push({ key: `b${i}`, i, x, y: y - TW * 0.45, z, kind: 'water', art: 'can' });
    if (tl.k === 'animal' && animalReady(tl, now))
      badges.push({ key: `b${i}`, i, x, y: y - TW * 0.7, z, kind: 'ready', art: PRODUCTS[ANIMALS[tl.item].products[0]].art });
    if (tl.k === 'tree' && treeReady(tl, now)) badges.push({ key: `b${i}`, i, x, y: y - TW * 1.0, z, kind: 'ready', art: tl.item });
    if (tl.k === 'decor' && DECOR[tl.item].station) prodBadge(`b${i}`, i, x, y - TW * 1.05, z, stationJobs(farm, tl.item as Station));
    if (tl.k === 'building') {
      const ready = tl.res.filter((q) => residentReady(q, now));
      // Aç hayvan: barınağın üstünde küçük yem simgesi (hazır ürün varsa onun yanında durur).
      const hungry = tl.res.filter((q) => needsFeed(q.id) && q.fed === null).length;
      if (hungry && lod > 0)
        badges.push({
          key: `f${i}`,
          i,
          x: x + (ready.length ? 20 * indK : 0),
          y: y - TW * 0.95,
          z,
          kind: 'feed',
          art: 'bugday',
          n: hungry,
        });
      if (ready.length)
        badges.push({
          key: `b${i}`,
          i,
          x,
          y: y - TW * 0.95,
          z,
          kind: 'ready',
          art: PRODUCTS[ANIMALS[ready[0].id].products[0]].art,
          n: ready.length,
        });
    }
  });
  // Üst üste binmesin: ekranda birbirine değecek kadar yakın "hazır" göstergeleri tek göstergede toplanır (adetleri birleşir,
  // dokununca hepsi toplanır); kalanlar yana doğru hafifçe açılır.
  {
    const near = 30 * indK;
    const ready = badges.filter((b) => b.kind === 'ready' && b.key !== 'siparis' && b.key !== 'sepetb');
    const gone = new Set<Bdg>();
    for (let a = 0; a < ready.length; a++) {
      if (gone.has(ready[a])) continue;
      for (let b = a + 1; b < ready.length; b++) {
        if (gone.has(ready[b])) continue;
        if (Math.hypot(ready[b].x - ready[a].x, ready[b].y - ready[a].y) >= near) continue;
        (ready[a].group ??= []).push(ready[b]);
        ready[a].n = (ready[a].n ?? 1) + (ready[b].n ?? 1);
        gone.add(ready[b]);
      }
    }
    for (let k = badges.length - 1; k >= 0; k--) if (gone.has(badges[k])) badges.splice(k, 1);
    const all = badges.filter((b) => b.kind !== 'water').sort((a, b) => a.y - b.y || a.x - b.x);
    const gap = (lod === 0 ? 16 : 40) * indK;
    for (let pass = 0; pass < 3; pass++)
      for (let a = 0; a < all.length; a++)
        for (let b = a + 1; b < all.length; b++) {
          const dx = all[b].x - all[a].x;
          const dy = all[b].y - all[a].y;
          if (Math.abs(dy) > 22 * indK || Math.abs(dx) >= gap) continue;
          const push = (gap - Math.abs(dx)) / 2 + 0.5;
          const dir = dx >= 0 ? 1 : -1;
          all[a].x -= dir * push;
          all[b].x += dir * push;
        }
  }
  // Karenin tek ve belli bir işi varsa onu döndür: sula, topla, meyve topla; büyük ürün hazırsa hasat gününü başlat.
  const quickFor = (i: number): (() => void) | null => {
    const tl = farm.tiles[i];
    if (!tl) return null;
    // Tarla ve ekin: yanında balon açılır (tohumlar, orak, kova ya da büyüme bilgisi). Alet tarlaların üstünde gezdirilir.
    const open = (kind: 'seed' | 'orak' | 'kova' | 'info') => () =>
      setTimeout(() => setPop((old) => (old && old.i === i && old.kind === kind ? null : { i, kind })), 0);
    if (tl.k === 'soil')
      return scene
        ? null
        : () =>
            setTimeout(() => {
              setPop(null);
              setSel(null);
              setQp((q) => q ?? { crop: null });
            }, 0);
    if (tl.k === 'crop') {
      if (scene) return null;
      return open(cropReady(tl, now) ? 'orak' : tl.by !== uid && !tl.watered ? 'kova' : 'info');
    }
    if (tl.k === 'animal' && animalReady(tl, now)) return () => work({ a: 'collect', i });
    if (tl.k === 'tree' && treeReady(tl, now)) return () => work({ a: 'pick', i });
    // Binalar (kümes, ağıl, kovan): dokununca içindeki hayvanlar görünür; yemleme ve toplama oradan yapılır.
    return null;
  };
  liftableRef.current = (i) => {
    const tl = farm.tiles[i];
    // Tarla (boş ya da ekili) ve depo da basılı tutup sürüklenerek taşınır.
    return (
      !!tl &&
      (i === GIFT_TILE ||
        tl.k === 'tree' ||
        tl.k === 'building' ||
        tl.k === 'decor' ||
        tl.k === 'animal' ||
        tl.k === 'soil' ||
        tl.k === 'crop' ||
        tl.k === 'path' ||
        tl.k === 'fixed')
    );
  };
  liftDropRef.current = (from, to) => {
    if (to < 0 || to === from) return;
    if (farm.tiles[to]?.k !== 'grass') {
      flash('Boş bir çimene bırak');
      return;
    }
    setSel(null);
    const src = farm.tiles[from];
    work(
      src?.k === 'fixed'
        ? { a: 'moveBarn', i: to, ...(src.item === 'house' ? { what: 'house' as const } : {}) }
        : { a: 'move', i: to, from },
    );
  };
  placeRef.current = (i: number) => {
    const pl = placingRef.current;
    if (!pl) return;
    if (pl.a === 'move' && farm.tiles[i]?.k !== 'grass' && i !== pl.from) {
      flash('Boş bir çimene dokun'); // taşıma sürsün, yanlış dokunuş iptal etmesin
      return;
    }
    if (pl.a === 'pave') {
      // Patika kare kare döşenir; mod üstteki etikete basılana kadar açık kalır.
      if (farm.tiles[i]?.k !== 'grass') flash('Patika boş çimene döşenir');
      else work({ a: 'pave', i });
      return;
    }
    if (pl.a === 'decor' && DECOR[pl.item].wall) {
      // Çit ve duvar art arda dizilir; mod üstteki etikete basılana kadar açık kalır.
      if (farm.tiles[i]?.k !== 'grass') flash('Boş bir çimene dokun');
      else work({ ...pl, i });
      return;
    }
    if (pl.a === 'unbox') {
      // Depodaki aynı türden parçalar art arda konur; o türden kalmayınca mod kapanır.
      if (farm.tiles[i]?.k !== 'grass') flash('Boş bir çimene dokun');
      else {
        work({ ...pl, i });
        if ((farm.box ?? []).filter((e) => boxKey(e.t) === pl.g).length <= 1) setPlacing(null);
      }
      return;
    }
    if (pl.a === 'unstore' && DECOR[pl.key].wall) {
      // Depodaki çitler art arda dizilir; depoda kalmayınca mod kapanır.
      if (farm.tiles[i]?.k !== 'grass') flash('Boş bir çimene dokun');
      else {
        work({ ...pl, i });
        if ((farm.kept?.[pl.key] ?? 0) <= 1) setPlacing(null);
      }
      return;
    }
    if (pl.a === 'plant') {
      // Ekim art arda sürer: tohum seçili kalır, her dokunuş bir tarlaya eker. Şerit kapanınca ya da başka şey seçilince biter.
      const tl = farm.tiles[i];
      if (tl?.k !== 'soil') flash(tl?.k === 'crop' ? 'Bu tarla dolu' : 'Parlayan boş tarlalara dokun');
      else if (farm.coins < CROPS[pl.crop].cost) flash('Yeterli altının yok');
      else work({ ...pl, i } as Action);
      return;
    }
    work({ ...pl, i } as Action);
    setPlacing(null);
  };
  quickRef.current = (wx, wy) => {
    // Önce göstergeler: karenin üstünde durdukları için aksi hâlde arkadaki kare seçilirdi. Dokunma alanı ekranda ~40 px.
    const hit = badges.find((b) => Math.abs(b.x - wx) < 22 * indK && wy < b.y + 8 * indK && wy > b.y - 30 * indK);
    // Göstergenin işi: hazırsa toplar (atölye, barınak, tarla, ağaç, hayvan); üretim sürüyorsa binayı açar.
    const runBadge = (b: Bdg): boolean => {
      const tile = farm.tiles[b.i];
      const st = b.key === 'mutfak' ? 'mutfak' : tile?.k === 'decor' && DECOR[tile.item].station ? (tile.item as Station) : null;
      if (st) {
        if (b.kind === 'ready') work({ a: 'collectProd', i: b.i, at: st });
        else setTimeout(() => setSel(b.i), 0);
        return true;
      }
      if (b.key === 'sepetb') {
        setTimeout(() => setSel(GIFT_TILE), 0);
        return true;
      }
      if (b.tiles) {
        // Tarla: hazır ekinler toplanır; büyük ürün hasat gününe kalır (ona dokununca orağı açılır).
        const small = b.tiles.filter((k) => {
          const x = farm.tiles[k];
          return x.k === 'crop' && !CROPS[x.crop].big;
        });
        if (small.length) small.forEach((k) => work({ a: 'harvest', i: k }));
        else quickFor(b.i)?.();
        return true;
      }
      if (tile?.k === 'building') {
        work({ a: 'gather', i: b.i });
        return true;
      }
      const q = quickFor(b.i);
      if (!q) return false;
      q();
      return true;
    };
    if (hit && hit.key !== 'siparis') {
      const done = [hit, ...(hit.group ?? [])].map(runBadge);
      if (done.some(Boolean)) return true;
    }
    const obj = objectAtRef.current(wx, wy);
    const i = hit ? hit.i : obj >= 0 ? obj : tileAt(wx, wy);
    if (i < 0) return false;
    if (i === GIFT_TILE) {
      // Çağıran yer true dönünce seçimi temizler; seçim ondan sonra yapılır (aksi hâlde tezgâh hiç açılmazdı).
      setTimeout(() => setSel(GIFT_TILE), 0);
      return true;
    }
    const q = quickFor(i);
    if (!q) return false;
    q();
    return true;
  };
  sceneTileRef.current = sceneTile;
  // Aynı karedeyken (ve sahnelerde) üst üste binmesinler: karenin iki ucuna açılıp yan yana dururlar.
  const together = sceneTile !== null || myTile === partnerTile;
  // Canlı dünya: ekranda görünen hayvanlar hareket eder, görünmeyenler durur (pil ve akıcılık).
  const camNow = cam.current;
  const inView = (wx: number, wy: number) => {
    const sx = wx * camNow.s + camNow.tx;
    const sy = wy * camNow.s + camNow.ty;
    const m = TW * 1.5 * camNow.s;
    return !stSel && sx > -m && sx < box.w + m && sy > -m && sy < box.h + m;
  };
  const life = lifeOf(farmView);
  const dogWalk = life.walk;
  dogFx.named = !!farm.dog;
  const bees = life.hives.flatMap((h) => {
    const p = center(...rc(h.i));
    return Array.from({ length: Math.min(6, h.n * 2) }, (_, k) => ({
      key: `${h.key}b${k}`,
      hive: { x: p.x + ((k % 3) - 1) * TW * 0.22, y: p.y - TH * 0.9 },
      spots: h.spots,
    }));
  });
  // Karakter bir binanın, atölyenin ya da ağacın karesinde iş yaptıysa onun ÜSTÜNDE değil, önündeki boş karede durur.
  const footTile = (i: number) => {
    const tall = (j: number) => {
      const t = farm.tiles[j];
      return !!t && (t.k === 'building' || t.k === 'fixed' || t.k === 'tree' || t.k === 'wild' || (t.k === 'decor' && !DECOR[t.item].wall));
    };
    if (i < 0 || !tall(i)) return i;
    const [r, c] = rc(i);
    const open = (rr: number, cc: number) =>
      rr >= 0 && cc >= 0 && rr < N && cc < N && !tall(rr * N + cc) && farm.tiles[rr * N + cc]?.k !== 'locked';
    // önce öndeki kareler (ekranda aşağıda), sonra yanlar, en son arka
    for (const [dr, dc] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 0],
      [0, 2],
      [0, -1],
      [-1, 0],
    ])
      if (open(r + dr, c + dc)) return (r + dr) * N + c + dc;
    return i;
  };
  const myFoot = footTile(sceneTile ?? myTile);
  const pFoot = footTile(sceneTile ?? partnerTile);
  const meAt = stand(myFoot, together ? -1.75 : -1);
  const pAt = stand(pFoot, together ? 1.75 : 1);
  // Yürüyüş yolu: bina, atölye, ağaç ve kayaların içinden değil çevresinden geçer. Çit üstünden atlanır (tarlalar çitle
  // çevrili olabilir). Yol bulunamazsa ya da çok uzunsa eskisi gibi düz yürür.
  const routeOf = (from: number, to: number, side: number) => {
    if (from < 0 || to < 0 || from === to) return undefined;
    const walk = new Set<number>();
    farm.tiles.forEach((t, j) => {
      const ok = t.k === 'grass' || t.k === 'path' || t.k === 'soil' || t.k === 'crop' || t.k === 'animal';
      if (ok || (t.k === 'decor' && !!DECOR[t.item].wall)) walk.add(j);
    });
    walk.add(from);
    walk.add(to);
    // iki kare arası düz çizgi engelsiz mi (çizgi boyunca sık örnekleme)
    const clear = (a: number, b: number) => {
      const [ar, ac] = rc(a);
      const [br, bc] = rc(b);
      const n = Math.max(Math.abs(br - ar), Math.abs(bc - ac)) * 3;
      for (let k = 1; k < n; k++) {
        const j = Math.round(ar + ((br - ar) * k) / n) * N + Math.round(ac + ((bc - ac) * k) / n);
        if (!walk.has(j)) return false;
      }
      return true;
    };
    if (clear(from, to)) return undefined; // önü açık: eskisi gibi dümdüz
    const path = dogPath(walk, from, to);
    if (path.length < 2 || path.length > 80) return undefined;
    // yolu sadeleştir: görülebilen en uzak kareye doğrudan git (basamak basamak değil, doğal bir dolanma)
    const pts: { x: number; y: number; z: number }[] = [];
    let at = from;
    let k = 0;
    while (k < path.length - 1 && pts.length < 12) {
      let far = k;
      for (let m = path.length - 1; m > k; m--) {
        if (clear(at, path[m])) {
          far = m;
          break;
        }
      }
      if (far === path.length - 1) break;
      at = path[far];
      pts.push(stand(at, side));
      k = far + 1;
    }
    return pts.length ? pts : undefined;
  };
  // (Bu noktada kanca kullanılamaz: yukarıda erken dönüş var. Önceki kareler baştaki routeRef'te tutulur.)
  const rt = routeRef.current;
  if (rt.my !== myFoot) {
    rt.myVia = rt.my < 0 ? undefined : routeOf(rt.my, myFoot, together ? -1.75 : -1);
    rt.my = myFoot;
  }
  if (rt.p !== pFoot) {
    rt.pVia = rt.p < 0 ? undefined : routeOf(rt.p, pFoot, together ? 1.75 : 1);
    rt.p = pFoot;
  }
  const myVia = rt.myVia;
  const pVia = rt.pVia;
  // Öpücük balonu: ikiniz ayrı yerlerdeyken aranızda çıkar. Dokunan, partnerin yanındaki boş kareye yürür ve öper.
  const [mr, mc] = rc(myTile);
  const [qr, qc] = rc(partnerTile);
  const apart = sceneTile === null && !placing && Math.abs(mr - qr) + Math.abs(mc - qc) >= 2;
  const kissAtPos = apart ? { x: (meAt.x + pAt.x) / 2, y: (meAt.y + pAt.y) / 2 - TW * 0.9 } : null;
  kissRef.current = (wx, wy) => {
    if (!kissAtPos || Math.hypot(wx - kissAtPos.x, wy - kissAtPos.y) > 24) return false;
    const walkable = (j: number) => j >= 0 && j < N * N && (farm.tiles[j]?.k === 'path' || farm.tiles[j]?.k === 'grass');
    const near = [qc > 0 ? partnerTile - 1 : -1, qc < N - 1 ? partnerTile + 1 : -1, partnerTile - N, partnerTile + N]
      .filter(walkable)
      .sort((a, b) => {
        const d = (j: number) => Math.abs(rc(j)[0] - mr) + Math.abs(rc(j)[1] - mc);
        return d(a) - d(b);
      });
    setSel(null);
    void work({ a: 'kiss', i: near[0] ?? partnerTile });
    return true;
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const pill = {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  } as const;

  return (
    <View
      ref={rootRef}
      style={{ flex: 1, backgroundColor: SKY }}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {/* Çiftliğin üstü koyu orman: saat ve pil beyaz yazıyla okunur. Ekrandan çıkınca uygulamanın kendi ayarı geri gelir. */}
      <StatusBar style="light" />
      <TourOnce id="farm" when={lv.level <= 5} />
      {/* Ekran zemini: üstte gök, altta uzak çayır; manzara resmi bunların üstünde dünyayla birlikte ölçeklenir */}
      <Svg style={{ position: 'absolute', left: 0, top: 0 }} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <LinearGradient id="skyfar" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={SKY} />
            <Stop offset="0.45" stopColor={SKY} />
            <Stop offset="0.55" stopColor={FAR} />
            <Stop offset="1" stopColor={FAR} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill="url(#skyfar)" />
      </Svg>
      {box.w > 0 && (
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: WW,
            height: WH,
            transformOrigin: 'left top',
            transform: [{ translateX: camAnim.tx }, { translateY: camAnim.ty }, { scale: camAnim.s }],
          }}
        >
          <Image
            source={(LOOK && SEASON_BG[LOOK]) || ART.manzara.src}
            style={{ position: 'absolute', left: BG.x, top: BG.y, width: BG.w, height: BG.h }}
          />
          {/* Mevsim örtüsü kaldırıldı: kışın manzaranın üstüne binen beyaz örtü renkleri solduruyordu. */}
          <Ground f={farmView} sel={lift ? liftTarget : seed ? seedTarget : sel} grid={editMode || !!placing || !!lift} />
          <FieldFrame f={farmView} />
          {editMode && !!multi?.length && <PickHint tiles={multi} />}
          {(placing?.a === 'plant' || (qpOn && !!qp?.crop) || (seed && seed.it.a.a === 'plant')) && <SoilHint f={farmView} />}
          {sprs.map((sp) => {
            if (sp.art === 'degirmen' && !sp.wall) return <Mill key={sp.key} s={sp} active={inView(sp.x, sp.y)} />;
            if (!sp.live) return <SpriteImg key={sp.key} s={sp} />;
            const on = inView(sp.x, sp.y);
            const first = sp.key.endsWith('r0');
            const hen = sp.art === 'tavuk' && !!sp.live.door && first;
            const cow = sp.art === 'inek';
            // Yalak avlunun sağ ön köşesinde durur; inekler ara sıra başına gelip su içer.
            const firstCow =
              cow && !sprs.some((q) => q.art === 'inek' && q.live && q.key.split('r')[0] === sp.key.split('r')[0] && q.key < sp.key);
            const trough = cow ? { x: sp.live.x1 + sp.w * 0.34, y: sp.live.y1 + sp.w * 0.04 } : null;
            const tw = sp.w * 0.62;
            return (
              <Fragment key={sp.key}>
                {trough && firstCow && (
                  <Image
                    source={LIVE_ANIM.yalak.f.idle}
                    style={{
                      position: 'absolute',
                      left: trough.x - tw / 2,
                      top: trough.y - tw * LIVE_ANIM.yalak.h,
                      width: tw,
                      height: tw * LIVE_ANIM.yalak.h,
                      zIndex: Math.floor(sp.z),
                    }}
                  />
                )}
                <Critter
                  art={sp.art}
                  w={sp.w}
                  home={{ x: sp.x, y: sp.y }}
                  box={sp.live}
                  z0={sp.z}
                  active={on}
                  track={hen ? leadOf(sp.key, sp.x, sp.y) : undefined}
                  water={trough ? { x: sp.live.x1, y: sp.live.y1 - 2 } : undefined}
                />
                {/* Civcivler: kümesin ilk tavuğunu izleyen iki yavru (yalnız görüntü; kayıtta yer almaz) */}
                {hen &&
                  [0, 1].map((k) => (
                    <Critter
                      key={k}
                      art="civciv"
                      w={sp.w * 0.46}
                      home={{ x: sp.x + (k ? 9 : -8), y: sp.y + (k ? 4 : 6) }}
                      box={sp.live!}
                      z0={sp.z + 0.01 * (k + 1)}
                      active={on}
                      lead={leadOf(sp.key, sp.x, sp.y)}
                      off={{ x: k ? 10 : -9, y: k ? 3 : 5 }}
                    />
                  ))}
              </Fragment>
            );
          })}
          {bees.map((b) => (
            <Bee key={b.key} hive={b.hive} spots={b.spots} active={inView(b.hive.x, b.hive.y)} />
          ))}
          <PaintLayer ref={paintRef} />
          {ghost.map((sp) => (
            <SpriteImg key={`g${sp.key}`} s={sp} />
          ))}
          {/* Dört atmosfer: gün doğumu, gündüz, gün batımı, gece. Gece mavi tonlar, ay ışığı, sıcak pencere ve fener ışıkları, ateş böcekleri. */}
          {PHASE_TINT[phase] && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: BG.x,
                top: BG.y,
                width: BG.w,
                height: BG.h,
                zIndex: 3000,
                backgroundColor: PHASE_TINT[phase] ?? undefined,
              }}
            />
          )}
          {phase === 'gece' && (
            <Image
              source={ART.ayisigi.src}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: cx - TW * 12,
                top: cy - TW * 6.5,
                width: TW * 24,
                height: TW * 12,
                zIndex: 3001,
                opacity: 0.8,
              }}
            />
          )}
          <Ambient sprs={ambientSprs} phase={phase} cx={cx} cy={cy} />
          {phase === 'gece' &&
            sprs
              .filter((sp) => sp.glow !== undefined && ART[sp.art])
              .map((sp) => {
                const gw = sp.w * 0.95;
                return (
                  <Image
                    key={`l${sp.key}`}
                    source={ART.isik.src}
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: sp.x - gw / 2,
                      top: sp.y - sp.w * ART[sp.art].h * (sp.glow ?? 0) - gw / 2,
                      width: gw,
                      height: gw,
                      zIndex: 3002,
                    }}
                  />
                );
              })}
          {zoom < 0.8 && <Signs f={farm} />}
          {/* Atölye ekranı açıkken çiftliğin balonları gizlenir: karartının altından görünüp ürünlerle karışmasın. */}
          {(stSel || panelMid || editMode ? [] : badges).map((b) => (
            <Ind key={b.key} x={b.x} y={b.y} z={b.z} kind={b.kind} art={b.art} n={b.n} v={b.v} time={b.time} lod={lod} k={indK} />
          ))}
          <Dog name={farm.dog} walk={dogWalk} friends={[myTile, partnerTile]} />
          <WorldChar
            profile={partnerProfile}
            name={partnerName}
            beanie={FEST_LIVE ? '#2F6B46' : undefined}
            via={pVia}
            x={pAt.x}
            y={pAt.y}
            z={pAt.z}
            tag={partnerName}
            tool={
              pTool && ART[pTool] ? (
                <Image
                  source={ART[pTool].src}
                  style={{ position: 'absolute', left: 42, top: 30, width: 26, height: 26, transform: [{ rotate: '-25deg' }] }}
                  resizeMode="contain"
                />
              ) : null
            }
          />
          {packed.map((o, k) => (
            <Visitors key={o.id} id={o.id} who={orderWho(o)} slot={k} mode="wait" walkIn={walkIns.has(o.id)} />
          ))}
          {leaving.map((l) => (
            <Visitors
              key={`go${l.id}`}
              id={l.id}
              who={l.who}
              slot={l.slot}
              mode="thanks"
              walkIn={false}
              onGone={() => setLeaving((q) => q.filter((x) => x.id !== l.id))}
            />
          ))}
          <WorldChar
            profile={profile}
            name={myName}
            beanie={FEST_LIVE ? '#C8323C' : undefined}
            via={myVia}
            x={meAt.x}
            y={meAt.y}
            z={meAt.z + 1}
            say={say}
            onArrive={() => {
              arrived.current?.();
              arrived.current = null;
            }}
            tool={
              tool ? (
                <Image
                  source={ART[tool].src}
                  style={{ position: 'absolute', left: 42, top: 30, width: 26, height: 26, transform: [{ rotate: '-25deg' }] }}
                  resizeMode="contain"
                />
              ) : null
            }
          />
          {kissAtPos && !stSel && !panelMid && (
            // Öpücük düğmesi: küçük, krem zeminli, gül çerçeveli (çiftlik arayüz takımıyla aynı dil). Yakınlaştırınca büyümez.
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: kissAtPos.x - 15,
                top: kissAtPos.y - 15,
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: '#FBF5E8',
                borderWidth: 1.5,
                borderColor: '#B5625A',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9000,
                transform: [{ scale: uiK }],
                ...G_SHADOW,
              }}
            >
              <Text maxFontSizeMultiplier={1.0} style={{ fontSize: 15, lineHeight: 19 }}>
                💋
              </Text>
            </View>
          )}
          {floats.map((f) => (
            <FloatText key={f.id} x={f.x} y={f.y} text={f.text} art={f.art} to={f.to} />
          ))}
        </Animated.View>
      )}
      {/* Kar yalnız çiftlik görünürken yağar: pencere, dükkân ya da düzenleme açıkken çizilmez (menülerin üstüne düşmesin). */}
      {LOOK === 'kis' && snow && box.w > 0 && !panelOn && !showShop && <Snow w={box.w} h={box.h} />}
      {FEST_LIVE && !editMode && !placing && !panelOn && !showShop && (
        <Pressable
          onPress={() => {
            setSel(null);
            setShowOrders('fest');
          }}
          accessibilityRole="button"
          accessibilityLabel={`${FEST.name}, ${festDaysLeft(now)} gün kaldı`}
          style={({ pressed }) => ({
            position: 'absolute',
            left: 12,
            top: insets.top + 132,
            zIndex: 30,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: '#FBF5E8',
            borderWidth: 2,
            borderColor: '#A97C52',
            borderRadius: 16,
            paddingHorizontal: 10,
            paddingVertical: 6,
            opacity: pressed ? 0.8 : 1,
            ...G_SHADOW,
          })}
        >
          <Image source={ART.k_hediye.src} style={{ width: 24, height: 24 * ART.k_hediye.h }} resizeMode="contain" />
          <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 13, color: '#5B3A26' }}>
            {FEST.name} · {festDaysLeft(now)} gün
          </Text>
          {festBoxReady(farm, now, uid) && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#B5625A' }} />}
        </Pressable>
      )}
      {!editMode && !placing && !panelOn && !showShop && (
        <Pressable
          onPress={() => {
            setSel(null);
            setShowOrders('album');
          }}
          accessibilityRole="button"
          accessibilityLabel="Rozet albümü ve ustalık"
          style={({ pressed }) => ({
            position: 'absolute',
            left: 12,
            top: insets.top + 132 + (FEST_LIVE ? 44 : 0),
            zIndex: 30,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: '#FBF5E8',
            borderWidth: 2,
            borderColor: '#A97C52',
            borderRadius: 16,
            paddingHorizontal: 10,
            paddingVertical: 6,
            opacity: pressed ? 0.8 : 1,
            ...G_SHADOW,
          })}
        >
          <Text maxFontSizeMultiplier={1.0} style={{ fontSize: 15, lineHeight: 20 }}>
            🏅
          </Text>
          <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 13, color: '#5B3A26' }}>
            Albüm
          </Text>
          {albumReady(farm) && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#B5625A' }} />}
        </Pressable>
      )}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} {...pr.panHandlers} />

      {/* üst bilgi: krem haplar. Geri, seviye + çiftlik adı + tecrübe (ayarlar); altında altın, elmas ve kalp puanı. */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 10, right: 10, top: insets.top + 4, gap: 6 }}>
        <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Geri"
            hitSlop={8}
            style={[HUD_PILL, { width: 34, paddingHorizontal: 0, justifyContent: 'center' }]}
          >
            <Ionicons name="chevron-back" size={19} color={HUD_INK} style={{ marginLeft: -2 }} />
          </Pressable>
          <View style={[HUD_PILL, { flex: 1, paddingLeft: 4, paddingRight: 12, gap: 8 }]}>
            <Pressable
              onPress={() => setLvCard({ level: lv.level, up: false })}
              accessibilityLabel={`Seviye ${lv.level}, sırada ne açılacak`}
              hitSlop={6}
              style={{
                width: 27,
                height: 27,
                borderRadius: 14,
                backgroundColor: '#76AA60',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text maxFontSizeMultiplier={1.0} style={{ color: '#fff', fontFamily: FONT_BOLD, fontSize: 12 }}>
                {lv.level}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setNaming(true)}
              accessibilityLabel="Çiftlik ayarları: çiftliğin ve köpeğin adı, sesler"
              style={{ flex: 1, gap: 3 }}
            >
              <Text
                maxFontSizeMultiplier={1.0}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{ color: HUD_INK, fontFamily: FONT_BOLD, fontSize: 11.5 }}
              >
                {farm.name || 'Çiftliğe ad ver'}
              </Text>
              <View style={{ height: 5, borderRadius: 3, backgroundColor: '#E8DCC8', overflow: 'hidden' }}>
                <View
                  style={{
                    width: `${Math.round(Math.min(1, Math.max(0, (xpOf(farm) - lv.from) / Math.max(1, lv.to - lv.from))) * 100)}%`,
                    height: 5,
                    backgroundColor: '#76AA60',
                  }}
                />
              </View>
            </Pressable>
          </View>
        </View>
        <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}>
          <View style={HUD_CHIP} accessibilityLabel={`${farm.coins} altın`}>
            <Image source={ART.kalpaltin.src} style={{ width: 17, height: 17 * ART.kalpaltin.h }} resizeMode="contain" />
            <Text maxFontSizeMultiplier={1.0} style={HUD_NUM}>
              {farm.coins.toLocaleString('tr-TR')}
            </Text>
          </View>
          <Pressable
            style={HUD_CHIP}
            accessibilityLabel={`${gemsOf(farm)} elmas`}
            onPress={() => flash('Elmas her seviyede ve haftalık büyük siparişte kazanılır; atölyede üretimi hemen bitirir.')}
          >
            <Image source={ART.elmas.src} style={{ width: 17, height: 17 * ART.elmas.h }} resizeMode="contain" />
            <Text maxFontSizeMultiplier={1.0} style={HUD_NUM}>
              {gemsOf(farm)}
            </Text>
          </Pressable>
          <View style={HUD_CHIP} accessibilityLabel={`${couple.points} kalp puanı`}>
            <Ionicons name="heart" size={16} color="#E0607A" />
            <Text maxFontSizeMultiplier={1.0} style={HUD_NUM}>
              {(couple.points ?? 0).toLocaleString('tr-TR')}
            </Text>
          </View>
        </View>
      </View>
      {naming && (
        <NameCard
          farmName={farm.name ?? ''}
          dogName={farm.dog ?? ''}
          coupleId={couple.id}
          open={!farm.closed}
          onOpen={(v) => work({ a: 'visitOpen', i: 0, open: v })}
          mute={mute}
          onMute={() => {
            setSfxMuted(!mute);
            setMute(!mute);
          }}
          onClose={() => setNaming(false)}
          onSave={(fn, dn) => {
            if (fn.trim() && fn.trim() !== (farm.name ?? '')) work({ a: 'rename', i: 0, name: fn });
            if (dn.trim() && dn.trim() !== (farm.dog ?? '')) work({ a: 'nameDog', i: 0, name: dn });
            setNaming(false);
          }}
        />
      )}
      {lvCard && <LevelCard level={lvCard.level} up={lvCard.up} xp={xpOf(farm)} onClose={() => setLvCard(null)} />}
      {placing && !(showShop && placing.a === 'plant') && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 90, alignItems: 'center', zIndex: 30 }}>
          <Pressable
            onPress={() => setPlacing(null)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: 'rgba(43,29,34,0.86)',
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 8,
            }}
          >
            <Text maxFontSizeMultiplier={1.0} style={{ color: '#fff', fontFamily: FONT_BOLD, fontSize: 13 }}>
              {placing.a === 'plant'
                ? `${CROPS[placing.crop].name}: parlayan tarlalara dokun · bitince buraya bas`
                : placing.a === 'decor' && DECOR[placing.item].wall
                  ? `${DECOR[placing.item].name}: çimenlere art arda dokun, yan yana gelenler birleşir · bitince buraya bas`
                  : placing.a === 'pave'
                    ? `Patika: çimenlere dokun (kare ${PAVE} altın) · bitince buraya bas`
                    : placing.a === 'move'
                      ? 'Taşı: boş bir çimene dokun'
                      : placing.a === 'unbox'
                        ? 'Boş çimenlere art arda dokun · bitince buraya bas'
                        : placing.a === 'moveBarn'
                          ? `${placing.what === 'house' ? 'Ev' : 'Depo'}: 2×2 boş çimenin ön köşesine dokun`
                          : 'Boş bir çimene dokun'}
            </Text>
            <Ionicons name="close-circle" size={18} color="#fff" />
          </Pressable>
        </View>
      )}
      {editMode && !placing && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 90, alignItems: 'center', zIndex: 30 }}
        >
          <Text
            maxFontSizeMultiplier={1.0}
            style={{
              backgroundColor: 'rgba(43,29,34,0.86)',
              color: '#fff',
              fontFamily: FONT_BOLD,
              fontSize: 13,
              borderRadius: 999,
              overflow: 'hidden',
              paddingHorizontal: 14,
              paddingVertical: 8,
            }}
          >
            {sweep
              ? 'Süpürme açık: parmağını süslerin üstünden geçir · gezinmek için iki parmak'
              : 'Dokun: taşı ya da döndür · basılı tutup sürükle: taşı'}
          </Text>
        </View>
      )}
      {away && !placing && !editMode && (
        <View style={{ position: 'absolute', left: 14, right: 14, top: insets.top + 90, alignItems: 'center', zIndex: 30 }}>
          <Pressable
            onPress={() => setAway(null)}
            style={{
              maxWidth: 420,
              alignSelf: 'stretch',
              backgroundColor: 'rgba(43,29,34,0.88)',
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 10,
              gap: 4,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Avatar p={partnerProfile} name={partnerName} size={26} showMood={false} />
              <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, color: '#FFE08A', fontFamily: FONT_BOLD, fontSize: 13 }}>
                Sen yokken {partnerName} 🌾
              </Text>
              <Ionicons name="close-circle" size={18} color="#fff" />
            </View>
            {away.map((l, i) => (
              <Text
                key={i}
                maxFontSizeMultiplier={1.0}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{ color: '#fff', fontFamily: FONT_BODY, fontSize: 12, fontWeight: '600' }}
              >
                · {l.text.replace(`${partnerName} `, '')}
              </Text>
            ))}
          </Pressable>
        </View>
      )}
      <FarmGuide top={insets.top + 86} />
      {/* Günlük Plus sandığı: açılınca yarına kadar kaybolur. Plus yoksa teklif ekranını açar. */}
      {farm.plusBox !== dayKey() && (
        <RoundButton
          size={40}
          label="Plus sandığı"
          onPress={() => (plusState.active ? work({ a: 'plusBox', i: 0, day: dayKey() }) : openPlus('chest'))}
          style={{ position: 'absolute', left: 10, top: insets.top + 136 }}
        >
          <Text style={{ fontSize: 20 }}>🎁</Text>
        </RoundButton>
      )}
      {zoom !== 1 && (
        <RoundButton
          size={40}
          label="Çiftliğe dön"
          onPress={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          style={{ position: 'absolute', right: 10, top: insets.top + 86 }}
        >
          <Ionicons name="contract-outline" size={20} color={SOFT_INK} />
        </RoundButton>
      )}
      {!!toast && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: insets.top + 132, left: 40, right: 40, alignItems: 'center', zIndex: 40 }}
        >
          <Text
            maxFontSizeMultiplier={1.0}
            numberOfLines={2}
            style={{
              backgroundColor: 'rgba(43,29,34,0.86)',
              color: '#fff',
              fontFamily: FONT_BOLD,
              fontSize: 12,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 14,
              overflow: 'hidden',
              textAlign: 'center',
            }}
          >
            {toast}
          </Text>
        </View>
      )}

      {/* alt bölüm: zemin yok. Bir şey seçiliyse ahşap tabela, yoksa oyun düğmeleri. */}
      {seed && (
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0, zIndex: 50, transform: [{ translateX: seedXY.x }, { translateY: seedXY.y }] }}
        >
          {ART[seed.it.art] ? (
            <Image
              source={iconArt(seed.it.art).src}
              resizeMode="contain"
              style={{ position: 'absolute', left: -34, top: -SEED_UP - 34, width: 68, height: 68 }}
            />
          ) : (
            <View
              style={{
                position: 'absolute',
                left: -16,
                top: -SEED_UP - 16,
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: '#6C7E43',
                borderWidth: 3,
                borderColor: '#FFFFFF',
              }}
            />
          )}
          <SeedCount ref={countRef} cost={seed.it.cost} tool={!!seed.it.tool} top={-SEED_UP - 46} />
        </Animated.View>
      )}
      <SeedDrag.Provider value={seedApi}>
        {popNow &&
          !scene &&
          !placing &&
          sel === null &&
          !showShop &&
          farm.tiles[popNow.i] &&
          (() => {
            const c = cam.current;
            const at = center(...rc(popNow.i));
            const sx = at.x * c.s + c.tx;
            const sy = at.y * c.s + c.ty;
            const W = popNow.kind === 'seed' ? Math.min(box.w - 16, 312) : 200;
            const above = sy > box.h * 0.42;
            return (
              <View
                pointerEvents="box-none"
                style={{
                  position: 'absolute',
                  left: Math.min(box.w - W - 8, Math.max(8, sx - W / 2)),
                  width: W,
                  ...(above ? { bottom: box.h - (sy - TH * c.s * 0.9) } : { top: sy + TH * c.s * 0.9 }),
                  opacity: seed ? 0 : 1,
                  zIndex: 40,
                }}
              >
                <ToolPop
                  farm={(seed && seedFarm.current) || farm}
                  i={popNow.i}
                  kind={popNow.kind}
                  now={now}
                  level={lv.level}
                  onAct={(a) => {
                    work(a);
                    setPop(null);
                  }}
                  toolAct={toolAct}
                  onMore={() => {
                    setSel(popNow.i);
                    setPop(null);
                  }}
                />
              </View>
            );
          })()}
        {pending > 0 && (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 124, alignItems: 'center', zIndex: 5900 }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                height: 28,
                paddingHorizontal: 12,
                borderRadius: 14,
                backgroundColor: '#FBE9E4',
                borderWidth: 1,
                borderColor: '#D49A90',
              }}
            >
              <Ionicons name="cloud-offline-outline" size={14} color="#9C4A40" />
              <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: GAME_FONT, fontSize: 12.5, color: '#9C4A40' }}>
                {`Bağlantı bekleniyor · ${pending} iş sırada, kaybolmaz`}
              </Text>
            </View>
          </View>
        )}
        <RewardFx coins={farm.coins} top={insets.top + 60} />
        <XpFx xp={xpOf(farm)} top={insets.top + 40} />
        {stSel &&
          (() => {
            const c = cam.current;
            const at = center(...rc(sel));
            const sp = sprs.find((q) => q.key === `s${sel}`);
            const a = sp ? ART[sp.art] : undefined;
            return (
              <StationPop
                farm={farm}
                i={sel}
                now={now}
                level={lv.level}
                sx={at.x * c.s + c.tx}
                sy={(at.y - TW * 0.42) * c.s + c.ty}
                spr={
                  sp && a
                    ? {
                        src: a.src,
                        left: (sp.x - sp.w / 2) * c.s + c.tx,
                        top: (sp.y - sp.w * a.h) * c.s + c.ty,
                        w: sp.w * c.s,
                        h: sp.w * a.h * c.s,
                      }
                    : null
                }
                box={box}
                top={insets.top + 8}
                bottom={insets.bottom + 8}
                onCook={(recipe) => work({ a: 'cook', i: sel, recipe })}
                onCollect={() => work({ a: 'collectProd', i: sel, at: (farm.tiles[sel] as { item: string }).item as Station })}
                onRush={(job) => work({ a: 'rush', i: sel, job })}
                onRemove={() => {
                  work({ a: 'remove', i: sel });
                  setSel(null);
                }}
                onClose={() => setSel(null)}
              />
            );
          })()}
        {/* Pencereler ekranın ortasında, arkası karartılmış açılır; karartıya dokununca kapanır.
            Tohum sürüklenirken pencere görünmez olur ama sökülmez: parmak hareketi listedeki tohuma bağlı. */}
        <View
          pointerEvents={panelMid ? 'auto' : 'box-none'}
          style={
            panelMid
              ? {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  justifyContent: 'center',
                  paddingHorizontal: 12,
                  paddingTop: insets.top + 12,
                  paddingBottom: kbLift ? kbLift + 8 : insets.bottom + 12,
                  backgroundColor: 'rgba(24,14,4,0.52)',
                  opacity: seed ? 0 : 1,
                  display: qpOn ? 'none' : 'flex',
                  zIndex: 45,
                }
              : {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: kbLift,
                  padding: 10,
                  paddingBottom: kbLift ? 8 : insets.bottom + 8,
                  opacity: seed ? 0 : 1,
                  display: qpOn ? 'none' : 'flex',
                }
          }
        >
          {panelMid && !scene && (
            <Pressable
              accessibilityLabel="Pencereyi kapat"
              onPress={closePanels}
              style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
            />
          )}
          <View pointerEvents="box-none" style={panelMid ? { width: '100%', maxWidth: 460, alignSelf: 'center' } : undefined}>
            <PanelShell on={panelOn} mid={panelMid}>
              {scene ? (
                <ScenePanel
                  scene={scene}
                  meta={FARM_SCENES[scene.kind] ?? { title: scene.kind, verb: '' }}
                  coupleId={couple.id}
                  uid={uid}
                  partnerId={partnerId}
                  partnerName={partnerName}
                  profile={profile}
                  partnerProfile={partnerProfile}
                  onJoined={() => {
                    doScene(scene);
                  }}
                  extra={
                    live && ((live.kind === 'harvest' && bigIds.length > 0) || (live.kind === 'market' && stockCount(farm) > 0)) ? (
                      <Btn
                        label={
                          live.kind === 'harvest'
                            ? `Birlikte topla (${bigIds.length})`
                            : `Tezgâhı aç · ${stockValue(farm, MARKET_BONUS)} altın`
                        }
                        onPress={() => doScene(live)}
                      />
                    ) : null
                  }
                />
              ) : stSel ? null : (
                <Sheet
                  farm={(seed && seedFarm.current) || farm}
                  sel={sel}
                  now={now}
                  uid={uid}
                  partnerName={partnerName}
                  shop={shop}
                  setShop={setShop}
                  plantAll={plantAll}
                  setPlantAll={setPlantAll}
                  showLog={showLog}
                  showOrders={showOrders}
                  together={partnerHere}
                  snow={snow}
                  onSnow={() =>
                    setSnow((v) => {
                      AsyncStorage.setItem('farm.snow', v ? '0' : '1').catch(() => {});
                      return !v;
                    })
                  }
                  showShop={showShop}
                  onShop={() => setShowShop(true)}
                  onPlace={(pl) => {
                    setPlacing(pl);
                    setShowShop(false);
                    setSel(null);
                  }}
                  onOrders={() => setShowOrders(true)}
                  onWorkshop={(tile) => {
                    // -2: atölye listesi · -1: dükkânın atölye sekmesi · diğer: o atölyenin paneli
                    if (tile === -3) {
                      // şenlik panelinden: dükkânın süs sekmesi
                      setShowOrders(false);
                      setSel(null);
                      setShop('decor');
                      setShowShop(true);
                    } else if (tile === -2) {
                      setSel(null);
                      setShowOrders('ws');
                    } else if (tile >= 0) {
                      setShowOrders(false);
                      setSel(tile);
                    } else {
                      setShowOrders(false);
                      setShop('workshop');
                      setShowShop(true);
                    }
                  }}
                  onDepot={() => setSel(BARN_TILE)}
                  editMode={editMode}
                  onEdit={() => {
                    setEditMode((v) => !v);
                    setPlacing(null);
                    setSel(null);
                    clearEdit();
                  }}
                  hist={hist}
                  onUndo={() => stepEdit('undo')}
                  onRedo={() => stepEdit('redo')}
                  onCancelEdit={() => {
                    // İptal: bu düzenlemede yapılan her şey sondan başa geri alınır, sonra moddan çıkılır.
                    while (undoStack.current.length) stepEdit('undo');
                    setEditMode(false);
                    setPlacing(null);
                    setSel(null);
                    clearEdit();
                  }}
                  sweep={sweep}
                  onSweep={() => {
                    setSel(null);
                    setPlacing(null);
                    setMulti(null);
                    setMultiMove(false);
                    setSweep((v) => !v);
                  }}
                  onStoreAll={() => work({ a: 'storeAll', i: 0 })}
                  multi={multi}
                  multiMove={multiMove}
                  onMulti={() => {
                    setSweep(false);
                    setSel(null);
                    setPlacing(null);
                    setMultiMove(false);
                    setMulti((m) => (m ? null : []));
                  }}
                  onMultiMove={() => setMultiMove((v) => !v)}
                  onMultiStore={multiStore}
                  mapOn={zoom < 0.8}
                  onMap={() => {
                    // Harita: bütün araziyi göster; tekrar basınca çiftliğe dön.
                    const out = zoom >= 0.8;
                    setZoom(out ? minZoomRef.current : 1);
                    setPan({ x: 0, y: 0 });
                  }}
                  onDeliver={(id) => work({ a: 'deliver', i: PILE_TILE, order: id })}
                  onNote={(text) => work({ a: 'note', i: NOTE_TILE, text })}
                  ready={ready.length + prodReady + hungryNow}
                  thirsty={thirsty}
                  fields={fields}
                  bank={couple.dreamBank ?? 0}
                  onBank={() =>
                    collectDreamBank(couple.id, uid, myName)
                      .then((n) => n && flash(`+${n} altın kumbaradan geldi`))
                      .catch(() => {})
                  }
                  onClose={closePanels}
                  onLog={() => setShowLog(true)}
                  onMarket={() => setShowMarket(true)}
                  onKitchen={() => setSel(HOUSE_TILE)}
                  onAll={() => {
                    ready.forEach((i) => {
                      const x = farm.tiles[i];
                      if (x.k === 'crop' && CROPS[x.crop].big) return; // büyük ürün hasat gününe kalır (tek tek toplanabilir)
                      work({ a: x.k === 'crop' ? 'harvest' : x.k === 'tree' ? 'pick' : x.k === 'building' ? 'gather' : 'collect', i });
                    });
                    // Atölyelerde biten ürünler de toplanır.
                    farm.tiles.forEach((x, i) => {
                      if (x.k !== 'decor' || !DECOR[x.item].station) return;
                      const st = x.item as Station;
                      if (stationJobs(farm, st).some((j) => j.ready <= now)) work({ a: 'collectProd', i, at: st });
                    });
                    // Toplanan ve zaten aç olan hayvanlar yemlenir (buğday ya da altın varsa).
                    farm.tiles.forEach((x, i) => {
                      if (x.k !== 'building') return;
                      if (x.res.some((r) => needsFeed(r.id) && (r.fed === null || residentReady(r, now)))) work({ a: 'feed', i });
                    });
                  }}
                  onSell={confirmSellAll}
                  onWaterAll={() =>
                    farm.tiles.forEach((x, i) => {
                      if (x.k === 'crop' && x.by !== uid && !x.watered && !cropReady(x, now)) work({ a: 'water', i });
                    })
                  }
                  onScene={begin}
                  onStay={(a) => work(a)}
                  onAct={(a, all) => {
                    if (all && a.a === 'plant') farm.tiles.forEach((x, i) => x.k === 'soil' && work({ ...a, i }));
                    else work(a);
                    setSel(null);
                    setPlantAll(false);
                  }}
                />
              )}
            </PanelShell>
          </View>
        </View>
        {/* Pencere açıkken karakterin konuşma balonu karartının altında kalır: ileti üstte de gösterilir. */}
        {(panelMid || stSel) && !!say && (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', top: insets.top + 10, left: 20, right: 20, alignItems: 'center', zIndex: 60 }}
          >
            <Text
              maxFontSizeMultiplier={1.0}
              numberOfLines={3}
              style={{
                backgroundColor: 'rgba(43,29,34,0.94)',
                color: '#fff',
                fontFamily: FONT_BOLD,
                fontSize: 13,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 16,
                overflow: 'hidden',
                textAlign: 'center',
              }}
            >
              {say}
            </Text>
          </View>
        )}
        {showShop && !scene && (
          <ShopPanel
            farm={(seed && seedFarm.current) || farm}
            level={lv.level}
            shop={shop}
            setShop={setShop}
            width={Math.min(244, Math.round(box.w * 0.58))}
            top={insets.top + 104}
            bottom={insets.bottom + 10}
            hidden={!!seed}
            onClose={() => setShowShop(false)}
            onPlace={(pl) => {
              setPlacing(pl);
              setShowShop(false);
              setSel(null);
            }}
            onAct={(a) => {
              work(a);
              setShowShop(false);
            }}
          />
        )}
        {qp && qpOn && (
          <QuickPlant
            farm={(seed && seedFarm.current) || farm}
            level={lv.level}
            bottom={insets.bottom + 8}
            crop={qp.crop}
            total={quickTotal}
            onPick={(crop) => setQp({ crop })}
            onClose={closeQuick}
          />
        )}
      </SeedDrag.Provider>
      {couple && user && (
        <FarmMarket
          open={showMarket}
          onClose={() => setShowMarket(false)}
          farm={farm}
          who={{ coupleId: couple.id, uid: user.uid, name: myName, partnerName }}
        />
      )}
      {/* Yönetimden gelen hediye paketi: her şeyin üstünde, ortada. */}
      {gift && couple && user && (
        <FarmBonusGift
          key={gift.id}
          bonus={gift}
          coupleId={couple.id}
          uid={user.uid}
          onClose={() => {
            seenGifts.current.add(gift.id);
            setGift(null);
          }}
        />
      )}
    </View>
  );
}

type SheetProps = {
  farm: Farm;
  sel: number | null;
  now: number;
  uid: string;
  partnerName: string;
  shop: Shop;
  setShop: (s: Shop) => void;
  plantAll: boolean;
  setPlantAll: (v: boolean) => void;
  showLog: boolean;
  showOrders: boolean | 'ws' | 'fest' | 'album';
  together: boolean; // partner de şu an çiftlikte
  snow: boolean;
  onSnow: () => void;
  showShop: boolean;
  onShop: () => void;
  onPlace: (pl: Placing) => void;
  onOrders: () => void;
  onWorkshop: (tile: number) => void;
  onDepot: () => void;
  editMode: boolean;
  hist: { undo: number; redo: number };
  onUndo: () => void;
  onRedo: () => void;
  onCancelEdit: () => void;
  sweep: boolean;
  onSweep: () => void;
  onStoreAll: () => void;
  multi: number[] | null;
  multiMove: boolean;
  onMulti: () => void;
  onMultiMove: () => void;
  onMultiStore: () => void;
  onEdit: () => void;
  mapOn: boolean;
  onMap: () => void;
  onDeliver: (orderId: string) => void;
  onNote: (text: string) => void;
  ready: number;
  thirsty: number;
  fields: number;
  bank: number;
  onBank: () => void;
  onClose: () => void;
  onLog: () => void;
  onMarket: () => void;
  onKitchen: () => void;
  onAll: () => void;
  onWaterAll: () => void;
  onSell: () => void;
  onScene: (k: 'harvest' | 'market') => void;
  onAct: (a: Action, all?: boolean) => void;
  onStay: (a: Action) => void; // paneli kapatmadan iş ver (mutfak)
};

// Ziyaret: başka bir çiftliğin salt okunur görünümü. Sürükleyerek gezilir, iki parmakla yakınlaşılır; hiçbir şeye dokunulamaz.
export function FarmVisit({
  farm,
  title,
  onClose,
  chars = [],
  hostId,
  who,
  coins,
}: {
  farm: Farm;
  title: string;
  onClose: () => void;
  chars?: PublicChar[];
  hostId?: string;
  who?: { coupleId: string; uid: string; name: string; partnerName: string };
  coins?: number;
}) {
  const insets = useSafeAreaInsets();
  // Ev sahibinin tezgâhı: pazara koydukları ürünler burada görünür ve oyun altınıyla satın alınır.
  const [stall, setStall] = useState<Listing[] | null>(null);
  const [showStall, setShowStall] = useState(false);
  const [buying, setBuying] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const loadStall = () => {
    if (!hostId) return;
    loadMine(hostId)
      .then((l) => setStall(l.filter((x) => x.status === 'open' && x.expMs > Date.now())))
      .catch(() => setStall([]));
  };
  useEffect(() => {
    loadStall();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostId]);
  const tell = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 2600);
  };
  const buy = async (l: Listing) => {
    if (!who || buying) return;
    setBuying(l.id);
    try {
      const err = await buyListing(who, l);
      if (err) tell(err);
      else {
        sfx('altin');
        tell(`${l.n} ${PRODUCT_NAME[l.key] ?? l.key} depona geldi`);
        setStall((cur) => (cur ?? []).filter((x) => x.id !== l.id));
      }
    } catch {
      tell('Olmadı, tekrar dene');
    } finally {
      setBuying(null);
      loadStall();
    }
  };
  const tapRef = useRef<(wx: number, wy: number) => void>(() => {});
  tapRef.current = (wx, wy) => {
    if (stallHit(wx, wy)) setShowStall(true);
  };
  // Ev sahipleri evlerinin önünde yan yana durur.
  const hostTile = restNear(farm, houseTile(farm) + N);
  const hostAt = [stand(hostTile, chars.length > 1 ? -1.75 : 0), stand(hostTile, 1.75)];
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState<{ x: number; y: number; s: number } | null>(null);
  const camRef = useRef(cam);
  camRef.current = cam;
  const boxRef = useRef(box);
  boxRef.current = box;
  const now = Date.now();
  const season = seasonOf(now);
  const list = useMemo(() => [...SCENERY, ...sprites(farm, Date.now())].sort((a, b) => a.z - b.z), [farm]);
  // Manzara ekranı hep kaplar: ölçek ve kaydırma buna göre sınırlanır.
  const minS = (b: { w: number; h: number }) => Math.max(b.w / BG.w, b.h / BG.h) * 1.01;
  const clamp = (x: number, y: number, sc: number, b: { w: number; h: number }) => ({
    x: Math.min(-BG.x * sc, Math.max(b.w - (BG.x + BG.w) * sc, x)),
    y: Math.min(-BG.y * sc, Math.max(b.h - (BG.y + BG.h) * sc, y)),
    s: sc,
  });
  useEffect(() => {
    if (!box.w || cam) return;
    // Başlangıç: ortadaki çiftlik ekrana sığacak kadar yakın.
    const sc = Math.max(minS(box), Math.min(box.w / (BOUNDS.x1 - BOUNDS.x0), (box.h - 160) / (BOUNDS.y1 - BOUNDS.y0)) * 0.8);
    const cx = (BOUNDS.x0 + BOUNDS.x1) / 2;
    const cy = (BOUNDS.y0 + BOUNDS.y1) / 2;
    setCam(clamp(box.w / 2 - cx * sc, box.h / 2 - cy * sc, sc, box));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box.w, box.h]);
  const g = useRef({ x: 0, y: 0, cx: 0, cy: 0, s: 1, d: 0 });
  const pr = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          const c = camRef.current;
          if (!c) return;
          const t = e.nativeEvent.touches;
          g.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, cx: c.x, cy: c.y, s: c.s, d: 0 };
          if (t.length >= 2) g.current.d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
        },
        onPanResponderMove: (e) => {
          const c = camRef.current;
          const b = boxRef.current;
          if (!c) return;
          const t = e.nativeEvent.touches;
          if (t.length >= 2) {
            const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
            const mx = (t[0].pageX + t[1].pageX) / 2;
            const my = (t[0].pageY + t[1].pageY) / 2;
            if (!g.current.d) {
              g.current = { x: mx, y: my, cx: c.x, cy: c.y, s: c.s, d };
              return;
            }
            // Parmakların ortasındaki nokta yerinde kalır.
            const sc = Math.min(3, Math.max(minS(b), (g.current.s * d) / g.current.d));
            const wx = (g.current.x - g.current.cx) / g.current.s;
            const wy = (g.current.y - g.current.cy) / g.current.s;
            setCam(clamp(mx - wx * sc, my - wy * sc, sc, b));
          } else if (t.length === 1) {
            if (g.current.d) {
              // iki parmaktan teke düşüldü: sürüklemeyi buradan başlat
              g.current = { x: t[0].pageX, y: t[0].pageY, cx: c.x, cy: c.y, s: c.s, d: 0 };
              return;
            }
            setCam(clamp(g.current.cx + (t[0].pageX - g.current.x), g.current.cy + (t[0].pageY - g.current.y), c.s, b));
          }
        },
        onPanResponderRelease: (e, gs) => {
          const c = camRef.current;
          if (!c || g.current.d || Math.hypot(gs.dx, gs.dy) > 8) return;
          tapRef.current((e.nativeEvent.locationX - c.x) / c.s, (e.nativeEvent.locationY - c.y) / c.s);
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return (
    <View
      style={{ flex: 1, backgroundColor: FAR, overflow: 'hidden' }}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      {...pr.panHandlers}
    >
      {cam && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: WW,
            height: WH,
            transformOrigin: 'left top',
            transform: [{ translateX: cam.x }, { translateY: cam.y }, { scale: cam.s }],
          }}
        >
          <Image
            source={(LOOK && SEASON_BG[LOOK]) || ART.manzara.src}
            style={{ position: 'absolute', left: BG.x, top: BG.y, width: BG.w, height: BG.h }}
          />
          <Ground f={farm} sel={null} grid={false} />
          <FieldFrame f={farm} />
          {list.map((sp) => (
            <SpriteImg key={sp.key} s={sp} />
          ))}
          <Dog name={farm.dog} />
          {chars.slice(0, 2).map((ch, k) => (
            <WorldChar key={k} profile={ch as Profile} name="" x={hostAt[k].x} y={hostAt[k].y} z={hostAt[k].z} />
          ))}
          {!!stall?.length && <Badge x={STALL.x} y={STALL.y - STALL.w * 0.95} art="sepet_dolu" z={9000} n={stall.length} />}
        </View>
      )}
      {/* Tezgâh düğmesi: ev sahibinin satışa koyduğu ürünler */}
      {hostId && (
        <View
          pointerEvents="box-none"
          style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 14, alignItems: 'center' }}
        >
          <WoodButton
            kind={stall?.length ? 'green' : 'wood'}
            label={stall === null ? 'Tezgâh…' : stall.length ? 'Tezgâhtan alışveriş yap' : 'Tezgâh boş'}
            art="pazar"
            count={stall?.length ?? 0}
            onPress={() => setShowStall(true)}
            style={{ minWidth: 230 }}
          />
        </View>
      )}
      {showStall && (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            justifyContent: 'center',
            paddingHorizontal: 12,
            backgroundColor: 'rgba(24,14,4,0.52)',
          }}
        >
          <Pressable
            accessibilityLabel="Tezgâhı kapat"
            onPress={() => setShowStall(false)}
            style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
          />
          <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
            <SoftPanel>
              <View style={{ gap: 10 }}>
                <Head art="pazar" title={`${farm.name ?? 'Komşu'} · tezgâh`} onClose={() => setShowStall(false)} />
                {coins !== undefined && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Image source={ART.coin.src} style={{ width: 18, height: 18 }} resizeMode="contain" />
                    <GText size={14}>{`Altının: ${coins}`}</GText>
                  </View>
                )}
                {stall === null ? (
                  <Note>Tezgâh yükleniyor…</Note>
                ) : stall.length === 0 ? (
                  <Note>
                    Bu çiftliğin tezgâhında şu an ürün yok. Çiftler ürünlerini kendi çiftliklerindeki pazar tezgâhından “Tezgâhım”
                    sekmesiyle satışa koyar; sen de koyarsan onlar seni ziyaret edince alabilir.
                  </Note>
                ) : (
                  <ScrollView style={{ maxHeight: 330 }} contentContainerStyle={{ gap: 8 }}>
                    {stall.map((l) => {
                      const poor = coins !== undefined && coins < l.price;
                      return (
                        <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <View style={{ width: 50, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                            <SoftTileBg />
                            <StockIcon k={l.key} w={30} h={28} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <GText size={15}>{`${l.n} ${PRODUCT_NAME[l.key] ?? l.key}`}</GText>
                            <Text maxFontSizeMultiplier={1.0} style={{ fontSize: 12, color: MUTED, fontFamily: FONT_BOLD }}>
                              {`${l.price} altın · tanesi ${Math.round((l.price / l.n) * 10) / 10}`}
                            </Text>
                          </View>
                          <Btn
                            kind={poor ? 'soft' : 'green'}
                            label={buying === l.id ? '…' : poor ? 'Altın yetmiyor' : `Al · ${l.price}`}
                            disabled={poor || !!buying || !who}
                            onPress={() => void buy(l)}
                          />
                        </View>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            </SoftPanel>
          </View>
        </View>
      )}
      {!!msg && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, top: insets.top + 64, alignItems: 'center' }}>
          <Text
            maxFontSizeMultiplier={1.0}
            style={{
              backgroundColor: 'rgba(43,29,34,0.94)',
              color: '#fff',
              fontFamily: FONT_BOLD,
              fontSize: 13,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 16,
              overflow: 'hidden',
              textAlign: 'center',
            }}
          >
            {msg}
          </Text>
        </View>
      )}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 10, right: 10, top: insets.top + 6, flexDirection: 'row', alignItems: 'center', gap: 8 }}
      >
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityLabel="Ziyareti bitir"
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(255,255,255,0.92)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="chevron-back" size={22} color={INK} />
        </Pressable>
        <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 }}>
          <Text
            maxFontSizeMultiplier={1.1}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={{ fontFamily: 'DMSans_700Bold', fontSize: 15, color: INK }}
          >
            {title}
          </Text>
          <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: FONT_BODY, fontSize: 11, color: MUTED }}>
            Ziyaret · sürükleyerek gez, tezgâha dokunup alışveriş yap
          </Text>
        </View>
        {!!hostId && !!who && (
          <Pressable
            onPress={() =>
              Alert.alert('Bu çiftliği bildir', 'Çiftliğin adı uygunsuzsa bize bildir; 24 saat içinde inceleriz.', [
                { text: 'Vazgeç', style: 'cancel' },
                ...['Uygunsuz ya da hakaret içeren ad', 'Taciz ya da nefret söylemi', 'Başka bir sebep'].map((reason) => ({
                  text: reason,
                  onPress: () => {
                    reportFarm(hostId, title, who.uid, reason)
                      .then(() => Alert.alert('Teşekkürler', 'Bildirimin bize ulaştı.'))
                      .catch(() => Alert.alert('Gönderilemedi', 'Bağlantını kontrol edip yeniden dene.'));
                  },
                })),
              ])
            }
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Bu çiftliği bildir"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.92)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="flag-outline" size={19} color={INK} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

// Alt panelin kabuğu: bir şey seçiliyken ahşap çerçeveli parşömen, değilken düz (yalnız alt düğmeler).
// Ödül animasyonu: altın artınca (satış, teslim, ödül) ekranın ortasında "+N" rozeti yaylanarak belirir,
// çevresine birkaç altın saçılır, sonra hepsi üstteki altın sayacına doğru süzülüp kaybolur.
function RewardFx({ coins, top }: { coins: number; top: number }) {
  const win = useWindowDimensions();
  const prev = useRef(coins);
  const [gain, setGain] = useState<{ id: number; n: number } | null>(null);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const d = coins - prev.current;
    prev.current = coins;
    if (d <= 0) return;
    setGain({ id: Date.now(), n: d });
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 1250, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => setGain(null));
  }, [coins, v]);
  if (!gain) return null;
  const cx = win.width / 2;
  const cy = win.height * 0.42;
  const toX = 60 - cx; // sayaç solda, üstte
  const toY = top - cy;
  const fly = (dx: number, dy: number, delay: number) => ({
    opacity: v.interpolate({ inputRange: [0, 0.08 + delay, 0.85, 1], outputRange: [0, 1, 1, 0] }),
    transform: [
      { translateX: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, dx, toX] }) },
      { translateY: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, dy, toY] }) },
      { scale: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1, 0.55] }) },
    ],
  });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: cx, top: cy, zIndex: 6000 }}>
      {[
        [-46, -30, 0],
        [40, -42, 0.04],
        [-22, 34, 0.08],
        [52, 22, 0.12],
        [4, -58, 0.16],
      ].map(([dx, dy, dl], k) => (
        <Animated.Image
          key={`${gain.id}-${k}`}
          source={ART.coin.src}
          resizeMode="contain"
          style={[{ position: 'absolute', left: -13, top: -13, width: 26, height: 26 }, fly(dx, dy, dl)]}
        />
      ))}
      <Animated.View
        style={{
          position: 'absolute',
          left: -70,
          top: -18,
          width: 140,
          alignItems: 'center',
          opacity: v.interpolate({ inputRange: [0, 0.1, 0.7, 0.9], outputRange: [0, 1, 1, 0] }),
          transform: [
            { scale: v.interpolate({ inputRange: [0, 0.14, 0.24, 1], outputRange: [0.5, 1.18, 1, 1] }) },
            { translateY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -6, -40] }) },
          ],
        }}
      >
        <StatPill art="coin" text={`+${gain.n.toLocaleString('tr-TR')}`} size={18} />
      </Animated.View>
    </View>
  );
}

// Tecrübe animasyonu: tecrübe artınca seviye çubuğunun hemen altında küçük "+N ★" hapı belirir ve çubuğa doğru yükselip kaybolur.
// Art arda gelen küçük kazançlar (toplu hasat) tek hapta toplanır; ekranın ortasını meşgul etmez.
function XpFx({ xp, top }: { xp: number; top: number }) {
  const prev = useRef(xp);
  const sum = useRef(0);
  const [gain, setGain] = useState(0);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const d = xp - prev.current;
    prev.current = xp;
    if (d <= 0) return;
    sum.current += d;
    setGain(sum.current);
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      sum.current = 0;
      setGain(0);
    });
  }, [xp, v]);
  if (!gain) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 96,
        top,
        zIndex: 6000,
        opacity: v.interpolate({ inputRange: [0, 0.12, 0.75, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [16, 4, -10] }) },
          { scale: v.interpolate({ inputRange: [0, 0.14, 0.26, 1], outputRange: [0.7, 1.12, 1, 0.9] }) },
        ],
      }}
    >
      <StatPill star text={`+${gain.toLocaleString('tr-TR')}`} size={13} />
    </Animated.View>
  );
}

// Pencere kabı (Çiftlik Arayüz Sistemi): açılırken alttan yaylanarak gelir, kapanırken kısa bir süre aşağı süzülür.
// Yüksekliği içeriğe göre belirlenir; içerik ekrana sığmazsa pencere ekran boyunda kalır ve içi kaydırılır
// (güvenli alanlar düşülür: çentik ve alt çubuk içeriği kesmez).
function PanelShell({ on, mid, children }: { on: boolean; mid?: boolean; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const maxH = win.height - insets.top - insets.bottom - 36;
  const enter = useRef(new Animated.Value(0)).current;
  const last = useRef<ReactNode>(null);
  const [ghost, setGhost] = useState<ReactNode>(null);
  const out = useRef(new Animated.Value(0)).current;
  const [fits, setFits] = useState(true);
  const was = useRef(false);
  const wasMid = useRef(false);
  if (on) {
    last.current = children;
    wasMid.current = !!mid;
  }
  useEffect(() => {
    if (on) {
      setGhost(null);
      enter.setValue(0);
      Animated.spring(enter, { toValue: 1, useNativeDriver: true, friction: 9, tension: 90 }).start();
    } else if (was.current && last.current && !wasMid.current) {
      setGhost(last.current);
      out.setValue(0);
      Animated.timing(out, { toValue: 1, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() =>
        setGhost(null),
      );
    }
    was.current = on;
  }, [on, enter, out]);
  if (!on)
    return (
      <View pointerEvents="box-none" style={{ gap: 8 }}>
        {children}
        {ghost && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
              transform: [{ translateY: out.interpolate({ inputRange: [0, 1], outputRange: [0, 40] }) }],
            }}
          >
            <SoftPanel style={{ maxHeight: maxH }}>
              <View style={{ gap: 10, overflow: 'hidden' }}>{ghost}</View>
            </SoftPanel>
          </Animated.View>
        )}
      </View>
    );
  return (
    <Animated.View style={{ opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }] }}>
      <SoftPanel style={{ maxHeight: maxH, padding: 0 }}>
        <ScrollView
          bounces={false}
          scrollEnabled={!fits}
          showsVerticalScrollIndicator={!fits}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 8, padding: 14 }}
          onContentSizeChange={(_w, h) => setFits(h <= maxH - 2)}
        >
          {children}
        </ScrollView>
      </SoftPanel>
    </Animated.View>
  );
}

// Çiftliğin ve köpeğin adı: üstteki ad rozetinden ya da köpeğe dokununca açılır.
function NameCard({
  farmName,
  dogName,
  coupleId,
  open,
  onOpen,
  mute,
  onMute,
  onClose,
  onSave,
}: {
  farmName: string;
  dogName: string;
  coupleId: string;
  open: boolean;
  onOpen: (v: boolean) => void;
  mute: boolean;
  onMute: () => void;
  onClose: () => void;
  onSave: (farm: string, dog: string) => void;
}) {
  const [fn, setFn] = useState(farmName);
  const [dn, setDn] = useState(dogName);
  const [isOpen, setIsOpen] = useState(open);
  const visitors = useVisitors(coupleId, true);
  const badFarm = fn.trim().length > 0 && fn.trim().length < 3;
  const badDog = dn.trim().length > 0 && dn.trim().length < 2;
  const input = {
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#EADFD8',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    fontSize: 16,
    color: INK,
  };
  const label = { fontFamily: FONT_BOLD, color: INK, fontSize: 13 };
  const [vibOff, setVibOff] = useState(hapticsOff());
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'rgba(30,20,10,0.55)',
          alignItems: 'center',
          justifyContent: 'flex-start',
          padding: 20,
          paddingTop: 110,
        }}
      >
        <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: 380 }}>
          <SoftPanel>
            <View style={{ gap: 10 }}>
              <GText size={19} style={{ textAlign: 'center' }}>
                Çiftlik ayarları
              </GText>
              <Text style={label}>Çiftliğin adı</Text>
              <TextInput
                value={fn}
                onChangeText={setFn}
                placeholder="Papatya Çiftliği"
                placeholderTextColor="#B9A27E"
                maxLength={22}
                style={input}
              />
              <Text style={{ color: badFarm ? '#9C4A40' : MUTED, fontFamily: FONT_BODY, fontSize: 12 }}>
                {badFarm ? 'En az 3 harf olmalı.' : 'Pazarda ilanlarınız bu adla görünür; gerçek adınız görünmez.'}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Image source={ART.dog.src} style={{ width: 26, height: 26 * ART.dog.h }} resizeMode="contain" />
                <Text style={label}>Köpeğin adı</Text>
              </View>
              <TextInput
                value={dn}
                onChangeText={setDn}
                placeholder="Karabaş"
                placeholderTextColor="#B9A27E"
                maxLength={14}
                style={input}
              />
              {badDog && <Text style={{ color: '#9C4A40', fontFamily: FONT_BODY, fontSize: 12 }}>En az 2 harf olmalı.</Text>}
              <Pressable
                onPress={() => {
                  setIsOpen(!isOpen);
                  onOpen(!isOpen);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}
              >
                <Ionicons name={isOpen ? 'eye-outline' : 'eye-off-outline'} size={20} color={INK} />
                <View style={{ flex: 1 }}>
                  <Text style={label}>Çiftlik ziyarete açık</Text>
                  <Text style={{ color: MUTED, fontFamily: FONT_BODY, fontSize: 12 }}>
                    Başka çiftler çiftliğinizin görünümünü gezebilir. Altın, depo ve notlarınız görünmez.
                  </Text>
                </View>
                <Text style={{ fontFamily: FONT_BOLD, color: isOpen ? '#4E8E2A' : MUTED }}>{isOpen ? 'Açık' : 'Kapalı'}</Text>
              </Pressable>
              {isOpen && !!visitors?.length && (
                <Text style={{ color: MUTED, fontFamily: FONT_BODY, fontSize: 12 }}>
                  Son uğrayanlar:{' '}
                  {visitors
                    .slice(0, 4)
                    .map((v) => v.name)
                    .join(', ')}
                  {visitors.length > 4 ? ` ve ${visitors.length - 4} çiftlik daha` : ''}
                </Text>
              )}
              <Pressable onPress={onMute} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
                <Ionicons name={mute ? 'volume-mute' : 'volume-medium'} size={20} color={INK} />
                <Text style={[label, { flex: 1 }]}>Oyun sesleri</Text>
                <Text style={{ fontFamily: FONT_BOLD, color: mute ? MUTED : '#4E8E2A' }}>{mute ? 'Kapalı' : 'Açık'}</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setHapticsOff(!vibOff);
                  setVibOff(!vibOff);
                }}
                accessibilityRole="switch"
                accessibilityState={{ checked: !vibOff }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}
              >
                <Ionicons name="phone-portrait-outline" size={20} color={INK} />
                <Text style={[label, { flex: 1 }]}>Titreşim</Text>
                <Text style={{ fontFamily: FONT_BOLD, color: vibOff ? MUTED : '#4E8E2A' }}>{vibOff ? 'Kapalı' : 'Açık'}</Text>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                <Pressable
                  onPress={onClose}
                  style={{ flex: 1, backgroundColor: '#F1E8E2', borderRadius: 14, paddingVertical: 12, alignItems: 'center' }}
                >
                  <Text style={{ fontFamily: FONT_BOLD, color: INK }}>Vazgeç</Text>
                </Pressable>
                <Pressable
                  onPress={() => onSave(fn, dn)}
                  disabled={badFarm || badDog}
                  style={{
                    flex: 1,
                    backgroundColor: '#6DB33F',
                    borderRadius: 14,
                    paddingVertical: 12,
                    alignItems: 'center',
                    opacity: badFarm || badDog ? 0.5 : 1,
                  }}
                >
                  <Text style={{ fontFamily: 'DMSans_700Bold', color: '#fff' }}>Kaydet</Text>
                </Pressable>
              </View>
            </View>
          </SoftPanel>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Seviye ekranı: yeni seviyede açılanlar ve sıradaki seviyede açılacaklar.
function UnlockGrid({ list, dim }: { list: Unlock[]; dim?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', opacity: dim ? 0.75 : 1 }}>
      {list.map((u) => {
        const a = stockArt(u.art) ?? ART[u.art];
        return (
          <View key={u.art + u.name} style={{ width: 76, alignItems: 'center', gap: 3 }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                backgroundColor: '#FBF3E4',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {a ? (
                <Image source={a.src} style={{ width: 42, height: 42 }} resizeMode="contain" />
              ) : (
                <Text style={{ fontFamily: FONT_BODY, fontSize: 28 }}>{u.emoji ?? '✨'}</Text>
              )}
            </View>
            <Text
              maxFontSizeMultiplier={1.1}
              numberOfLines={2}
              style={{ fontSize: 12, fontFamily: FONT_BOLD, color: INK, textAlign: 'center' }}
            >
              {u.name}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function LevelCard({ level, up, xp, onClose }: { level: number; up: boolean; xp: number; onClose: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
  }, [v]);
  const now = up ? unlocksAt(level) : [];
  const nextLvl = nextUnlockLevel(level);
  const next = nextLvl ? unlocksAt(nextLvl) : [];
  const lv = levelOf(xp);
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{ flex: 1, backgroundColor: 'rgba(30,20,10,0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      >
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 380,
            maxHeight: '82%',
            transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
          }}
        >
          <Pressable onPress={() => {}}>
            <SoftPanel>
              <View
                style={{ backgroundColor: up ? '#6DB33F' : '#F1D9A0', borderRadius: 14, paddingVertical: 14, alignItems: 'center', gap: 2 }}
              >
                {up && (
                  <GText light size={15}>
                    Tebrikler, seviye atladınız!
                  </GText>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <LevelBadge level={level} size={58} />
                  <GText size={30} light={up}>{`Seviye ${level}`}</GText>
                </View>
                {!up && (
                  <Text style={{ color: INK, fontFamily: FONT_BOLD, fontSize: 13 }}>
                    Sonraki seviyeye {Math.max(0, lv.to - xp)} tecrübe kaldı
                  </Text>
                )}
              </View>
              <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ paddingTop: 12, gap: 14 }}>
                {up && (
                  <View style={{ gap: 10 }}>
                    <Text style={{ fontFamily: 'DMSans_700Bold', color: INK, fontSize: 15, textAlign: 'center' }}>
                      {now.length ? 'Yeni açılanlar' : 'Bu seviyede yeni bir şey açılmadı'}
                    </Text>
                    {now.length > 0 && <UnlockGrid list={now} />}
                  </View>
                )}
                {nextLvl ? (
                  <View style={{ gap: 10 }}>
                    <Text style={{ fontFamily: FONT_BOLD, color: MUTED, fontSize: 13, textAlign: 'center' }}>
                      Seviye {nextLvl}’de açılacak
                    </Text>
                    <UnlockGrid list={next} dim />
                  </View>
                ) : (
                  <Text style={{ color: MUTED, textAlign: 'center' }}>Açılacak her şeyi açtınız.</Text>
                )}
                <Text style={{ color: MUTED, fontFamily: FONT_BODY, fontSize: 12, textAlign: 'center' }}>
                  Tecrübe; hasat, hayvan ürünü, üretim ve sipariş teslimiyle kazanılır.
                </Text>
                <Pressable
                  onPress={onClose}
                  style={{ backgroundColor: '#6DB33F', borderRadius: 16, paddingVertical: 13, alignItems: 'center' }}
                >
                  <Text style={{ color: '#fff', fontFamily: 'DMSans_700Bold', fontSize: 16 }}>{up ? 'Harika' : 'Tamam'}</Text>
                </Pressable>
              </ScrollView>
            </SoftPanel>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

function Btn({
  label,
  onPress,
  kind = 'green',
  disabled,
  flex,
}: {
  label: string;
  onPress: () => void;
  kind?: 'green' | 'soft' | 'accent';
  disabled?: boolean;
  flex?: boolean;
}) {
  // Yeşil: asıl iş. Kırmızı: ödül ve dikkat. Bej: ikincil işler. Uzun yazılar küçülür.
  return (
    <SoftButton
      kind={kind === 'green' ? 'green' : kind === 'accent' ? 'wood' : 'soft'}
      label={label}
      onPress={onPress}
      disabled={disabled}
      height={42}
      size={label.length > 34 ? 13 : 15}
      style={{ flex: flex ? 1 : undefined }}
    />
  );
}

// Karenin yanında açılan balon. Tohumlar ve aletler buradan tarlaların üstüne sürüklenir; dokunulursa yalnızca bu kareye uygulanır.
function ToolPop({
  farm,
  i,
  kind,
  now,
  level,
  onAct,
  toolAct,
  onMore,
}: {
  farm: Farm;
  i: number;
  kind: 'seed' | 'orak' | 'kova' | 'info';
  now: number;
  level: number;
  onAct: (a: Action) => void;
  toolAct: (tool: 'orak' | 'kova', i: number) => Action | null;
  onMore: () => void;
}) {
  const t = farm.tiles[i];
  const crop = t?.k === 'crop' ? t : null;
  const box = {
    backgroundColor: '#FBF5E8',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#EADBBB',
    padding: 8,
    gap: 6,
    shadowColor: '#3A2A10',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
  } as const;
  const more = (
    <Pressable onPress={onMore} hitSlop={8} accessibilityLabel="Ayrıntılar" style={{ padding: 2 }}>
      <Ionicons name="ellipsis-horizontal-circle" size={22} color={SOFT_MUTED} />
    </Pressable>
  );
  // Büyüme bilgisi: ad, ilerleme çubuğu, kalan süre.
  const info = crop && (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text
          maxFontSizeMultiplier={1.0}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          style={{ flex: 1, fontFamily: 'DMSans_700Bold', fontSize: 14, color: INK }}
        >
          {CROPS[crop.crop].name}
        </Text>
        <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 12, color: cropReady(crop, now) ? '#5A6A36' : MUTED }}>
          {cropReady(crop, now) ? 'hazır' : timeLeft(crop.ready - now)}
        </Text>
        {more}
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: '#E9D9B8', overflow: 'hidden' }}>
        <View
          style={{
            width: `${Math.round(Math.min(1, Math.max(0.04, (now - crop.at) / Math.max(1, crop.ready - crop.at))) * 100)}%`,
            height: '100%',
            backgroundColor: '#5DAA2E',
          }}
        />
      </View>
    </View>
  );
  if (kind === 'info') return <View style={box}>{info}</View>;
  if (kind === 'orak' || kind === 'kova') {
    const act = toolAct(kind, i);
    const art = kind === 'orak' ? 'orak' : 'can';
    return (
      <View style={box}>
        {info}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <SeedChip dir="any" item={{ a: { a: 'harvest', i: -1 }, art, cost: 0, tool: kind }}>
            <Pressable
              onPress={() => act && onAct(act)}
              style={({ pressed }) => ({
                width: 62,
                height: 62,
                borderRadius: 31,
                backgroundColor: kind === 'orak' ? '#F6D58E' : '#CFE8F7',
                borderWidth: 2.5,
                borderColor: pressed ? GREEN : '#EADBBB',
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              {ART[art] ? (
                <Image source={iconArt(art).src} style={{ width: 42, height: 42 }} resizeMode="contain" />
              ) : (
                <Ionicons name={kind === 'orak' ? 'cut' : 'water'} size={30} color="#7A4A1C" />
              )}
            </Pressable>
          </SeedChip>
          <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, fontFamily: FONT_BODY, fontSize: 12, lineHeight: 16, color: MUTED }}>
            {kind === 'orak'
              ? 'Orağı sürükle, hazır olanların üstünden geçir. Dokunursan yalnızca burası toplanır.'
              : 'Kovayı sürükle, susuz ekinlerin üstünden geçir. Dokunursan yalnızca burası sulanır.'}
          </Text>
        </View>
      </View>
    );
  }
  // Tohumlar: seviyesi açılmış ekinler; altın yetmeyenler soluk.
  const seeds = (Object.keys(CROPS) as CropId[]).filter((k) => CROPS[k].lvl <= level);
  return (
    <View style={box}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}>
          Tohumu sürükle, tarlaların üstünden geçir
        </Text>
        {more}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {seeds.map((k) => {
          const c = CROPS[k];
          const off = farm.coins < c.cost;
          return (
            <SeedChip key={k} dir="any" item={off ? null : { a: { a: 'plant', i, crop: k }, art: k, cost: c.cost }}>
              <Pressable
                disabled={off}
                onPress={() => onAct({ a: 'plant', i, crop: k })}
                accessibilityLabel={c.name}
                style={({ pressed }) => ({
                  width: 54,
                  paddingVertical: 4,
                  borderRadius: 12,
                  borderWidth: 1.5,
                  borderColor: pressed ? GREEN : '#E5C99B',
                  backgroundColor: '#FFFDF6',
                  alignItems: 'center',
                  opacity: off ? 0.4 : 1,
                })}
              >
                {ART[k] && <Image source={iconArt(k).src} style={{ width: 38, height: 32 }} resizeMode="contain" />}
                <Text
                  maxFontSizeMultiplier={1.0}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  style={{ fontFamily: FONT_BOLD, fontSize: 12, color: INK }}
                >
                  {c.name}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                  <Image source={ART.coin.src} style={{ width: 10, height: 10 }} resizeMode="contain" />
                  <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: 'DMSans_700Bold', fontSize: 12, color: '#7A5A00' }}>
                    {c.cost}
                  </Text>
                </View>
              </Pressable>
            </SeedChip>
          );
        })}
      </View>
    </View>
  );
}

// Kenar düğmesi: krem zeminli, ahşap çerçeveli yuvarlak düğme; adı altında yazar.
function Edge({
  icon,
  art,
  label,
  badge,
  accent,
  big,
  onPress,
}: {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  art?: string;
  label: string;
  badge?: number;
  accent?: boolean;
  big?: boolean;
  onPress: () => void;
}) {
  const d = big ? 62 : 52;
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={4} style={{ alignItems: 'center', width: 76 }}>
      {({ pressed }) => (
        <>
          <View
            style={{
              width: d,
              height: d,
              borderRadius: d / 2,
              backgroundColor: accent ? '#B5625A' : '#FFFFFF',
              borderWidth: 3,
              borderColor: accent ? '#FFFFFF' : '#EADBBB',
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: pressed ? 0.93 : 1 }],
              shadowColor: '#3A2A10',
              shadowOpacity: 0.3,
              shadowRadius: 5,
              shadowOffset: { width: 0, height: 3 },
              elevation: 5,
            }}
          >
            {art && ART[art] ? (
              <Image source={iconArt(art).src} style={{ width: d * 0.6, height: d * 0.56 }} resizeMode="contain" />
            ) : (
              <Ionicons name={icon ?? 'ellipse'} size={d * 0.46} color={accent ? '#fff' : '#7A4A1C'} />
            )}
            {!!badge && (
              <View
                style={{
                  position: 'absolute',
                  top: -6,
                  right: -6,
                  minWidth: 22,
                  height: 22,
                  borderRadius: 11,
                  paddingHorizontal: 5,
                  backgroundColor: accent ? '#FFD23F' : '#B5625A',
                  borderWidth: 2,
                  borderColor: '#fff',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  maxFontSizeMultiplier={1.0}
                  style={{ fontFamily: 'DMSans_700Bold', fontSize: 12, color: accent ? '#5A3E00' : '#fff' }}
                >
                  {badge}
                </Text>
              </View>
            )}
          </View>
          <Text
            maxFontSizeMultiplier={1.0}
            numberOfLines={2}
            style={{
              marginTop: 3,
              fontFamily: 'DMSans_700Bold',
              fontSize: 12,
              lineHeight: 13,
              color: '#fff',
              textAlign: 'center',
              textShadowColor: 'rgba(30,50,25,0.9)',
              textShadowRadius: 3,
              textShadowOffset: { width: 0, height: 1 },
            }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

function Head({ art, title, onClose }: { art?: string; title: string; onClose: () => void }) {
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: SOFT_LINE }}
    >
      {art && ART[art] && <Image source={iconArt(art).src} style={{ width: 44, height: 44 }} resizeMode="contain" />}
      <GText size={21} color={SOFT_INK} style={{ flex: 1 }} lines={2}>
        {title}
      </GText>
      <SoftClose onPress={onClose} />
    </View>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, color: SOFT_MUTED, fontSize: 14, lineHeight: 20 }}>
      {children}
    </Text>
  );
}

type Item = {
  id: string;
  wall?: WallKind;
  flowers?: boolean;
  art: string;
  name: string;
  cost: number;
  lvl: number;
  sub: string;
  a: Action;
};
// Sürükle-bırak: listedeki şey çekilince parmağı izler. Tohum ve çit geçtiği her uygun kareye konur;
// bina, ağaç, atölye ve süs bırakıldığı kareye, hayvan bırakıldığı (ya da boş yeri olan) binaya gider.
// tool: tohum yerine alet sürükleniyorsa (orak: hazır olan her şeyi toplar; kova: partnerin susuz ekinini sular).
type DragItem = { a: Action; art: string; cost: number; tool?: 'orak' | 'kova' };
type SeedDragApi = { start: (it: DragItem, px: number, py: number) => void; move: (px: number, py: number) => void; end: () => void };
const SeedDrag = createContext<RefObject<SeedDragApi | null> | null>(null);
const DRAGGABLE = ['plant', 'build', 'tree', 'decor', 'adopt'];

// dir: liste yatay kayıyorsa yukarı, dikey kayıyorsa sağa çekiş sürüklemeyi başlatır (kaydırmayla karışmasın).
function SeedChip({
  item,
  dir,
  children,
  onStart,
}: {
  item: DragItem | null;
  dir: 'up' | 'right' | 'any';
  children: ReactNode;
  onStart?: () => void;
}) {
  const startRef = useRef(onStart);
  startRef.current = onStart;
  const api = useContext(SeedDrag);
  const ref = useRef(item);
  ref.current = item;
  // Sürükleme sürerken bu parça ekrandan kalkarsa (liste değişirse) parmak olayı kaybolur; sürükleme açık kalmasın.
  const active = useRef(false);
  useEffect(
    () => () => {
      if (active.current) api?.current?.end();
    },
    [api],
  );
  const pr = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_e, g) =>
          !!ref.current &&
          !!api?.current &&
          (dir === 'any'
            ? Math.hypot(g.dx, g.dy) > 8
            : dir === 'up'
              ? g.dy < -10 && Math.abs(g.dy) > Math.abs(g.dx)
              : g.dx > 10 && Math.abs(g.dx) > Math.abs(g.dy)),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          active.current = true;
          startRef.current?.();
          api?.current?.start(ref.current!, e.nativeEvent.pageX, e.nativeEvent.pageY);
        },
        onPanResponderMove: (e) => api?.current?.move(e.nativeEvent.pageX, e.nativeEvent.pageY),
        onPanResponderRelease: () => {
          active.current = false;
          api?.current?.end();
        },
        onPanResponderTerminate: () => {
          active.current = false;
          api?.current?.end();
        },
      }),
    [api, dir],
  );
  return <View {...pr.panHandlers}>{children}</View>;
}
const dragOf = (it: Item, off: boolean): DragItem | null =>
  !off && DRAGGABLE.includes(it.a.a) ? { a: it.a, art: it.art, cost: it.cost } : null;

function Items({ list, level, coins, onPick }: { list: Item[]; level: number; coins: number; onPick: (a: Action) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {list.map((it) => {
        const off = level < it.lvl || coins < it.cost;
        return (
          <SeedChip key={it.id} dir="up" item={dragOf(it, off)}>
            <Pressable
              disabled={off}
              onPress={() => onPick(it.a)}
              style={({ pressed }) => ({
                width: 86,
                paddingVertical: 6,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: pressed ? G.gold : G.line,
                backgroundColor: G.white,
                alignItems: 'center',
                opacity: off ? 0.4 : 1,
              })}
            >
              {it.wall ? (
                <View style={{ height: 44, justifyContent: 'center' }}>
                  <Wall kind={it.wall} mask={0} scale={0.62} flowers={it.flowers} />
                </View>
              ) : (
                <Image source={iconArt(it.art).src} style={{ width: 54, height: 44 }} resizeMode="contain" />
              )}
              <Text
                maxFontSizeMultiplier={1.0}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{ fontFamily: FONT_BOLD, fontSize: 12, color: INK }}
              >
                {it.name}
              </Text>
              <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: 'DMSans_700Bold', fontSize: 12, color: '#7A5A00' }}>
                {level < it.lvl ? `Seviye ${it.lvl}` : `${it.cost} altın`}
              </Text>
              <Text
                maxFontSizeMultiplier={1.0}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}
              >
                {it.sub}
              </Text>
            </Pressable>
          </SeedChip>
        );
      })}
    </ScrollView>
  );
}

function ago(ms: number) {
  const m = Math.floor(ms / MIN);
  if (m < 1) return 'şimdi';
  if (m < 60) return `${m} dk`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} sa` : `${Math.floor(h / 24)} gün`;
}

// Hediye sepeti tezgâhı: ev ile ahır arasındaki yol karesinde durur; dokununca sepet hazırlanır / gelen sepet açılır.

// Depo doluluğu, büyütme ve koleksiyon (koleksiyon ızgarası açılır kapanır).
function DepotBar({ farm, onUp, onClaim }: { farm: Farm; onUp: () => void; onClaim: () => void }) {
  const [open, setOpen] = useState(false);
  const used = depotUsed(farm);
  const cap = depotCap(farm);
  const cost = depotUpCost(farm);
  const col = collectionOf(farm);
  const full = used >= cap;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 13, color: full ? '#9C4A40' : SOFT_MUTED }}>
            {used.toLocaleString('tr-TR')} / {cap.toLocaleString('tr-TR')} · %{Math.min(100, Math.round((used / cap) * 100))}
            {full ? ' dolu' : ' dolu'}
          </Text>
          <SoftBar value={used / cap} color={full ? '#B5625A' : undefined} style={{ alignSelf: 'stretch' }} />
        </View>
        <SoftButton
          kind={farm.coins >= cost ? 'green' : 'soft'}
          label={`Büyüt · ${cost.toLocaleString('tr-TR')}`}
          icon={<Image source={ART.coin.src} style={{ width: 16, height: 16 }} resizeMode="contain" />}
          height={36}
          size={14}
          onPress={onUp}
        />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable onPress={() => setOpen(!open)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, fontFamily: FONT_BOLD, fontSize: 13, color: SOFT_MUTED }}>
            Koleksiyon {col.have}/{col.total} ·{' '}
            {col.claimable > 0 ? 'ödül hazır' : `${col.nextAt} üründe ${col.nextCoins.toLocaleString('tr-TR')} altın`}
          </Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={15} color={SOFT_MUTED} />
        </Pressable>
        {col.claimable > 0 && (
          <SoftButton
            kind="red"
            label={`Ödülü al · ${col.nextCoins.toLocaleString('tr-TR')}`}
            icon={<Image source={ART.coin.src} style={{ width: 16, height: 16 }} resizeMode="contain" />}
            height={36}
            size={14}
            onPress={onClaim}
          />
        )}
      </View>
      {open && (
        <ScrollView style={{ maxHeight: 150 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {COLLECTION.map((k) => {
            const has = col.seen.has(k);
            return (
              <View
                key={k}
                style={{
                  width: 54,
                  alignItems: 'center',
                  gap: 2,
                  padding: 4,
                  borderRadius: 10,
                  backgroundColor: has ? '#FBF3E4' : '#EFEAE2',
                  opacity: has ? 1 : 0.55,
                }}
              >
                {has ? <StockIcon k={k} w={26} h={26} /> : <Ionicons name="help" size={22} color={MUTED} />}
                <Text
                  maxFontSizeMultiplier={1.0}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  style={{ fontSize: 12, fontFamily: FONT_BOLD, color: INK }}
                >
                  {has ? (PRODUCT_NAME[k] ?? k) : '?'}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

// Depodaki bir ürünün simgesi: görseli varsa görsel, yoksa (mutfak ürünleri) emoji.
// Depodaki ürünler: birine dokununca yalnızca o ürün, seçilen adet kadar satılır (malzemeler elde kalsın).
const DEPOT_FRUIT = new Set<string>(Object.keys(TREES)); // meyveler depoda ağacın anahtarıyla durur
function DepotItems({ items, onSell }: { items: [string, number][]; onSell: (key: string, n: number) => void }) {
  const [pick, setPick] = useState<{ key: string; n: number } | null>(null);
  const have = pick ? (items.find(([k]) => k === pick.key)?.[1] ?? 0) : 0;
  const n = pick ? Math.min(pick.n, have) : 0;
  const step = (d: number) => pick && setPick({ key: pick.key, n: Math.min(have, Math.max(1, n + d)) });
  const round = (icon: 'remove' | 'add', d: number) => (
    <Pressable
      onPress={() => step(d)}
      onLongPress={() => step(d * 10)}
      hitSlop={6}
      style={{
        width: 36,
        height: 36,
        borderRadius: 11,
        backgroundColor: G.white,
        borderWidth: 1,
        borderColor: G.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={18} color={SOFT_INK} />
    </Pressable>
  );
  // Arama: ürün çoğalınca aranan şey adıyla bulunur (büyük/küçük harf ve Türkçe harf farkı gözetilmez).
  const [q, setQ] = useState('');
  const fold = (v: string) =>
    v
      .toLocaleLowerCase('tr')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ı/g, 'i');
  const found = q.trim() ? items.filter(([k]) => fold(PRODUCT_NAME[k] ?? k).includes(fold(q.trim()))) : items;
  // Kategoriler: ekin (tarla ve ağaç ürünleri), çiftlik (hayvan ürünleri ve diğerleri), mutfak (atölyelerde yapılanlar).
  const [cat, setCat] = useState<'hepsi' | 'ekin' | 'ciftlik' | 'mutfak'>('hepsi');
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const catOf = (k: string) => (k in RECIPES ? 'mutfak' : k in CROPS || DEPOT_FRUIT.has(k) ? 'ekin' : 'ciftlik');
  const shown = cat === 'hepsi' ? found : found.filter(([k]) => catOf(k) === cat);
  const groups = (
    [
      ['ekin', 'Ekinler'],
      ['ciftlik', 'Çiftlik ürünleri'],
      ['mutfak', 'Mutfak'],
    ] as const
  )
    .map(([id, title]) => ({ id, title, list: shown.filter(([k]) => catOf(k) === id) }))
    .filter((g) => g.list.length > 0);
  return (
    <>
      {items.length > 8 && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            height: 36,
            borderRadius: 18,
            paddingHorizontal: 12,
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: SOFT_LINE,
          }}
        >
          <Ionicons name="search" size={16} color={SOFT_MUTED} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Depoda ara"
            placeholderTextColor={SOFT_MUTED}
            autoCorrect={false}
            returnKeyType="search"
            style={{ flex: 1, paddingVertical: 0, fontFamily: FONT_BODY, fontSize: 14, color: SOFT_INK }}
          />
          {!!q && (
            <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Aramayı temizle">
              <Ionicons name="close-circle" size={18} color={SOFT_MUTED} />
            </Pressable>
          )}
        </View>
      )}
      {/* Kategori sekmeleri */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
        {(
          [
            ['hepsi', 'Hepsi'],
            ['ekin', 'Ekin'],
            ['ciftlik', 'Çiftlik'],
            ['mutfak', 'Mutfak'],
          ] as const
        ).map(([id, text]) => (
          <Pressable
            key={id}
            onPress={() => setCat(id)}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="button"
            accessibilityState={{ selected: cat === id }}
            style={{
              height: 34,
              paddingHorizontal: 14,
              borderRadius: 17,
              justifyContent: 'center',
              backgroundColor: cat === id ? G.olive : 'transparent',
              borderWidth: 1,
              borderColor: cat === id ? G.oliveDark : G.line,
            }}
          >
            <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: GAME_FONT, fontSize: 13, color: cat === id ? '#FCF8EA' : SOFT_MUTED }}>
              {text}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {/* Raflar: her kategori kendi rafında; ürün rafın üstünde, adedi altındaki hapta. Liste kayar, satış çubuğu altta sabit kalır. */}
      <ScrollView
        style={{ maxHeight: Math.max(190, win.height - insets.top - insets.bottom - 400), flexGrow: 0 }}
        contentContainerStyle={{ paddingBottom: 4 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {shown.length === 0 && (
          <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 13, color: SOFT_MUTED, paddingVertical: 14 }}>
            {q.trim() ? 'Depoda bu adla bir ürün yok.' : 'Bu rafta henüz ürün yok.'}
          </Text>
        )}
        {groups.map((g) => {
          const rows: [string, number][][] = [];
          for (let k = 0; k < g.list.length; k += 5) rows.push(g.list.slice(k, k + 5));
          return (
            <View key={g.id}>
              {cat === 'hepsi' && <Label style={{ marginTop: 8, marginLeft: 2 }}>{g.title}</Label>}
              {rows.map((r, rk) => (
                <View key={rk} style={{ marginTop: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                    {r.map(([k, v]) => {
                      const on = pick?.key === k;
                      return (
                        <Pressable
                          key={k}
                          onPress={() => setPick(on ? null : { key: k, n: 1 })}
                          accessibilityRole="button"
                          accessibilityLabel={`${PRODUCT_NAME[k] ?? k}, ${v} adet`}
                          accessibilityState={{ selected: on }}
                          style={({ pressed }) => ({
                            width: '20%',
                            alignItems: 'center',
                            transform: [{ scale: pressed ? 0.95 : on ? 1.06 : 1 }],
                          })}
                        >
                          <View
                            style={{
                              borderRadius: 14,
                              padding: 2,
                              borderWidth: 1.5,
                              borderColor: on ? G.gold : 'transparent',
                              backgroundColor: on ? '#FFF7DC' : 'transparent',
                              shadowColor: '#C9A24B',
                              shadowOpacity: on ? 0.5 : 0,
                              shadowRadius: 8,
                              shadowOffset: { width: 0, height: 0 },
                            }}
                          >
                            <View
                              pointerEvents="none"
                              style={{
                                position: 'absolute',
                                alignSelf: 'center',
                                bottom: 3,
                                width: 32,
                                height: 7,
                                borderRadius: 4,
                                backgroundColor: 'rgba(70,45,20,0.18)',
                              }}
                            />
                            <StockIcon k={k} w={52} h={50} />
                          </View>
                          <StatPill text={`×${v > 9999 ? '9999+' : v.toLocaleString('tr-TR')}`} size={12.5} style={{ marginTop: -6 }} />
                        </Pressable>
                      );
                    })}
                  </View>
                  <Shelf style={{ marginTop: -20, marginBottom: 10, zIndex: -1 }} />
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
      {pick && have > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginHorizontal: -14,
            marginBottom: -4,
            paddingHorizontal: 12,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: G.goldLine,
          }}
        >
          <StockIcon k={pick.key} w={40} h={40} />
          <View style={{ flex: 1 }}>
            <GText size={15} lines={1}>
              {PRODUCT_NAME[pick.key] ?? pick.key}
            </GText>
            <Text
              maxFontSizeMultiplier={1.0}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={{ fontFamily: FONT_BODY, fontSize: 12, color: SOFT_MUTED }}
            >
              {`depoda ${have.toLocaleString('tr-TR')} · tanesi ${PRICE[pick.key] ?? 0}`}
            </Text>
          </View>
          {round('remove', -1)}
          <Text
            maxFontSizeMultiplier={1.0}
            style={{ minWidth: 24, textAlign: 'center', fontFamily: 'DMSans_700Bold', fontSize: 16, color: INK }}
          >
            {n}
          </Text>
          {round('add', 1)}
          <SoftButton
            label={`Sat · ${((PRICE[pick.key] ?? 0) * n).toLocaleString('tr-TR')}`}
            icon={<Image source={ART.coin.src} style={{ width: 15, height: 15 }} resizeMode="contain" />}
            onPress={() => onSell(pick.key, n)}
          />
        </View>
      ) : null}
    </>
  );
}

function StockIcon({ k, w, h }: { k: string; w: number; h: number }) {
  const a = stockArt(k);
  if (a) return <Image source={a.src} style={{ width: w, height: h }} resizeMode="contain" />;
  return (
    <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: Math.round(h * 0.72), lineHeight: h, height: h }}>
      {STOCK_EMOJI[k] ?? '📦'}
    </Text>
  );
}

function Sheet(p: SheetProps) {
  const { farm, sel, now } = p;
  const level = levelOf(xpOf(farm)).level;

  if (p.showShop) return null; // dükkân yandan açılan ayrı bir paneldir
  if (p.showOrders === 'ws') return <Workshops farm={farm} now={now} onClose={p.onClose} onPick={p.onWorkshop} />;
  if (p.showOrders === 'fest')
    return (
      <FestPanel
        farm={farm}
        now={now}
        uid={p.uid}
        partnerName={p.partnerName}
        together={p.together}
        snow={p.snow}
        onSnow={p.onSnow}
        onOpen={() => p.onStay({ a: 'festBox', i: 0, tog: p.together })}
        onClose={p.onClose}
      />
    );
  if (p.showOrders === 'album')
    return (
      <AlbumPanel
        farm={farm}
        onBadge={(fam) => p.onStay({ a: 'badge', i: 0, fam })}
        onMaster={(key) => p.onStay({ a: 'master', i: 0, key })}
        onClose={p.onClose}
      />
    );
  if (p.showOrders)
    return (
      <Orders
        farm={farm}
        now={now}
        uid={p.uid}
        partnerName={p.partnerName}
        onClose={p.onClose}
        onDeliver={p.onDeliver}
        onSkip={(id) => p.onStay({ a: 'skipOrder', i: 0, order: id })}
        onBig={() => p.onStay({ a: 'bigGive', i: 0 })}
        onGo={p.onWorkshop}
      />
    );
  const GIFT_TILE = giftTile(farm);
  const NOTE_TILE = noteTile(farm);
  // Düzenleme modunda taşınabilir her şeye (tarla, patika, ev, depo, tezgâh, ağaç, bina, süs, hayvan) dokununca aynı küçük panel açılır:
  // Döndür · Taşı · (süsse) Depoya kaldır. Basılı tutup sürükleyerek de taşınır.
  const et: Tile | undefined = sel !== null && sel >= 0 ? farm.tiles[sel] : undefined;
  if (
    p.editMode &&
    sel !== null &&
    et &&
    (sel === GIFT_TILE || ['decor', 'tree', 'building', 'animal', 'soil', 'crop', 'path', 'fixed'].includes(et.k))
  ) {
    const i = sel;
    const t = et;
    const gift = i === GIFT_TILE;
    const item = t.k === 'decor' || t.k === 'tree' || t.k === 'building' || t.k === 'animal';
    const def =
      t.k === 'decor'
        ? DECOR[t.item]
        : t.k === 'tree'
          ? TREES[t.item]
          : t.k === 'animal'
            ? ANIMALS[t.item]
            : t.k === 'building'
              ? BUILDINGS[t.item]
              : null;
    const nm = gift
      ? 'Sepet tezgâhı'
      : def
        ? def.name
        : t.k === 'fixed'
          ? t.item === 'house'
            ? 'Ev'
            : 'Depo'
          : t.k === 'path'
            ? 'Patika'
            : t.k === 'crop'
              ? `Tarla · ${CROPS[t.crop].name}`
              : 'Boş tarla';
    const back = def ? Math.floor(def.cost / 2) : 0;
    const wall = t.k === 'decor' && !!DECOR[t.item].wall;
    const turns = gift || t.k === 'fixed' || ((t.k === 'decor' || t.k === 'tree' || t.k === 'building') && !wall);
    return (
      <>
        <Head title={nm} onClose={p.onClose} />
        {turns &&
          (() => {
            // Pencere çiftliği örttüğü için dönüşün sonucu burada görünür: nesnenin şu anki yönü.
            const key = gift
              ? 'sepet'
              : t.k === 'fixed'
                ? t.item
                : t.k === 'decor'
                  ? DECOR[t.item].sp
                  : t.k === 'tree'
                    ? ART[t.item]
                      ? t.item
                      : 'tree'
                    : t.k === 'building'
                      ? t.item
                      : '';
            const a = ART[key];
            if (!a) return null;
            const fl = gift ? !!farm.ff?.gift : t.k === 'fixed' ? !!farm.ff?.[t.item] : 'fl' in t && !!t.fl;
            const skin = (FEST_LIVE && FEST_SKIN[key]) || (LOOK ? SEASON_SKIN[LOOK]?.[key] : undefined) || a.src;
            const ph = Math.min(120, 110 * a.h);
            return (
              <Pressable
                onPress={() => p.onStay({ a: 'flip', i })}
                accessibilityRole="button"
                accessibilityLabel="Döndür"
                style={{
                  alignItems: 'center',
                  backgroundColor: G.white,
                  borderWidth: 1,
                  borderColor: G.line,
                  borderRadius: 14,
                  padding: 8,
                  gap: 2,
                }}
              >
                <Image source={skin} style={{ width: ph / a.h, height: ph, transform: [{ scaleX: fl ? -1 : 1 }] }} resizeMode="contain" />
                <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}>
                  Çiftlikte böyle duruyor · {fl ? 'çevrilmiş' : 'ilk yönü'}
                </Text>
              </Pressable>
            );
          })()}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {turns && <Btn flex kind="soft" label="Döndür" onPress={() => p.onStay({ a: 'flip', i })} />}
          <Btn
            flex
            kind="soft"
            label="Taşı"
            onPress={() =>
              p.onPlace(
                t.k === 'fixed' ? { a: 'moveBarn', ...(t.item === 'house' ? { what: 'house' as const } : {}) } : { a: 'move', from: i },
              )
            }
          />
        </View>
        {!turns && !item && <Note>Tarla ve patika kare olduğu için dönmez; yalnız taşınır.</Note>}
        {wall && <Note>Çitler komşularına göre kendiliğinden döner.</Note>}
        {(t.k === 'decor' || boxable(farm, i)) && i !== NOTE_TILE && (
          <Btn label="Depoya kaldır · sonra parasız geri koyarsın" onPress={() => p.onAct({ a: 'store', i })} />
        )}
        {wall &&
          (() => {
            const nAll = farm.tiles.filter((x) => x.k === 'decor' && DECOR[x.item].wall).length;
            return nAll > 1 ? (
              <Btn
                kind="soft"
                label={`Bütün çitleri depoya al (${nAll} parça)`}
                onPress={() =>
                  Alert.alert(
                    'Çitleri depoya al',
                    `${nAll} çit ve duvar parçası depoya alınsın mı? Silinmez; depodan parasız geri koyarsın.`,
                    [
                      { text: 'Vazgeç', style: 'cancel' },
                      { text: 'Depoya al', onPress: () => p.onAct({ a: 'storeWalls', i }) },
                    ],
                  )
                }
              />
            ) : null;
          })()}
        {item && !gift && i !== NOTE_TILE && !(t.k === 'decor' && DECOR[t.item].fest) && (
          <Btn
            kind="soft"
            label={`${t.k === 'animal' ? 'Sat' : t.k === 'tree' ? 'Kes' : 'Kaldır'} (+${back} altın)`}
            onPress={() =>
              Alert.alert(nm, `${nm} kaldırılsın mı? ${back} altın geri gelir; bu geri alınmaz.`, [
                { text: 'Vazgeç', style: 'cancel' },
                { text: 'Kaldır', style: 'destructive', onPress: () => p.onAct({ a: 'remove', i }) },
              ])
            }
          />
        )}
        {!gift && (t.k === 'soil' || t.k === 'path') && (
          <Btn kind="soft" label="Kaldır, çimene çevir" onPress={() => p.onAct({ a: 'remove', i })} />
        )}
        {t.k === 'crop' && (
          <Btn
            kind="soft"
            label="Ekini sök, çimene çevir (ekin kaybolur)"
            onPress={() =>
              Alert.alert('Tarlayı kaldır', 'Ekin kaybolur ve tarla çimene döner; bu geri alınmaz.', [
                { text: 'Vazgeç', style: 'cancel' },
                { text: 'Sök', style: 'destructive', onPress: () => p.onAct({ a: 'remove', i }) },
              ])
            }
          />
        )}
      </>
    );
  }
  if (sel === GIFT_TILE)
    return (
      <>
        <Head art="sepet" title="Hediye sepeti" onClose={p.onClose} />
        <Baskets
          farm={farm}
          now={now}
          uid={p.uid}
          partnerName={p.partnerName}
          onGift={(basket, msg) => p.onAct({ a: 'gift', i: GIFT_TILE, basket, msg })}
          onOpen={(gift) => p.onAct({ a: 'openGift', i: GIFT_TILE, gift })}
        />
        <Btn kind="soft" label="Tezgâhı taşı · sonra boş bir çimene dokun" onPress={() => p.onPlace({ a: 'move', from: GIFT_TILE })} />
      </>
    );
  if (sel === NOTE_TILE)
    return (
      <>
        <NoteTree farm={farm} now={now} uid={p.uid} partnerName={p.partnerName} onClose={p.onClose} onNote={p.onNote} />
        <Btn kind="soft" label="Not Ağacı’nı taşı · sonra boş bir çimene dokun" onPress={() => p.onPlace({ a: 'move', from: NOTE_TILE })} />
      </>
    );

  if (p.showLog)
    return (
      <>
        <Head title="Bahçe günlüğü" onClose={p.onClose} />
        <ScrollView style={{ maxHeight: 160 }}>
          {farm.log.length === 0 && <Note>Henüz bir şey olmadı. İlk tohumu ekin!</Note>}
          {farm.log.map((l, k) => (
            <View key={k} style={{ flexDirection: 'row', gap: 8, paddingVertical: 2 }}>
              <Text maxFontSizeMultiplier={1.0} style={{ width: 46, color: MUTED, fontFamily: FONT_BODY, fontSize: 12 }}>
                {ago(now - l.at)}
              </Text>
              <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, color: INK, fontFamily: FONT_BODY, fontSize: 13 }}>
                {l.text}
              </Text>
            </View>
          ))}
        </ScrollView>
      </>
    );

  if (sel === null) {
    const n = stockCount(farm);
    const big = bigReady(farm, now).length;
    const weekend = isWeekend(now);
    const small = p.ready - big;
    const kitchenReady = stationJobs(farm, 'mutfak').filter((j) => j.ready <= now).length;
    // Atölyeler: hazır ürünü olan öne alınır; düğme onu açar.
    const shops = farm.tiles
      .map((x, k) => (x.k === 'decor' && DECOR[x.item].station ? k : -1))
      .filter((k) => k >= 0)
      .map((k) => ({
        k,
        ready: stationJobs(farm, (farm.tiles[k] as { item: string }).item as Station).filter((j) => j.ready <= now).length,
      }));
    const shopReady = shops.reduce((a, b) => a + b.ready, 0);
    const shopTile = (shops.find((x) => x.ready > 0) ?? shops[0])?.k ?? -1;
    const deliverable = farm.orders.filter((o) => o.openAt <= now && canGive(farm, o) > 0).length;
    // Yalnız iş varsa kısa bir balon; altta oyun düğmeleri. Zemin yok, çiftlik görünür kalır.
    const gift = (farm.gifts ?? []).find((g) => g.from !== p.uid);
    const hungryAll = farm.tiles.reduce(
      (a, x) => a + (x.k === 'building' ? x.res.filter((r) => needsFeed(r.id) && r.fed === null).length : 0),
      0,
    );
    const boxed = (farm.box ?? []).length; // depoda bekleyen tarla, bina, ağaç…: yerde değilken hasat ve bakım yapılamaz
    const hint = boxed
      ? `Depoda ${boxed} parça bekliyor · Düzenle’ye dokun, alttaki satırdan geri koy`
      : gift
        ? `${p.partnerName} sana ${BASKETS[gift.kind].name.toLocaleLowerCase('tr-TR')} gönderdi ${BASKETS[gift.kind].emoji}`
        : big
          ? `${big} büyük ürün hazır · hasat günüyle ortak hasat 🌾`
          : p.thirsty
            ? `${p.partnerName}’in ${p.thirsty} ürünü susuz 💧`
            : farm.harvests < 20
              ? 'Depoya, posta kutusuna, pazar tezgâhına ya da atölyeye dokun: hepsi oradan açılır'
              : '';
    // Alt menü: Dükkan, Depo, Düzenle, Görevler, Harita. Üstünde toplu sulama/toplama hapları ve (varsa) kısa ipucu.
    const items: { key: string; label: string; icon: keyof typeof Ionicons.glyphMap; on?: boolean; n?: number; onPress: () => void }[] = [
      { key: 'shop', label: 'Dükkan', icon: 'storefront', onPress: p.onShop },
      { key: 'depot', label: 'Depo', icon: 'cube', onPress: p.onDepot },
      { key: 'edit', label: 'Düzenle', icon: 'construct', on: p.editMode, onPress: p.onEdit },
      { key: 'tasks', label: 'Görevler', icon: 'clipboard', n: deliverable + shopReady + kitchenReady, onPress: p.onOrders },
      { key: 'map', label: 'Harita', icon: 'map', on: p.mapOn, onPress: p.onMap },
    ];
    const chip = (label: string, icon: keyof typeof Ionicons.glyphMap, color: string, n: number, onPress: () => void) => (
      <Pressable
        onPress={onPress}
        disabled={n <= 0}
        accessibilityRole="button"
        accessibilityLabel={`${label}${n > 0 ? `, ${n}` : ''}`}
        style={({ pressed }) => [
          HUD_CHIP,
          { height: 36, borderRadius: 18, paddingHorizontal: 14, opacity: n <= 0 ? 0.55 : pressed ? 0.85 : 1 },
        ]}
      >
        <Ionicons name={icon} size={17} color={color} />
        <Text maxFontSizeMultiplier={1.0} style={[HUD_NUM, { fontSize: 14 }]}>
          {label}
          {n > 0 ? ` · ${n}` : ''}
        </Text>
      </Pressable>
    );
    const keptList = (Object.entries(farm.kept ?? {}) as [DecorId, number][]).filter(([k, n]) => n > 0 && DECOR[k]);
    // Depodaki (box) parçalar türüne göre toplanır: "Boş tarla ×6", "Buğday tarlası ×4", "Kümes"…
    const boxGroups = Object.entries(
      (farm.box ?? []).reduce<Record<string, { n: number; name: string }>>((acc, e) => {
        const g = boxKey(e.t);
        const t = e.t;
        const name =
          t.k === 'crop'
            ? `${CROPS[t.crop].name} tarlası`
            : t.k === 'soil'
              ? 'Boş tarla'
              : t.k === 'path'
                ? 'Patika'
                : t.k === 'tree'
                  ? TREES[t.item].name
                  : t.k === 'building'
                    ? BUILDINGS[t.item].name
                    : t.k === 'animal'
                      ? ANIMALS[t.item].name
                      : 'Parça';
        acc[g] = { n: (acc[g]?.n ?? 0) + 1, name };
        return acc;
      }, {}),
    );
    // Depoya kaldırılabilecekler: ev, depo, sepet tezgâhı ve Not Ağacı dışında her şey.
    const storable = farm.tiles.filter((x, j) => j !== noteTile(farm) && (x.k === 'decor' || boxable(farm, j))).length;
    const storeAll = () =>
      Alert.alert(
        'Hepsini depoya kaldır',
        `${storable} parça depoya kaldırılsın mı? Tarlalar, patikalar, ağaçlar, binalar, hayvanlar, atölyeler, çitler ve süsler kalkar; ev, depo, sepet tezgâhı ve Not Ağacı yerinde kalır.\n\nHiçbir şey silinmez: ekinler büyümeye, atölyeler üretmeye devam eder. Ama yere geri koyana kadar hasat edemez, hayvan besleyemez, ürün toplayamazsın. Geri koymak parasız.`,
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Depoya kaldır', style: 'destructive', onPress: p.onStoreAll },
        ],
      );
    // Düzenleme çubuğu düğmesi: simge + ad. round: dolu yuvarlak (İptal/Kaydet); on: açık araç; off: şu an yapılacak iş yok.
    const tool = (
      label: string,
      icon: keyof typeof Ionicons.glyphMap,
      onPress: () => void,
      o: { on?: boolean; off?: boolean; tag?: string; round?: string } = {},
    ) => (
      <Pressable
        onPress={onPress}
        disabled={o.off}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: !!o.on, disabled: !!o.off }}
        style={({ pressed }) => ({
          flex: 1,
          height: 52,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          backgroundColor: o.on ? '#E9EFD9' : 'transparent',
          borderWidth: o.on ? 1.5 : 0,
          borderColor: '#6C7E43',
          opacity: o.off ? 0.35 : pressed ? 0.7 : 1,
        })}
      >
        {o.round ? (
          <View
            style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: o.round, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name={icon} size={20} color="#FFFDF6" />
          </View>
        ) : (
          <Ionicons name={icon} size={22} color={o.on ? '#5A6A36' : '#8A6A4A'} />
        )}
        <Text
          maxFontSizeMultiplier={1.0}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          style={{ fontFamily: FONT_BOLD, fontSize: 12, color: o.on ? '#5A6A36' : HUD_INK }}
        >
          {label}
        </Text>
        {!!o.tag && (
          <View
            style={{ position: 'absolute', top: -7, backgroundColor: '#6C7E43', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 }}
          >
            <Text maxFontSizeMultiplier={1.0} style={{ color: '#FFFDF6', fontFamily: FONT_BOLD, fontSize: 12 }}>
              {o.tag}
            </Text>
          </View>
        )}
      </Pressable>
    );
    return (
      <View pointerEvents="box-none" style={{ alignItems: 'center', gap: 8 }}>
        {!!hint && !p.editMode && (
          <Text
            pointerEvents="none"
            maxFontSizeMultiplier={1.0}
            style={{
              backgroundColor: 'rgba(43,29,34,0.78)',
              color: '#fff',
              fontFamily: FONT_BOLD,
              fontSize: 12,
              textAlign: 'center',
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: 12,
              overflow: 'hidden',
              maxWidth: 340,
            }}
          >
            {hint}
          </Text>
        )}
        {p.editMode ? (
          <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: 8 }}>
            {keptList.length + boxGroups.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ alignSelf: 'stretch', flexGrow: 0 }}
                contentContainerStyle={{ gap: 8, paddingHorizontal: 2, alignItems: 'center', flexGrow: 1, justifyContent: 'center' }}
              >
                {boxGroups.length > 0 &&
                  chip('Hepsini eski yerine koy', 'arrow-undo-circle', '#6C7E43', 1, () => p.onStay({ a: 'unboxAll', i: 0 }))}
                {boxGroups.map(([g, v]) => (
                  <View key={g}>
                    {chip(`${v.name}${v.n > 1 ? ` ×${v.n}` : ''}`, 'cube', '#8A6A4A', 1, () => p.onPlace({ a: 'unbox', g }))}
                  </View>
                ))}
                {keptList.map(([k, n]) => (
                  <View key={k}>
                    {chip(`${DECOR[k].name}${n > 1 ? ` ×${n}` : ''}`, 'cube', '#8A6A4A', 1, () => p.onPlace({ a: 'unstore', key: k }))}
                  </View>
                ))}
              </ScrollView>
            )}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
              {chip('Patika döşe', 'trail-sign', '#8A6A4A', 1, () => p.onPlace({ a: 'pave' }))}
              {farm.tiles.some((x) => x.k === 'decor' && DECOR[x.item].wall === 'cit') &&
                chip(`Çit rengi: ${WALL_THEMES[farm.wt ?? 0]?.name ?? 'Doğal ahşap'}`, 'color-palette', '#A97C52', 1, () =>
                  p.onStay({ a: 'wallTheme', i: 0, t: ((farm.wt ?? 0) + 1) % WALL_THEMES.length }),
                )}
              {chip(p.multi ? `Çoklu seçim · ${p.multi.length}` : 'Çoklu seç', 'copy', p.multi ? '#6C7E43' : '#8A6A4A', 1, p.onMulti)}
              {!!p.multi?.length && chip(p.multiMove ? 'Hedef kareye dokun…' : 'Seçilenleri taşı', 'move', '#A97C52', 1, p.onMultiMove)}
              {!!p.multi?.length && chip('Seçilenleri depoya kaldır', 'cube', '#B4521E', 1, p.onMultiStore)}
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {chip('Sula', 'water', '#4A9BD0', p.thirsty, p.onWaterAll)}
            {chip('Topla', 'basket', '#6C7E43', small, p.onAll)}
          </View>
        )}
        {p.editMode && (
          <View
            style={[
              HUD_PILL,
              { height: 62, borderRadius: 22, alignSelf: 'stretch', maxWidth: 440, width: '100%', paddingHorizontal: 6, gap: 2 },
            ]}
          >
            {tool('Süpür', 'brush', p.onSweep, { on: p.sweep, tag: p.sweep ? 'AÇIK' : undefined })}
            {tool('Hepsi depoya', 'file-tray-full', storeAll, { off: !storable })}
            {tool('Geri al', 'arrow-undo', p.onUndo, { off: p.hist.undo <= 0 })}
            {tool('İleri al', 'arrow-redo', p.onRedo, { off: p.hist.redo <= 0 })}
            <View style={{ width: 1, height: 34, backgroundColor: '#E2D0A8', marginHorizontal: 2 }} />
            {tool('İptal', 'close', p.onCancelEdit, { round: '#B5625A' })}
            {tool('Kaydet', 'checkmark', p.onEdit, { round: '#6C7E43' })}
          </View>
        )}
        {!p.editMode && (
          <View
            style={[
              HUD_PILL,
              {
                height: 52,
                borderRadius: 22,
                alignSelf: 'stretch',
                maxWidth: 440,
                width: '100%',
                paddingHorizontal: 6,
                justifyContent: 'space-between',
              },
            ]}
          >
            {items.map((it) => (
              <Pressable
                key={it.key}
                onPress={it.onPress}
                accessibilityRole="button"
                accessibilityLabel={it.label}
                accessibilityState={{ selected: !!it.on }}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 43,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1,
                  backgroundColor: it.on ? '#F4E4CE' : 'transparent',
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Ionicons name={it.icon} size={20} color={it.on ? '#B0703F' : '#8C7468'} />
                <Text
                  maxFontSizeMultiplier={1.0}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  style={{ fontFamily: FONT_BOLD, fontSize: 12, color: it.on ? HUD_INK : '#8C7468' }}
                >
                  {it.label}
                </Text>
                {!!it.n && (
                  <View
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: '18%',
                      minWidth: 17,
                      height: 17,
                      borderRadius: 9,
                      paddingHorizontal: 4,
                      backgroundColor: '#E0607A',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text maxFontSizeMultiplier={1.0} style={{ color: '#fff', fontFamily: FONT_BOLD, fontSize: 12 }}>
                      {it.n}
                    </Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        )}
      </View>
    );
  }

  const i = sel;
  const t: Tile = farm.tiles[i];
  if (t.k === 'wild') {
    const w = WILD[t.item];
    const tl = TOOLS[w.tool];
    const have = toolsOf(farm);
    return (
      <>
        <Head art={ART[w.art] ? w.art : w.alt} title={w.name} onClose={p.onClose} />
        <Note>
          {w.tool === 'balta' ? 'Baltayla kesince' : 'Kazmayla kırınca'} burası boş çimen olur. Elinde {have[w.tool]}{' '}
          {tl.name.toLocaleLowerCase('tr-TR')} var; çiftçi pazarında satılır, bazı siparişler de ödül olarak verir.
        </Note>
        {have[w.tool] > 0 ? (
          <Btn label={`${tl.verb} · +${w.xp} tecrübe`} onPress={() => p.onAct({ a: 'chop', i })} />
        ) : (
          <Btn kind="accent" label={`${tl.name} yok · çiftçi pazarından al (${tl.cost} altın)`} onPress={p.onMarket} />
        )}
      </>
    );
  }
  if (t.k === 'locked' && isOuter(i)) {
    const price = outerPrice(farm);
    const ok = farm.coins >= price;
    return (
      <>
        <Head title="Satılık arazi" onClose={p.onClose} />
        <Note>
          Çiftliğin çevresinde {parcelTiles(farm, i).length} karelik yabani arazi. Satın alınca sizin olur; üstündeki ağaç ve çalıları
          baltayla, kayaları kazmayla temizleyip tarla sürer, ağaç diker, bina kurarsınız. Her yeni arazi biraz daha pahalı.
        </Note>
        {parcelAdjacent(farm, i) ? (
          <Btn
            label={ok ? `Satın al · ${price} altın` : `${price} altın (${price - farm.coins} eksik)`}
            onPress={() => p.onAct({ a: 'unlock', i })}
            disabled={!ok}
          />
        ) : (
          <Note>Bu arazi çiftliğinize bitişik değil. Önce aradaki araziyi alın; çiftlik kenarından dışa doğru büyür.</Note>
        )}
      </>
    );
  }
  if (t.k === 'locked') {
    const need = parcelNeed(farm);
    const ok = farm.harvests >= need;
    return (
      <>
        <Head title="Komşu arazi" onClose={p.onClose} />
        <Note>
          Bu parselde {parcelTiles(farm, i).length} kare var. Arazi parayla değil ortak hasatla açılır: biri eker, diğeri sular; büyük
          ürünler hasat günüyle kalkar. {ok ? 'Açılmaya hazır!' : `${need}. ortak hasatta açılır (${farm.harvests}/${need}).`}
        </Note>
        <Btn
          label={ok ? 'Araziyi aç' : `${need - farm.harvests} ortak hasat daha`}
          onPress={() => p.onAct({ a: 'unlock', i })}
          disabled={!ok}
        />
      </>
    );
  }
  if (t.k === 'path')
    return (
      <>
        <Head title="Patika" onClose={p.onClose} />
        <Note>Basılı tutup sürükleyerek de taşıyabilirsin.</Note>
        <Btn
          label={`Patika döşemeye devam et · kare ${PAVE} altın`}
          onPress={() => p.onPlace({ a: 'pave' })}
          disabled={farm.coins < PAVE}
        />
        <Btn kind="soft" label="Patikayı taşı · sonra boş bir çimene dokun" onPress={() => p.onPlace({ a: 'move', from: i })} />
        <Btn kind="soft" label="Kaldır, çimene çevir" onPress={() => p.onAct({ a: 'remove', i })} />
      </>
    );
  if (t.k === 'fixed' && t.item === 'barn') {
    const items = Object.entries(farm.stock)
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);
    const n = stockCount(farm);
    const weekend = isWeekend(now);
    return (
      <>
        <Head title="Depo" onClose={p.onClose} />
        <DepotBar farm={farm} onUp={() => p.onStay({ a: 'depotUp', i })} onClaim={() => p.onStay({ a: 'colClaim', i })} />
        {items.length === 0 ? (
          <EmptyState
            art="barn"
            title="Raflar boş"
            text="Topladığınız ürünler burada birikir: satınca altın olur, siparişlere verilir, atölyelerde yeni ürünlere dönüşür. Önce tarladan hasat edin."
          />
        ) : (
          <DepotItems items={items} onSell={(key, n) => p.onStay({ a: 'sellOne', i, key, n })} />
        )}
        {weekend && items.length > 0 && <Note>Hafta sonu: pazarı ikiniz kurarsanız bir buçuk kat.</Note>}
        {/* Depo, basılı tutup sürüklenerek taşınır; pencerede yalnız satış ve siparişler durur. */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {items.length > 0 &&
            (weekend ? (
              <Btn
                flex
                kind="accent"
                label={`Pazarı kur · ${stockValue(farm, MARKET_BONUS).toLocaleString('tr-TR')}`}
                onPress={() => p.onScene('market')}
              />
            ) : (
              <SoftButton
                style={{ flex: 1 }}
                label={`Hepsini sat · ${stockValue(farm).toLocaleString('tr-TR')}`}
                icon={<Image source={ART.coin.src} style={{ width: 20, height: 20 }} resizeMode="contain" />}
                size={15}
                onPress={p.onSell}
              />
            ))}
          <Btn flex={items.length === 0} kind="soft" label="Siparişler" onPress={p.onOrders} />
        </View>
      </>
    );
  }
  if (t.k === 'fixed')
    return (
      <>
        <Head art={t.item} title="Eviniz" onClose={p.onClose} />
        {/* Evde artık mutfak yok. Yalnızca eski kayıtlardan kalan (ya da atölyesi kaldırılmış) yarım işler buradan toplanır. */}
        {stationJobs(farm, 'mutfak').length > 0 ? (
          <Kitchen
            farm={farm}
            level={level}
            now={now}
            onCook={(recipe) => p.onStay({ a: 'cook', i, recipe })}
            onCollect={() => p.onStay({ a: 'collectProd', i, at: 'mutfak' })}
          />
        ) : (
          <Note>Yemekler aşçı mutfağında, ekmek ve kek fırında, reçel reçel atölyesinde yapılır. Atölyeleri dükkândan alabilirsin.</Note>
        )}
        <Btn kind="soft" label="Çiftlik günlüğü" onPress={p.onLog} />
        <Btn kind="soft" label="Evi taşı · sonra 2×2 boş çimene dokun" onPress={() => p.onPlace({ a: 'moveBarn', what: 'house' })} />
        <Note>Basılı tutup sürükleyerek de taşıyabilirsin.</Note>
      </>
    );
  if (t.k === 'soil') {
    const empties = farm.tiles.filter((x) => x.k === 'soil').length;
    const list: Item[] = (Object.keys(CROPS) as CropId[]).map((id) => ({
      id,
      art: id,
      name: CROPS[id].name,
      cost: CROPS[id].cost,
      lvl: CROPS[id].lvl,
      sub: `${timeLeft(CROPS[id].mins * MIN)} · ${CROPS[id].sell} altın${CROPS[id].big ? ' · hasat günü' : ''}`,
      a: { a: 'plant', i, crop: id },
    }));
    return (
      <>
        <Head art="soil" title="Boş tarla" onClose={p.onClose} />
        <Note>
          Tohumu yukarı sürükleyip istediğin tarlaların üstünden geçir; geçtiğin her boş tarlaya ekilir. Dokunursan yalnızca bu tarlaya
          ekilir.
        </Note>
        <Items list={list} level={level} coins={farm.coins} onPick={(a) => p.onAct(a, p.plantAll)} />
        <Btn kind="soft" label="Tarlayı taşı · sonra boş bir çimene dokun" onPress={() => p.onPlace({ a: 'move', from: i })} />
        <Btn kind="soft" label="Çimene çevir" onPress={() => p.onAct({ a: 'remove', i })} />
        {empties > 1 && (
          <Pressable onPress={() => p.setPlantAll(!p.plantAll)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name={p.plantAll ? 'checkbox' : 'square-outline'} size={20} color={GREEN} />
            <Text maxFontSizeMultiplier={1.0} style={{ color: INK, fontFamily: FONT_BODY, fontSize: 13 }}>
              Boş tarlaların hepsine ek ({empties})
            </Text>
          </Pressable>
        )}
      </>
    );
  }
  if (t.k === 'crop') {
    const c = CROPS[t.crop];
    const done = cropReady(t, now);
    const mine = t.by === p.uid;
    const prog = Math.min(1, (now - t.at) / Math.max(1, t.ready - t.at));
    return (
      <>
        <Head art={t.crop} title={c.name} onClose={p.onClose} />
        {done ? (
          c.big ? (
            <>
              <Note>
                Büyük ürün: hasat günüyle birlikte toplarsanız ortak hasat sayılır. Tek başına da toplayabilirsin; o zaman ortak hasat
                sayılmaz.
              </Note>
              <Btn kind="accent" label={`Hasat günü · ${p.partnerName}’i çağır`} onPress={() => p.onScene('harvest')} />
              <Btn kind="soft" label="Tek başıma topla" onPress={() => p.onAct({ a: 'harvest', i })} />
            </>
          ) : (
            <>
              <Note>
                Hasada hazır: depoya {c.sell} altınlık ürün, +{c.xp} tecrübe{t.watered ? ' · ortak hasat' : ''}
              </Note>
              <Btn label="Topla" onPress={() => p.onAct({ a: 'harvest', i })} />
            </>
          )
        ) : (
          <>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: '#EEE6DD', overflow: 'hidden' }}>
              <View style={{ width: `${Math.round(prog * 100)}%`, height: 8, backgroundColor: '#F2B33D' }} />
            </View>
            <Note>
              {timeLeft(t.ready - now)} kaldı · {mine ? 'sen ektin' : `${p.partnerName} ekti`}
              {t.watered ? ' · sulandı 💧' : ''}
            </Note>
            {!mine && !t.watered && <Btn kind="accent" label="Sula · iki kat hızlı büyür" onPress={() => p.onAct({ a: 'water', i })} />}
            {mine && !t.watered && <Note>{p.partnerName} sularsa kalan süre yarıya iner ve hasat ortak sayılır.</Note>}
            <Btn kind="soft" label="Tarlayı taşı · sonra boş bir çimene dokun" onPress={() => p.onPlace({ a: 'move', from: i })} />
            <Btn kind="soft" label="Ekini sök, çimene çevir (ekin kaybolur)" onPress={() => p.onAct({ a: 'remove', i })} />
          </>
        )}
      </>
    );
  }
  if (t.k === 'animal') {
    const an = ANIMALS[t.item];
    const done = animalReady(t, now);
    const what = productNames(t.item);
    return (
      <>
        <Head art={t.item} title={an.name} onClose={p.onClose} />
        <Note>
          {done
            ? `${what} hazır: depoya ${productValue(t.item)} altınlık ürün`
            : `${what} için ${timeLeft(t.last + an.mins * MIN - now)} kaldı`}
        </Note>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {done && <Btn flex label="Topla" onPress={() => p.onAct({ a: 'collect', i })} />}
        </View>
        <Note>Taşımak, döndürmek ya da kaldırmak için alttan Düzenle'yi aç.</Note>
      </>
    );
  }
  if (t.k === 'tree') {
    const tr = TREES[t.item];
    const done = treeReady(t, now);
    return (
      <>
        <Head art={ART[t.item] ? t.item : 'tree'} title={tr.name} onClose={p.onClose} />
        <Note>
          {done
            ? `${tr.yieldN} ${tr.fruit.toLowerCase()} olgunlaştı: depoya ${tr.yieldN * tr.sell} altınlık meyve`
            : `${t.last === t.at ? 'İlk meyve' : 'Yeni meyve'} ${timeLeft(treeReadyAt(t) - now)} sonra · her ${timeLeft(tr.mins * MIN)}te ${tr.yieldN} ${tr.fruit.toLowerCase()}`}
        </Note>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {done && <Btn flex label="Meyve topla" onPress={() => p.onAct({ a: 'pick', i })} />}
        </View>
        <Note>Taşımak, döndürmek ya da kaldırmak için alttan Düzenle'yi aç.</Note>
      </>
    );
  }
  if (t.k === 'decor' && DECOR[t.item].station) {
    const d = DECOR[t.item];
    const st = t.item as Station;
    return (
      <>
        <Head art={d.sp} title={d.name} onClose={p.onClose} />
        <Kitchen
          farm={farm}
          level={level}
          now={now}
          station={st}
          onCook={(recipe) => p.onStay({ a: 'cook', i, recipe })}
          onCollect={() => p.onStay({ a: 'collectProd', i, at: st })}
        />
        <Note>Taşımak, döndürmek ya da kaldırmak için alttan Düzenle'yi aç.</Note>
      </>
    );
  }
  if (t.k === 'decor') {
    const d = DECOR[t.item];
    return (
      <>
        <Head art={d.wall ? undefined : d.sp} title={d.name} onClose={p.onClose} />
        <Note>
          {t.item === 'sera'
            ? 'Çevresindeki 2 kare içindeki tarlalara ekilen ekin %25 daha çabuk büyür (yeni ekilenlerde geçerli).'
            : t.item === 'degirmen'
              ? 'Buğday ve mısırdan un öğütür; fırındaki ekmek, kek ve kurabiye bu undan yapılır.'
              : 'Bahçenizi güzelleştiriyor.'}
        </Note>
        {d.wall &&
          (() => {
            const n = farm.tiles.filter((x) => x.k === 'decor' && x.item === t.item).length;
            return (
              <>
                <Btn
                  label={d.flowers ? 'Çiçekleri kaldır' : `Dibine çiçek ek · ${BLOOM} altın`}
                  onPress={() => p.onAct({ a: 'bloom', i })}
                  disabled={!d.flowers && farm.coins < BLOOM}
                />
                {n > 1 && (
                  <Btn
                    kind="soft"
                    label={d.flowers ? `Hepsinin çiçeğini kaldır (${n} parça)` : `Hepsine çiçek ek · ${n} parça, ${n * BLOOM} altın`}
                    onPress={() => p.onAct({ a: 'bloom', i, all: true })}
                    disabled={!d.flowers && farm.coins < n * BLOOM}
                  />
                )}
              </>
            );
          })()}
        {d.wall && <Btn label="Bu parçayı depoya al" onPress={() => p.onAct({ a: 'store', i })} />}
        {d.wall &&
          (() => {
            const nAll = farm.tiles.filter((x) => x.k === 'decor' && DECOR[x.item].wall).length;
            return nAll > 1 ? (
              <Btn
                kind="soft"
                label={`Bütün çitleri depoya al (${nAll} parça)`}
                onPress={() =>
                  Alert.alert(
                    'Çitleri depoya al',
                    `${nAll} çit ve duvar parçası depoya alınsın mı? Silinmez; depodan parasız geri koyarsın.`,
                    [
                      { text: 'Vazgeç', style: 'cancel' },
                      { text: 'Depoya al', onPress: () => p.onAct({ a: 'storeWalls', i }) },
                    ],
                  )
                }
              />
            ) : null;
          })()}
        <Note>
          {d.wall ? 'Depodaki çitleri Düzenle’den parasız geri koyarsın.' : "Taşımak, döndürmek ya da kaldırmak için alttan Düzenle'yi aç."}
        </Note>
      </>
    );
  }
  if (t.k === 'building') {
    const b = BUILDINGS[t.item];
    const ready = t.res.filter((r) => residentReady(r, now)).length;
    const hungry = t.res.filter((r) => needsFeed(r.id) && r.fed === null).length;
    const wheat = farm.stock.bugday ?? 0;
    return (
      <>
        <Head art={t.item} title={`${b.name} · ${t.res.length}/${b.cap}`} onClose={p.onClose} />
        {t.res.length === 0 && <Note>Boş. Aşağıdan hayvan al; burada yaşar, yemlenir, ürün verir.</Note>}
        {t.res.length > 0 && (
          <View style={{ gap: 6 }}>
            {t.res.map((r, k) => {
              const an = ANIMALS[r.id];
              const isReady = residentReady(r, now);
              const hungryOne = needsFeed(r.id) && r.fed === null;
              return (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Image source={ART[r.id].src} style={{ width: 34, height: 30 }} resizeMode="contain" />
                  <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, fontFamily: FONT_BOLD, fontSize: 13, color: INK }}>
                    {an.name}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.0}
                    style={{ fontSize: 12, color: isReady ? GREEN : hungryOne ? '#B4521E' : MUTED, fontFamily: FONT_BOLD }}
                  >
                    {isReady
                      ? `${productNames(r.id)} hazır`
                      : hungryOne
                        ? 'aç · yemle'
                        : `${productNames(r.id)} ${timeLeft(residentReadyAt(r) - now)} sonra`}
                  </Text>
                  <Pressable
                    onPress={() => p.onStay({ a: 'release', i, idx: k })}
                    hitSlop={6}
                    accessibilityLabel={`${an.name} geri ver`}
                    style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: '#F3EEE8' }}
                  >
                    <Text maxFontSizeMultiplier={1.0} style={{ fontSize: 12, fontFamily: FONT_BOLD, color: MUTED }}>
                      Geri ver +{Math.floor(an.cost / 2)}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {ready > 0 && <Btn flex label={`Topla (${ready})`} onPress={() => p.onAct({ a: 'gather', i })} />}
          {hungry > 0 && (
            <Btn
              flex
              kind="accent"
              label={`Yemle (${hungry}) · ${wheat ? `${Math.min(wheat, hungry)} buğday` : `${hungry * 5} altın`}`}
              onPress={() => p.onAct({ a: 'feed', i })}
            />
          )}
        </View>
        {t.res.length < b.cap && (
          <>
            <Note>Hayvan al:</Note>
            <Items
              list={b.animals.map((id) => ({
                id,
                art: id,
                name: ANIMALS[id].name,
                cost: ANIMALS[id].cost,
                lvl: ANIMALS[id].lvl,
                sub: `${productNames(id)} · ${timeLeft(ANIMALS[id].mins * MIN)}`,
                a: { a: 'adopt', i, item: id },
              }))}
              level={level}
              coins={farm.coins}
              onPick={(a) => p.onAct(a)}
            />
          </>
        )}
        <Note>Taşımak, döndürmek ya da kaldırmak için alttan Düzenle'yi aç.</Note>
        <Note>
          {needsFeed(b.animals[0])
            ? 'Yem: depodan 1 buğday, yoksa 5 altın. Yemlenen hayvan süre dolunca ürün verir.'
            : 'Arılar yemsiz; bal kendi döngüsünde olur.'}
        </Note>
      </>
    );
  }
  // çimen: bir şey koymak dükkândan seçilir; burada yalnız tarla sürülür.
  return (
    <>
      <Head title="Boş çimen" onClose={p.onClose} />
      <Note>Buraya bina, ağaç ya da süs koymak için dükkânı aç ve seç; sonra bu kareye dokun. Ya da tarla sür.</Note>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn flex label={`Tarla sür · ${TILL} altın`} onPress={() => p.onAct({ a: 'till', i })} disabled={farm.coins < TILL} />
        <Btn flex kind="soft" label="Dükkân" onPress={p.onShop} />
      </View>
      <Btn
        kind="soft"
        label={`Patika döşe · kare ${PAVE} altın`}
        onPress={() => {
          p.onAct({ a: 'pave', i });
          p.onPlace({ a: 'pave' });
        }}
        disabled={farm.coins < PAVE}
      />
    </>
  );
}

// Dükkân: tohum, hayvan, bina, ağaç, süs. Yere konacaklar seçilince yerleştirme moduna geçilir.
const SHOP_TABS: { id: Shop; art: string; title: string; short: string }[] = [
  { id: 'crop', art: 'misir', title: 'Tarla ürünleri', short: 'Tarla' },
  { id: 'animal', art: 'tavuk', title: 'Hayvanlar', short: 'Hayvan' },
  { id: 'building', art: 'kumes', title: 'Hayvan barınakları', short: 'Barınak' },
  { id: 'workshop', art: 'firin', title: 'Üretim binaları', short: 'Üretim' },
  { id: 'tree', art: 'elma', title: 'Meyve ağaçları', short: 'Ağaç' },
  { id: 'decor', art: 'fountain', title: 'Dekorasyon', short: 'Süs' },
];

// Hızlı ekim: boş tarlaya dokununca altta açılan, yalnızca ekim için küçük panel (dükkândan bağımsız).
// Açıkken tek sırada küçük ürün ikonları (ad, süre, maliyet) durur; en son ekilenler başta gelir.
// Ürün seçilince panel ince bir çubuğa küçülür: tarlalar açık kalır, parmak tarlaların üstünde gezdikçe eker.
const CROP_RECENT_KEY = 'farm.cropRecent';
const CROP_SORT_KEY = 'farm.cropSort';
function QuickPlant({
  farm,
  level,
  bottom,
  crop,
  total,
  onPick,
  onClose,
}: {
  farm: Farm;
  level: number;
  bottom: number;
  crop: CropId | null;
  total: { n: number; spent: number }; // bu oturumda ekilen ürün ve harcanan altın
  onPick: (c: CropId | null) => void;
  onClose: () => void;
}) {
  const win = useWindowDimensions();
  const [recent, setRecent] = useState<CropId[]>([]);
  const [sort, setSort] = useState<{ by: 'son' | 'sure' | 'fiyat'; desc: boolean }>({ by: 'son', desc: false });
  useEffect(() => {
    AsyncStorage.getItem(CROP_SORT_KEY)
      .then((v) => {
        const x = v ? (JSON.parse(v) as { by?: string; desc?: boolean }) : null;
        if (x && (x.by === 'son' || x.by === 'sure' || x.by === 'fiyat')) setSort({ by: x.by, desc: !!x.desc });
      })
      .catch(() => {});
    AsyncStorage.getItem(CROP_RECENT_KEY)
      .then((v) => setRecent(v ? (JSON.parse(v) as string[]).filter((k): k is CropId => k in CROPS) : []))
      .catch(() => {});
  }, []);
  const used = (c: CropId) =>
    setRecent((r) => {
      const next = [c, ...r.filter((x) => x !== c)].slice(0, 6);
      AsyncStorage.setItem(CROP_RECENT_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, useNativeDriver: true, friction: 9, tension: 90 }).start();
  }, [enter]);
  // Sıra: önce son ekilenler, sonra açılış seviyesine göre; açılmamışlardan yalnız sıradaki gösterilir.
  const byLvl = (Object.keys(CROPS) as CropId[]).sort((a, b) => CROPS[a].lvl - CROPS[b].lvl);
  const open = byLvl.filter((c) => CROPS[c].lvl <= level);
  const nextLocked = byLvl.find((c) => CROPS[c].lvl > level);
  // Sıralama: son ekilenler (varsayılan), yetişme süresi ya da ekim fiyatı. Aynı düğmeye ikinci dokunuş sırayı ters çevirir.
  const sorted =
    sort.by === 'son'
      ? [...recent.filter((c) => open.includes(c)), ...open.filter((c) => !recent.includes(c))]
      : [...open].sort(
          (a, b) => (sort.by === 'sure' ? CROPS[a].mins - CROPS[b].mins : CROPS[a].cost - CROPS[b].cost) * (sort.desc ? -1 : 1),
        );
  const ids = [...sorted, ...(nextLocked ? [nextLocked] : [])];
  const sortChip = (by: 'son' | 'sure' | 'fiyat', text: string) => {
    const on = sort.by === by;
    return (
      <Pressable
        key={by}
        onPress={() => {
          const next = { by, desc: on && by !== 'son' ? !sort.desc : false };
          setSort(next);
          AsyncStorage.setItem(CROP_SORT_KEY, JSON.stringify(next)).catch(() => {});
          Haptics.selectionAsync().catch(() => {});
        }}
        hitSlop={{ top: 8, bottom: 8 }}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${text} sırasına göre`}
        style={{
          height: 28,
          paddingHorizontal: 9,
          borderRadius: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          backgroundColor: on ? G.olive : 'transparent',
          borderWidth: 1,
          borderColor: on ? G.oliveDark : G.line,
        }}
      >
        <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: GAME_FONT, fontSize: 12, color: on ? '#FCF8EA' : SOFT_MUTED }}>
          {text}
        </Text>
        {on && by !== 'son' && <Ionicons name={sort.desc ? 'arrow-down' : 'arrow-up'} size={11} color="#FCF8EA" />}
      </Pressable>
    );
  };
  const soil = farm.tiles.filter((x) => x.k === 'soil').length;
  const W = win.width - 16 - 8; // panelin iç genişliği
  const IW = Math.floor((W - 12) / (ids.length <= 5 ? 5 : 5.5)); // bir sırada 5-6 ürün
  const shell = (children: ReactNode) => (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 8,
        right: 8,
        bottom,
        zIndex: 44,
        opacity: enter,
        transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
      }}
    >
      <View style={{ backgroundColor: G.oak, borderRadius: 20, padding: 3, ...G_SHADOW, shadowOpacity: 0.3, shadowRadius: 14 }}>
        <View style={{ backgroundColor: G.cream, borderRadius: 17, borderWidth: 1, borderColor: G.goldLine, overflow: 'hidden' }}>
          {children}
        </View>
      </View>
    </Animated.View>
  );
  const sub = { fontFamily: FONT_BODY, fontSize: 12, lineHeight: 15, color: SOFT_MUTED } as const;

  // Ürün seçili: ince çubuk. Ayrıntılar burada; tarlalar açık.
  if (crop) {
    const c = CROPS[crop];
    return shell(
      <View style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 5 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: 12,
              backgroundColor: '#FFF4CF',
              borderWidth: 1.5,
              borderColor: G.gold,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image source={iconArt(crop).src} style={{ width: 38, height: 38 }} resizeMode="contain" />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <GText size={17} lines={2}>
              {c.name}
            </GText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
              <StatPill text={timeLeft(c.mins * MIN)} size={12} />
              <StatPill art="coin" text={`ekim ${c.cost}`} size={12} bad={farm.coins < c.cost} />
              <StatPill art="coin" text={`getiri ${c.sell}`} size={12} />
              <StatPill text={`depoda ${farm.stock[crop] ?? 0}`} size={12} />
            </View>
          </View>
          <View style={{ gap: 5 }}>
            <SoftButton height={36} size={13.5} label="Bitti" onPress={onClose} style={{ minWidth: 74 }} />
            <SoftButton kind="soft" height={32} size={12.5} label="Değiştir" onPress={() => onPick(null)} style={{ minWidth: 74 }} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text maxFontSizeMultiplier={1.0} style={[sub, { flex: 1 }]}>
            {soil
              ? 'Parlayan tarlalara dokun ya da parmağını üstlerinde gezdir. Kaydırmak için iki parmak.'
              : 'Boş tarla kalmadı. Çimene dokunup yeni tarla sürebilirsin.'}
          </Text>
          {total.n > 0 && <StatPill text={`${total.n} ekildi`} size={12} />}
          {total.n > 0 && <StatPill art="coin" text={`−${total.spent.toLocaleString('tr-TR')}`} size={12} />}
        </View>
      </View>,
    );
  }

  // Ürün seçimi: tek sıra küçük ikonlar; altlarında ad, süre ve ekim maliyeti. Yüksekliği ekranın dörtte birini geçmez.
  return shell(
    <View style={{ paddingTop: 7, paddingBottom: 8, gap: 4, maxHeight: Math.round(win.height * 0.25) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10 }}>
        <GText size={17}>Hızlı ekim</GText>
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 4 }}>
          {sortChip('son', 'Son')}
          {sortChip('sure', 'Süre')}
          {sortChip('fiyat', 'Fiyat')}
        </View>
        <SoftClose size={30} onPress={onClose} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 6 }}
      >
        {ids.map((id) => {
          const c = CROPS[id];
          const locked = level < c.lvl;
          const poor = farm.coins < c.cost;
          return (
            <Pressable
              key={id}
              disabled={locked}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                used(id);
                onPick(id);
              }}
              accessibilityRole="button"
              accessibilityState={{ disabled: locked }}
              accessibilityLabel={
                locked ? `${c.name}, ${c.lvl}. seviyede açılır` : `${c.name}, ${timeLeft(c.mins * MIN)}, ekim ${c.cost} altın`
              }
              style={({ pressed }) => ({ width: IW, alignItems: 'center', paddingVertical: 2, transform: [{ scale: pressed ? 0.94 : 1 }] })}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 13,
                  backgroundColor: locked ? '#F1E8D4' : G.white,
                  borderWidth: 1,
                  borderColor: G.line,
                  alignItems: 'center',
                  justifyContent: 'center',
                  ...G_SHADOW,
                  shadowOpacity: 0.1,
                }}
              >
                <Image source={iconArt(id).src} style={{ width: 40, height: 40, opacity: locked ? 0.4 : 1 }} resizeMode="contain" />
                {locked && (
                  <View
                    style={{
                      position: 'absolute',
                      right: -4,
                      top: -4,
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      backgroundColor: SOFT_MUTED,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="lock-closed" size={10} color="#fff" />
                  </View>
                )}
              </View>
              {/* Ad kesilmez: sığmazsa iki satıra iner, gerekirse biraz küçülür. */}
              <Text
                maxFontSizeMultiplier={1.0}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{
                  fontFamily: 'DMSans_700Bold',
                  fontSize: 12,
                  lineHeight: 14,
                  color: SOFT_INK,
                  textAlign: 'center',
                  marginTop: 3,
                  width: IW - 2,
                  height: 28, // iki satırlık adlarda da süre ve fiyat aynı hizada kalsın
                  textAlignVertical: 'center',
                }}
              >
                {c.name}
              </Text>
              <Text maxFontSizeMultiplier={1.0} style={[sub, { textAlign: 'center' }]}>
                {locked ? `Seviye ${c.lvl}` : timeLeft(c.mins * MIN)}
              </Text>
              {!locked && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                  <Image source={ART.coin.src} style={{ width: 12, height: 12 }} resizeMode="contain" />
                  <Text
                    maxFontSizeMultiplier={1.0}
                    style={{ fontFamily: GAME_FONT, fontSize: 12, lineHeight: 15, color: poor ? '#9C4A40' : SOFT_INK }}
                  >
                    {c.cost}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>,
  );
}

// Dükkân: soldan açılan panel. Kategoriler sağ kenarda resimli sekme; ürünler iki sütun, sağa sürüklenip yere bırakılır.
function ShopPanel({
  farm,
  level,
  shop,
  setShop,
  width,
  top,
  bottom,
  hidden,
  onClose,
  onPlace,
  onAct,
}: {
  farm: Farm;
  level: number;
  shop: Shop;
  setShop: (s: Shop) => void;
  width: number;
  top: number;
  bottom: number;
  hidden: boolean;
  onClose: () => void;
  onPlace: (pl: Placing) => void;
  onAct: (a: Action) => void;
}) {
  const soil = farm.tiles.filter((x) => x.k === 'soil').length;
  const list: Item[] =
    shop === 'crop'
      ? (Object.keys(CROPS) as CropId[]).map((id) => ({
          id,
          art: id,
          name: CROPS[id].name,
          cost: CROPS[id].cost,
          lvl: CROPS[id].lvl,
          sub: `${timeLeft(CROPS[id].mins * MIN)} · ${CROPS[id].sell} altın${CROPS[id].big ? ' · hasat günü' : ''}`,
          a: { a: 'plant', i: -1, crop: id },
        }))
      : shop === 'animal'
        ? (Object.keys(ANIMALS) as AnimalId[]).map((id) => ({
            id,
            art: id,
            name: ANIMALS[id].name,
            cost: ANIMALS[id].cost,
            lvl: ANIMALS[id].lvl,
            sub: `${BUILDINGS[buildingFor(id)].name} · ${productNames(id)}`,
            a: { a: 'adopt', i: -1, item: id },
          }))
        : shop === 'building'
          ? (Object.keys(BUILDINGS) as BuildingId[]).map((id) => ({
              id,
              art: id,
              name: BUILDINGS[id].name,
              cost: BUILDINGS[id].cost,
              lvl: BUILDINGS[id].lvl,
              sub: `${BUILDINGS[id].animals.map((a) => ANIMALS[a].name).join(', ')} · ${BUILDINGS[id].cap} yer`,
              a: { a: 'build', i: -1, item: id },
            }))
          : shop === 'tree'
            ? (Object.keys(TREES) as TreeId[]).map((id) => ({
                id,
                art: ART[id] ? id : 'tree',
                name: TREES[id].name,
                cost: TREES[id].cost,
                lvl: TREES[id].lvl,
                sub: `${TREES[id].yieldN} ${TREES[id].fruit.toLowerCase()} / ${timeLeft(TREES[id].mins * MIN)}`,
                a: { a: 'tree', i: -1, item: id },
              }))
            : (Object.keys(DECOR) as DecorId[])
                // Atölyeler kendi sekmesinde durur; süslerin arasında aranmaz.
                .filter((id) => !DECOR[id].hidden && !!DECOR[id].station === (shop === 'workshop'))
                // Şenlik süsleri satılmaz: şenlikte kendiliğinden gelir, kalıcı olanlar takvim kutularından çıkar.
                .filter((id) => !DECOR[id].fest)
                .sort((x, y) => (shop === 'workshop' ? DECOR[x].lvl - DECOR[y].lvl : DECOR[x].cost - DECOR[y].cost))
                .map((id) => ({
                  id,
                  wall: DECOR[id].wall,
                  flowers: DECOR[id].flowers,
                  art: DECOR[id].sp,
                  name: DECOR[id].name,
                  cost: DECOR[id].cost,
                  lvl: DECOR[id].lvl,
                  sub: DECOR[id].perk ?? `+${DECOR[id].xp} tecrübe`,
                  a: { a: 'decor', i: -1, item: id },
                }));
  const pick = (a: Action) => {
    if (a.a === 'plant') return onPlace({ a: 'plant', crop: a.crop });
    if (a.a === 'build') return onPlace({ a: 'build', item: a.item });
    if (a.a === 'tree') return onPlace({ a: 'tree', item: a.item });
    if (a.a === 'decor') return onPlace({ a: 'decor', item: a.item });
    if (a.a === 'adopt') {
      // Boş yeri olan uygun binaya girer; bina yoksa önce bina kurulur.
      const need = buildingFor(a.item);
      const j = farm.tiles.findIndex((x) => x.k === 'building' && x.item === need && x.res.length < BUILDINGS[need].cap);
      if (j >= 0) return onAct({ a: 'adopt', i: j, item: a.item });
      return onAct({ a: 'adopt', i: -1, item: a.item }); // kural metni: "önce bina kur"
    }
  };
  // Sahip olunan sayı: atölyeden bir tane olur (alınmışsa kapalı); hayvan evleri kaç tane kurulduysa.
  const owned = (it: Item) =>
    it.a.a === 'decor' && DECOR[it.a.item].station
      ? farm.tiles.filter((x) => x.k === 'decor' && x.item === it.id).length
      : it.a.a === 'build'
        ? farm.tiles.filter((x) => x.k === 'building' && x.item === it.id).length
        : 0;
  const cell = (width - 6 - 16 - 8) / 2;
  const tab = SHOP_TABS.find((x) => x.id === shop) ?? SHOP_TABS[0];
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 8, top, bottom, width, opacity: hidden ? 0 : 1 }}>
      <View
        style={{
          width,
          flex: 1,
          backgroundColor: G.cream,
          borderRadius: 22,
          borderWidth: 3,
          borderColor: G.oak,
          padding: 8,
          gap: 6,
          shadowColor: '#3A2A10',
          shadowOpacity: 0.3,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 4 }}>
          <GText size={19} style={{ flex: 1 }}>
            Dükkân
          </GText>
          <SoftClose size={30} onPress={onClose} />
        </View>
        {/* Kategoriler üstte, ikon ve adlarıyla: üçer üçer iki sıra, hepsi görünür. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
          {SHOP_TABS.map((x) => {
            const on = x.id === shop;
            return (
              <Pressable
                key={x.id}
                onPress={() => setShop(x.id)}
                accessibilityRole="tab"
                accessibilityLabel={x.title}
                accessibilityState={{ selected: on }}
                style={{
                  width: (width - 6 - 16 - 8) / 3,
                  paddingVertical: 4,
                  borderRadius: 11,
                  borderWidth: on ? 1.5 : 1,
                  borderColor: on ? G.gold : G.line,
                  backgroundColor: on ? '#FFF4CF' : G.white,
                  alignItems: 'center',
                }}
              >
                {ART[x.art] && <Image source={iconArt(x.art).src} style={{ width: 28, height: 26 }} resizeMode="contain" />}
                <Text
                  maxFontSizeMultiplier={1.0}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{ fontFamily: on ? 'DMSans_700Bold' : FONT_BODY, fontSize: 12, color: on ? SOFT_INK : SOFT_MUTED }}
                >
                  {x.short}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ height: 1, backgroundColor: SOFT_LINE }} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 4 }}
        >
          {list.map((it) => {
            const have = owned(it);
            const full = have > 0 && it.a.a === 'decor';
            const locked = level < it.lvl;
            const off = locked || full || farm.coins < it.cost;
            return (
              <SeedChip key={it.id} dir="right" item={dragOf(it, off)}>
                <Pressable
                  disabled={off}
                  onPress={() => pick(it.a)}
                  style={({ pressed }) => ({
                    width: cell,
                    paddingVertical: 6,
                    paddingHorizontal: 3,
                    borderRadius: 14,
                    borderWidth: pressed ? 1.5 : 1,
                    borderColor: pressed ? G.gold : G.line,
                    backgroundColor: locked ? '#F1E8D4' : G.white,
                    alignItems: 'center',
                    gap: 1,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  })}
                >
                  <View style={{ height: 46, justifyContent: 'center', opacity: off ? 0.45 : 1 }}>
                    {it.wall ? (
                      <Wall kind={it.wall} mask={0} scale={0.62} flowers={it.flowers} />
                    ) : ART[it.art] ? (
                      <Image source={iconArt(it.art).src} style={{ width: 56, height: 46 }} resizeMode="contain" />
                    ) : null}
                  </View>
                  <Text
                    maxFontSizeMultiplier={1.0}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                    style={{ fontFamily: FONT_BOLD, fontSize: 13, lineHeight: 15, color: INK, textAlign: 'center' }}
                  >
                    {it.name}
                  </Text>
                  {locked ? (
                    <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 12, color: '#8A6F4A' }}>
                      Seviye {it.lvl}
                    </Text>
                  ) : full ? (
                    <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 12, color: '#5A6A36' }}>
                      1/1 · kuruldu
                    </Text>
                  ) : (
                    <StatPill art="coin" text={it.cost.toLocaleString('tr-TR')} bad={farm.coins < it.cost} size={12.5} />
                  )}
                  <Text
                    maxFontSizeMultiplier={1.0}
                    numberOfLines={2}
                    style={{ fontFamily: FONT_BODY, fontSize: 12, lineHeight: 14, color: MUTED, textAlign: 'center' }}
                  >
                    {it.sub}
                  </Text>
                  {have > 0 && !full && (
                    <Text
                      maxFontSizeMultiplier={1.0}
                      style={{ position: 'absolute', top: 4, left: 6, fontFamily: 'DMSans_700Bold', fontSize: 12, color: '#7A4A1C' }}
                    >
                      ×{have}
                    </Text>
                  )}
                </Pressable>
              </SeedChip>
            );
          })}
        </ScrollView>
        <Text
          maxFontSizeMultiplier={1.0}
          style={{ color: MUTED, fontFamily: FONT_BODY, fontSize: 12, lineHeight: 15, textAlign: 'center' }}
        >
          {shop === 'crop'
            ? soil
              ? 'Sağa sürükle, tarlaların üstünden geçir'
              : 'Boş tarla yok: çimene dokunup tarla sür'
            : shop === 'animal'
              ? 'Sürükleyip kümese, ağıla ya da kovana bırak'
              : 'Sağa sürükle, boş çimene bırak'}
        </Text>
      </View>
    </View>
  );
}

// Haftalık büyük sipariş: ikisinin birlikte doldurduğu, pazartesi yenilenen büyük hedef.
function BigOrderCard({
  farm,
  now,
  uid,
  partnerName,
  onGive,
}: {
  farm: Farm;
  now: number;
  uid: string;
  partnerName: string;
  onGive: () => void;
}) {
  const o = bigOrderOf(farm, now);
  const left = bigLeft(o);
  const give = bigCanGive(farm, o);
  const total = Object.values(o.items).reduce((a, b) => a + b, 0);
  const got = total - Object.values(left).reduce((a, b) => a + b, 0);
  const ms = weekEnd(now) - now;
  const days = Math.floor(ms / 86_400_000);
  const rest = days >= 1 ? `${days} gün` : timeLeft(ms);
  const mine = o.by[uid] ?? 0;
  const theirs = Object.entries(o.by).reduce((a, [k, n]) => (k === uid ? a : a + n), 0);
  // Tamamlanan sipariş yer kaplamaz: tek satıra iner, dokununca ayrıntısı açılır.
  const [open, setOpen] = useState(false);
  if (o.done && !open)
    return (
      <Pressable
        onPress={() => setOpen(true)}
        style={{
          borderWidth: 1.5,
          borderColor: '#EADBBB',
          backgroundColor: '#FFFFFF',
          borderRadius: 14,
          paddingHorizontal: 10,
          minHeight: 44,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <Image source={ART.pazar.src} style={{ width: 26, height: 26 }} resizeMode="contain" />
        <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, fontFamily: FONT_BOLD, fontSize: 13, color: INK }}>
          Haftalık sipariş tamamlandı
          <Text style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}> · yenisi pazartesi</Text>
        </Text>
        <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: 'DMSans_700Bold', fontSize: 13, color: GREEN }}>
          ✓ {got}/{total}
        </Text>
        <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 14, color: MUTED }}>
          ⌄
        </Text>
      </Pressable>
    );
  return (
    <View style={{ borderWidth: 1.5, borderColor: '#EADBBB', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 10, gap: 7 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Image source={ART.pazar.src} style={{ width: 34, height: 34 }} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <GText size={15}>Haftalık büyük sipariş</GText>
          <Text maxFontSizeMultiplier={1.0} style={{ color: MUTED, fontFamily: FONT_BODY, fontSize: 12 }}>
            {o.done ? 'Tamamlandı · yenisi pazartesi gelir' : `Kasaba pazarı için · ${rest} kaldı`}
          </Text>
        </View>
        <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: 'DMSans_700Bold', fontSize: 13, color: o.done ? GREEN : INK }}>
          {got}/{total}
        </Text>
        {o.done && (
          <Pressable onPress={() => setOpen(false)} hitSlop={10}>
            <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 14, color: MUTED }}>
              ⌃
            </Text>
          </Pressable>
        )}
      </View>
      <SoftBar value={got / Math.max(1, total)} height={10} style={{ alignSelf: 'stretch' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {Object.entries(o.items).map(([k, q]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <StockIcon k={k} w={22} h={22} />
            <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 13, color: left[k] ? INK : GREEN }}>
              {o.given[k] ?? 0}/{q} {PRODUCT_NAME[k] ?? k}
            </Text>
            {left[k] > 0 && !o.done && (
              <Text
                maxFontSizeMultiplier={1.0}
                style={{ fontFamily: FONT_BODY, fontSize: 12, color: (farm.stock[k] ?? 0) > 0 ? GREEN : MUTED }}
              >
                · depoda {farm.stock[k] ?? 0}
              </Text>
            )}
          </View>
        ))}
      </View>
      <Text maxFontSizeMultiplier={1.0} style={{ color: MUTED, fontFamily: FONT_BODY, fontSize: 12 }}>
        Ödül: +{o.coins.toLocaleString('tr-TR')} altın · +{o.xp.toLocaleString('tr-TR')} tecrübe · 2 balta · 1 kazma. İkiniz de katkı
        verirseniz altın +%{Math.round((BIG_BOTH - 1) * 100)}.
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, color: MUTED, fontFamily: FONT_BODY, fontSize: 12 }}>
          {mine || theirs ? `Katkı: sen ${mine} · ${partnerName} ${theirs}` : 'Henüz katkı yok'}
        </Text>
        {!o.done && (
          <Btn kind={give ? 'green' : 'soft'} label={give ? `Depodakini ver (${give})` : 'Depoda yok'} onPress={onGive} disabled={!give} />
        )}
      </View>
    </View>
  );
}

// Sipariş defteri: kasabadaki çiftlerin 3 açık siparişi; depodan teslim edilir, ikisi de katkı verirse ortak hasat sayılır.
// Sipariş tamamlanınca sahibi çift posta kutusuna almaya gelir.
function Orders({
  farm,
  now,
  uid,
  partnerName,
  onClose,
  onDeliver,
  onSkip,
  onBig,
  onGo,
}: {
  farm: Farm;
  now: number;
  uid: string;
  partnerName: string;
  onClose: () => void;
  onDeliver: (id: string) => void;
  onSkip: (id: string) => void;
  onBig: () => void;
  onGo: (tile: number) => void; // eksik ürünün yapıldığı atölyeye git
}) {
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Hazır siparişler (teslim edilebilenler) en üstte; sonra açık olanlar, en sonda yazılmayı bekleyenler.
  const rank = (o: Order) =>
    o.openAt > now ? 3 : o.packed ? 2 : canGive(farm, o) >= Object.values(orderLeft(o)).reduce((a, b) => a + b, 0) ? 0 : 1;
  const list = farm.orders.map((o, k) => ({ o, k })).sort((a, b) => rank(a.o) - rank(b.o) || a.k - b.k);
  const nReady = list.filter((x) => rank(x.o) === 0).length;
  // Eksik ürün bir atölyede yapılıyorsa o atölyenin karesi: "git" düğmesi oraya götürür.
  const makerOf = (k: string) => {
    if (!(k in RECIPES)) return null;
    const st = stationOf(k as RecipeId, farm);
    const tile = farm.tiles.findIndex((x) => x.k === 'decor' && x.item === st);
    return tile >= 0 ? { tile, name: DECOR[st as keyof typeof DECOR].name } : null;
  };
  return (
    <>
      <Head art="posta" title="Sipariş Defteri" onClose={onClose} />
      <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 12.5, color: SOFT_MUTED, marginTop: -4 }}>
        {farm.orders.length
          ? `${farm.orders.filter((o) => o.openAt <= now).length} sipariş açık${nReady ? ` · ${nReady} tanesi hazır` : ''}`
          : ''}
      </Text>
      <ScrollView
        style={{ maxHeight: Math.max(240, win.height - insets.top - insets.bottom - 190), flexGrow: 0 }}
        contentContainerStyle={{ gap: 8, paddingBottom: 6 }}
        showsVerticalScrollIndicator={false}
      >
        <BigOrderCard farm={farm} now={now} uid={uid} partnerName={partnerName} onGive={onBig} />
        {farm.orders.length === 0 && (
          <EmptyState
            art="posta"
            title="Defter henüz boş"
            text="İlk hasadınızdan sonra komşular sipariş yazmaya başlar. Şimdilik tarlaya bir şeyler ekin; siparişler ürün ister."
          />
        )}
        {/* Defter: alttan görünen sayfa yığını, spiral teller, kırmızı kenar çizgisi; her sipariş bir satır öbeği. */}
        {farm.orders.length > 0 && (
          <View style={{ paddingLeft: 9, paddingBottom: 6, paddingRight: 3 }}>
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: 13, right: 0, top: 6, bottom: 0, borderRadius: 10, backgroundColor: '#EFE4CB' }}
            />
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: 11, right: 1.5, top: 3, bottom: 3, borderRadius: 10, backgroundColor: '#F6EDD8' }}
            />
            <View
              style={{
                backgroundColor: '#FFFBEF',
                borderRadius: 10,
                borderTopLeftRadius: 4,
                borderBottomLeftRadius: 4,
                borderWidth: 1,
                borderColor: '#E9DCBC',
                paddingLeft: 34,
                paddingRight: 12,
                paddingVertical: 4,
                ...G_SHADOW,
                shadowOpacity: 0.14,
              }}
            >
              {/* kırmızı kenar çizgisi */}
              <View
                pointerEvents="none"
                style={{ position: 'absolute', left: 26, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(181,98,90,0.4)' }}
              />
              {/* spiral teller ve delikler */}
              <View pointerEvents="none" style={{ position: 'absolute', left: -9, top: 18, bottom: 18, justifyContent: 'space-between' }}>
                {Array.from({ length: Math.max(4, Math.min(12, list.length * 3)) }, (_, k) => (
                  <View key={k} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{ width: 20, height: 6, borderRadius: 3, backgroundColor: '#CDAE62', borderWidth: 1, borderColor: '#B8943F' }}
                    />
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#E4D8BE', marginLeft: -3 }} />
                  </View>
                ))}
              </View>
              {list.map(({ o }, idx) => {
                const open = o.openAt <= now;
                const give = canGive(farm, o);
                const left = orderLeft(o);
                const leftN = Object.values(left).reduce((a, b) => a + b, 0);
                const ready = open && !o.packed && give >= leftN && leftN > 0;
                const missing = Object.keys(left).find((k) => left[k] > (farm.stock[k] ?? 0));
                const maker = missing ? makerOf(missing) : null;
                const mine = o.by.includes(uid);
                const theirs = o.by.some((b) => b !== uid);
                // Kişi başı verilen adet (yeni siparişlerde tutulur; eskilerinde yalnız kimin verdiği bilinir).
                const myN = o.gv?.[uid] ?? 0;
                const theirN = Object.entries(o.gv ?? {}).reduce((a, [k, n]) => a + (k === uid ? 0 : n), 0);
                return (
                  <View
                    key={o.id}
                    style={{
                      paddingVertical: 9,
                      gap: 6,
                      borderTopWidth: idx ? 1 : 0,
                      borderTopColor: '#E2D3B0',
                      opacity: open ? 1 : 0.6,
                    }}
                  >
                    {open ? (
                      <>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                          <View style={{ flex: 1 }}>
                            <GText size={17} lines={2}>
                              {orderWho(o)}
                            </GText>
                            {!!o.special && (
                              <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_TITLE_IT, fontSize: 13, color: SOFT_MUTED }}>
                                özel sipariş
                              </Text>
                            )}
                          </View>
                          {ready && (
                            <View
                              style={{
                                borderWidth: 1.5,
                                borderColor: G.olive,
                                borderRadius: 7,
                                paddingHorizontal: 7,
                                paddingVertical: 1,
                                transform: [{ rotate: '-7deg' }],
                              }}
                            >
                              <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_TITLE, fontSize: 12.5, color: G.olive }}>
                                Hazır
                              </Text>
                            </View>
                          )}
                        </View>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                          <StatPill art="coin" text={o.coins.toLocaleString('tr-TR')} />
                          <StatPill star text={o.xp} />
                          {!!o.tool && <StatPill text={`+1 ${TOOLS[o.tool].name.toLocaleLowerCase('tr-TR')}`} />}
                        </View>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 6 }}>
                          {Object.entries(o.items).map(([k, q]) => {
                            const given = o.given[k] ?? 0;
                            const inStock = farm.stock[k] ?? 0;
                            const ok = given >= q || given + inStock >= q;
                            return (
                              <View key={k} style={{ alignItems: 'center', width: 66 }}>
                                <View style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
                                  <SoftTileBg />
                                  <StockIcon k={k} w={46} h={44} />
                                  {given >= q && (
                                    <View
                                      style={{
                                        position: 'absolute',
                                        right: -5,
                                        top: -5,
                                        width: 20,
                                        height: 20,
                                        borderRadius: 10,
                                        backgroundColor: G.olive,
                                        borderWidth: 1.5,
                                        borderColor: G.white,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                      }}
                                    >
                                      <Ionicons name="checkmark" size={12} color="#fff" />
                                    </View>
                                  )}
                                </View>
                                <StatPill text={`${given}/${q}`} bad={!ok} size={12.5} style={{ marginTop: -9 }} />
                                <Text
                                  maxFontSizeMultiplier={1.0}
                                  numberOfLines={1}
                                  adjustsFontSizeToFit
                                  minimumFontScale={0.85}
                                  style={{ fontFamily: FONT_BODY, fontSize: 12, color: SOFT_MUTED, marginTop: 2, maxWidth: 68 }}
                                >
                                  {given >= q ? (PRODUCT_NAME[k] ?? k) : `depoda ${inStock}`}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                        {/* Katkı: siparişe kim ürün verdi. İki partner ayrı, ikisi de okunur: veren dolu renkte, vermeyen açık zeminde. */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: GAME_FONT, fontSize: 12, color: SOFT_MUTED }}>
                            Katkı
                          </Text>
                          {[
                            { on: mine, text: 'Sen', color: G.rose, n: myN },
                            { on: theirs, text: partnerName, color: G.olive, n: theirN },
                          ].map((c) => (
                            <View
                              key={c.text}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 5,
                                height: 26,
                                paddingLeft: 4,
                                paddingRight: 10,
                                borderRadius: 13,
                                backgroundColor: c.on ? c.color : G.white,
                                borderWidth: 1,
                                borderColor: c.color,
                                flexShrink: 1,
                              }}
                            >
                              <View
                                style={{
                                  width: 18,
                                  height: 18,
                                  borderRadius: 9,
                                  backgroundColor: c.on ? '#FFFFFF' : c.color,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Ionicons name={c.on ? 'checkmark' : 'time-outline'} size={12} color={c.on ? c.color : '#fff'} />
                              </View>
                              <Text
                                maxFontSizeMultiplier={1.0}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.85}
                                style={{ fontFamily: GAME_FONT, fontSize: 12.5, color: c.on ? '#FFFFFF' : SOFT_INK, flexShrink: 1 }}
                              >
                                {c.on ? (c.n ? `${c.text} · ${c.n} ürün` : `${c.text} verdi`) : `${c.text} bekleniyor`}
                              </Text>
                            </View>
                          ))}
                        </View>
                        {/* Aksiyonlar öncelik sırasıyla: sağda asıl iş (Teslim et / Depodakini ver), ortada atölyeye git,
                            solda en zayıf görünen Geri çevir (verilenler depoya döner, yenisi 20 dakika sonra yazılır). */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          {!o.packed && (
                            <Pressable
                              onPress={() => onSkip(o.id)}
                              hitSlop={10}
                              accessibilityRole="button"
                              accessibilityLabel="Siparişi geri çevir"
                              style={({ pressed }) => ({ paddingVertical: 8, paddingRight: 4, opacity: pressed ? 0.5 : 1 })}
                            >
                              <Text
                                maxFontSizeMultiplier={1.0}
                                style={{ fontFamily: GAME_FONT, fontSize: 13, color: SOFT_MUTED, textDecorationLine: 'underline' }}
                              >
                                Geri çevir
                              </Text>
                            </Pressable>
                          )}
                          <View style={{ flex: 1 }} />
                          {maker && !o.packed && !ready && (
                            <SoftButton kind="wood" height={38} size={13} label={`${maker.name} ›`} onPress={() => onGo(maker.tile)} />
                          )}
                          {o.packed ? (
                            <StatPill text="Girişte bekliyorlar" />
                          ) : give ? (
                            <SoftButton
                              kind="green"
                              height={ready ? 42 : 38}
                              size={ready ? 15 : 13.5}
                              label={ready ? 'Teslim et' : `Depodakini ver (${give})`}
                              onPress={() => onDeliver(o.id)}
                              style={ready ? { minWidth: 124 } : undefined}
                            />
                          ) : (
                            !maker && <StatPill text="Depoda yok" bad />
                          )}
                        </View>
                      </>
                    ) : (
                      <Text
                        maxFontSizeMultiplier={1.0}
                        style={{ color: SOFT_MUTED, fontFamily: FONT_TITLE_IT, fontSize: 14, textAlign: 'center' }}
                      >
                        Yeni sipariş {timeLeft(o.openAt - now)} sonra yazılacak
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </>
  );
}

// Not Ağacı: evin yanındaki ağaç. Kısa notlar; yalnız ikiniz görürsünüz.
// Mutfak: depodaki ürünlerden tarif işe konur, süresi dolunca buradan toplanır. Aynı anda birkaç iş (seviyeyle artar).
// Atölye listesi: kurulu atölyeler ve durumları; dokununca o atölyenin üretim paneli açılır.
// ---------- Kış Şenliği ----------
// Sıradaki kutuyu bu kişi şu an açabilir mi (çubuktaki kırmızı nokta için; kurallar farm.ts festBox ile aynı).
// Albümde alınmayı bekleyen rozet ya da yıldız var mı (düğmedeki nokta)
function albumReady(farm: Farm) {
  return (
    (Object.keys(BADGES) as BadgeFam[]).some((k) => badgeReady(farm, k)) || Object.keys(farm.hv ?? {}).some((k) => masterReady(farm, k))
  );
}
const TIER_COLOR = [
  ['#B9825A', '#F6E3D2'],
  ['#A9B0B6', '#EEF1F3'],
  ['#D2AD57', '#FFF1C4'],
  ['#7FB8C9', '#E4F5FA'],
];
// Rozet Albümü ve Ustalık: uzun vadeli hedefler. Rozetler ortak işlerin sayısıyla, yıldızlar ürün başına hasatla dolar.
function AlbumPanel(p: { farm: Farm; onBadge: (fam: BadgeFam) => void; onMaster: (key: string) => void; onClose: () => void }) {
  const { farm } = p;
  const [tab, setTab] = useState<'rozet' | 'ekin' | 'ciftlik' | 'mutfak'>('rozet');
  const fams = Object.keys(BADGES) as BadgeFam[];
  const got = fams.reduce((a, k) => a + (farm.bdg?.[k] ?? 0), 0);
  const catOf = (k: string) => (k in RECIPES ? 'mutfak' : k in CROPS || k in TREES ? 'ekin' : 'ciftlik');
  const list = tab === 'rozet' ? [] : COLLECTION.filter((k) => catOf(k) === tab);
  // alınabilir olanlar üstte, sonra en çok ilerleyenler
  list.sort((a, b) => Number(masterReady(farm, b)) - Number(masterReady(farm, a)) || (farm.hv?.[b] ?? 0) - (farm.hv?.[a] ?? 0));
  const tabs: [typeof tab, string][] = [
    ['rozet', 'Rozetler'],
    ['ekin', 'Ekin'],
    ['ciftlik', 'Çiftlik'],
    ['mutfak', 'Mutfak'],
  ];
  return (
    <>
      <Head title="Albüm" onClose={p.onClose} />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <StatPill text={`🏅 ${got}/${fams.length * 4} rozet`} size={12.5} />
        <StatPill text={`★ ${starsOf(farm)}/${COLLECTION.length * 3} yıldız`} size={12.5} />
      </View>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {tabs.map(([id, title]) => {
          const on = id === tab;
          return (
            <Pressable
              key={id}
              onPress={() => setTab(id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={{
                flex: 1,
                minHeight: 40,
                justifyContent: 'center',
                borderRadius: 11,
                borderWidth: on ? 1.5 : 1,
                borderColor: on ? G.gold : G.line,
                backgroundColor: on ? '#FFF4CF' : G.white,
                alignItems: 'center',
              }}
            >
              <Text
                maxFontSizeMultiplier={1.0}
                style={{ fontFamily: on ? FONT_BOLD : FONT_BODY, fontSize: 13, color: on ? SOFT_INK : SOFT_MUTED }}
              >
                {title}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {tab === 'rozet' ? (
        fams.map((fam) => {
          const b = BADGES[fam];
          const tier = farm.bdg?.[fam] ?? 0;
          const have = badgeCount(farm, fam);
          const ready = badgeReady(farm, fam);
          const next = b.at[Math.min(tier, b.at.length - 1)];
          const rw = BADGE_REWARD[Math.min(tier, 3)];
          return (
            <View
              key={fam}
              style={{
                backgroundColor: G.white,
                borderWidth: 1,
                borderColor: ready ? G.gold : G.line,
                borderRadius: 16,
                padding: 10,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, fontFamily: FONT_BOLD, fontSize: 14, color: INK }}>
                  {b.name}
                  <Text style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}> · {b.sub}</Text>
                </Text>
                <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}>
                  {tier >= 4 ? 'tamam' : `${have.toLocaleString('tr-TR')} / ${next.toLocaleString('tr-TR')}`}
                </Text>
              </View>
              <View style={{ flexDirection: 'row' }}>
                {b.at.map((n, k) => {
                  const on = k < tier;
                  return (
                    <View key={k} style={{ flex: 1, alignItems: 'center', gap: 1, opacity: on || (k === tier && ready) ? 1 : 0.42 }}>
                      <View
                        style={{
                          width: 50,
                          height: 50,
                          borderRadius: 25,
                          borderWidth: 3,
                          borderColor: TIER_COLOR[k][0],
                          backgroundColor: on ? TIER_COLOR[k][1] : '#F4EEDF',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {on ? (
                          <Image source={iconArt(b.art).src} style={{ width: 30, height: 30 }} resizeMode="contain" />
                        ) : (
                          <Ionicons name="lock-closed" size={16} color="#A99A80" />
                        )}
                      </View>
                      <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 12, color: INK }}>
                        {n.toLocaleString('tr-TR')}
                      </Text>
                      <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}>
                        {BADGE_TIER[k]}
                      </Text>
                    </View>
                  );
                })}
              </View>
              {ready ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <StatPill art="coin" text={`+${rw.coins.toLocaleString('tr-TR')}`} size={12.5} />
                  {!!rw.gems && <StatPill art="elmas" text={`+${rw.gems}`} size={12.5} />}
                  <View style={{ flex: 1 }} />
                  <Btn kind="green" label={`${BADGE_TIER[tier]} rozeti al`} onPress={() => p.onBadge(fam)} />
                </View>
              ) : (
                tier < 4 && <SoftBar value={Math.min(1, have / Math.max(1, next))} height={8} style={{ alignSelf: 'stretch' }} />
              )}
            </View>
          );
        })
      ) : (
        <>
          <Note>
            Her ürün {MASTER_AT.map((n) => n.toLocaleString('tr-TR')).join(' / ')} hasatta bir yıldız alır: +100 altın, +300 altın, +1
            elmas. Sayaç bugünden itibaren işler; fiyat ve süreler değişmez.
          </Note>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {list.map((k) => {
              const st = farm.mst?.[k] ?? 0;
              const have = farm.hv?.[k] ?? 0;
              const ready = masterReady(farm, k);
              return (
                <Pressable
                  key={k}
                  disabled={!ready}
                  onPress={() => p.onMaster(k)}
                  style={{
                    width: '31.8%',
                    backgroundColor: ready ? '#FFF4CF' : G.white,
                    borderWidth: ready || st >= 3 ? 1.5 : 1,
                    borderColor: ready || st >= 3 ? G.gold : G.line,
                    borderRadius: 14,
                    paddingVertical: 7,
                    paddingHorizontal: 3,
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <StockIcon k={k} w={44} h={38} />
                  <Text
                    maxFontSizeMultiplier={1.0}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                    style={{ fontFamily: FONT_BOLD, fontSize: 13, color: INK }}
                  >
                    {PRODUCT_NAME[k] ?? k}
                  </Text>
                  <Text maxFontSizeMultiplier={1.0} style={{ fontSize: 14, letterSpacing: 1, color: '#E2D0A8' }}>
                    <Text style={{ color: G.gold }}>{'★'.repeat(st)}</Text>
                    {'★'.repeat(3 - st)}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.0}
                    style={{ fontFamily: ready ? FONT_BOLD : FONT_BODY, fontSize: 12, color: ready ? '#5A6A36' : MUTED }}
                  >
                    {ready
                      ? 'Yıldızı al'
                      : st >= 3
                        ? `${have.toLocaleString('tr-TR')} hasat`
                        : `${have.toLocaleString('tr-TR')} / ${MASTER_AT[st].toLocaleString('tr-TR')}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </>
  );
}
function festBoxReady(farm: Farm, now: number, uid: string) {
  const st = farm.fest?.id === FEST.id ? farm.fest : null;
  if (!festOn(now) || (st?.n ?? 0) >= FEST_BOXES.length) return false;
  const day = festDay(now);
  if (st?.last === day) return false;
  return !(st && st.by === uid && Date.parse(day) - Date.parse(st.last) < 2 * 86400000);
}
const festBoxText = (b: (typeof FEST_BOXES)[number]) =>
  [
    b.coins ? `${b.coins.toLocaleString('tr-TR')} altın` : '',
    b.gems ? `${b.gems} elmas` : '',
    b.decor ? `${DECOR[b.decor].name} (depoda)` : '',
  ]
    .filter(Boolean)
    .join(' + ');

// Kar taneleri: ekran katmanında, yerel sürücüyle düşer; çiftliğin çizimine ve dokunuşlara karışmaz.
// Üç derinlik: uzaktaki taneler küçük, soluk ve yavaş; yakındakiler iri ve hızlıdır. Hepsi hafif rüzgârla yana sürüklenir,
// düşerken sağa sola salınır; aynı hizada ve aynı anda düşmesinler diye başlangıçları dağıtılmıştır.
const FLAKES = Array.from({ length: 54 }, (_, i) => {
  const depth = i % 3; // 0 uzak, 1 orta, 2 yakın
  const big = i % 9 === 4; // arada iri, yumuşak lapa taneler
  return {
    x: ((i * 53 + 17) % 100) / 100,
    s: big ? 9 + (i % 3) : [1.6, 3, 4.6][depth] + ((i * 7) % 3) * 0.6,
    d: (big ? 9500 : [17000, 12000, 7800][depth]) + ((i * 911) % 4200),
    delay: (i * 677) % 11000,
    sway: 6 + ((i * 13) % 18),
    // rüzgâr hep aynı yöne eser ama her tane farklı sürüklenir; yakındakiler daha çok savrulur
    wind: 18 + depth * 22 + ((i * 29) % 26),
    o: big ? 0.5 : [0.38, 0.66, 0.95][depth],
  };
});
function Flake({ f, w, h }: { f: (typeof FLAKES)[number]; w: number; h: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: f.d, easing: Easing.linear, useNativeDriver: true }));
    const t = setTimeout(() => a.start(), f.delay);
    return () => {
      clearTimeout(t);
      a.stop();
    };
  }, [v, f]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: f.x * (w + f.wind) - f.wind,
        top: -12,
        width: f.s,
        height: f.s,
        borderRadius: f.s / 2,
        backgroundColor: '#FFFFFF',
        // düşmeye başlarken belirir, yere yaklaşırken söner (ekranın kenarında birden kaybolmaz)
        opacity: v.interpolate({ inputRange: [0, 0.06, 0.9, 1], outputRange: [0, f.o, f.o, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, h + 24] }) },
          {
            translateX: v.interpolate({
              inputRange: [0, 0.25, 0.5, 0.75, 1],
              outputRange: [0, f.wind * 0.25 + f.sway, f.wind * 0.5, f.wind * 0.75 + f.sway, f.wind],
            }),
          },
        ],
      }}
    />
  );
}
const Snow = memo(function Snow({ w, h }: { w: number; h: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 5 }}>
      {FLAKES.map((f, i) => (
        <Flake key={i} f={f} w={w} h={h} />
      ))}
    </View>
  );
});

function FestPanel(p: {
  farm: Farm;
  now: number;
  uid: string;
  partnerName: string;
  together: boolean;
  snow: boolean;
  onSnow: () => void;
  onOpen: () => void;
  onClose: () => void;
}) {
  const st = p.farm.fest?.id === FEST.id ? p.farm.fest : { id: FEST.id, n: 0, last: '', by: '' };
  const total = FEST_BOXES.length;
  const done = st.n >= total;
  const day = festDay(p.now);
  const today = st.last === day;
  const partnerTurn = !today && !!st.last && st.by === p.uid && Date.parse(day) - Date.parse(st.last) < 2 * 86400000;
  const lastBox = st.n === total - 1;
  const can = !done && !today && !partnerTurn && (!lastBox || p.together);
  const info = done
    ? 'Bütün kutuları açtınız. Süsleriniz depoda; Düzenle’den çiftliğe koyabilirsiniz.'
    : today
      ? 'Bugünün kutusu açıldı. Yarın yeni kutu var.'
      : partnerTurn
        ? `Bu kutunun sırası ${p.partnerName}’de. Yarına kadar açmazsa sen açabilirsin.`
        : lastBox && !p.together
          ? `Son kutu, ${p.partnerName} de çiftlikteyken açılır. İçinde yılbaşı ağacı var.`
          : lastBox
            ? 'Son kutu: ikiniz de buradasınız, birlikte açın.'
            : 'Bugünün kutusu seni bekliyor.';
  return (
    <>
      <Head art="k_hediye" title={`${FEST.name} · ${festDaysLeft(p.now)} gün`} onClose={p.onClose} />
      <Note>Her gün bir kutu; bir gün sen açarsın, bir gün partnerin. Kaçırılan gün yanmaz.</Note>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {FEST_BOXES.map((b, k) => {
          const open = k < st.n;
          const next = k === st.n;
          return (
            <View
              key={k}
              style={{
                width: '15.4%',
                aspectRatio: 1,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: open ? '#E9EFD9' : next ? '#FBF0CF' : '#FFFDF6',
                borderWidth: next ? 2 : 1,
                borderColor: open ? '#6C7E43' : next ? '#D2AD57' : '#E2D0A8',
                opacity: open || next ? 1 : 0.55,
              }}
            >
              {open ? (
                <Ionicons name="checkmark" size={18} color="#5A6A36" />
              ) : (
                <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_TITLE, fontSize: 17, color: '#5B3A26' }}>
                  {k + 1}
                </Text>
              )}
            </View>
          );
        })}
      </View>
      <View
        style={{
          backgroundColor: '#FFFDF6',
          borderWidth: 1,
          borderColor: can ? '#D2AD57' : '#E2D0A8',
          borderRadius: 14,
          padding: 12,
          gap: 8,
        }}
      >
        <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 15, color: INK }}>
          {done ? 'Takvim tamamlandı' : `${st.n + 1}. kutu`}
        </Text>
        <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED }}>
          {info}
        </Text>
        {st.n > 0 && (
          <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 13, color: '#5A6A36' }}>
            Son açılan kutudan çıkan: {festBoxText(FEST_BOXES[st.n - 1])}
          </Text>
        )}
        {can && <Btn label="Kutuyu aç" onPress={p.onOpen} />}
      </View>
      <Note>Şenlik süsleri evinizin çevresine kendiliğinden gelir, şenlik bitince kalkar. Kutulardan çıkan süsler kalıcıdır.</Note>
      <Btn kind="soft" label={p.snow ? 'Kar yağışı: açık' : 'Kar yağışı: kapalı'} onPress={p.onSnow} />
    </>
  );
}

function Workshops({ farm, now, onClose, onPick }: { farm: Farm; now: number; onClose: () => void; onPick: (tile: number) => void }) {
  const level = levelOf(xpOf(farm)).level;
  const rows = farm.tiles
    .map((x, k) => (x.k === 'decor' && DECOR[x.item].station ? { k, st: x.item as Station } : null))
    .filter((x): x is { k: number; st: Station } => !!x)
    .map((x) => {
      const jobs = stationJobs(farm, x.st);
      const ready = jobs.filter((j) => j.ready <= now).length;
      const next = jobs.filter((j) => j.ready > now).sort((a, b) => a.ready - b.ready)[0];
      return { ...x, jobs: jobs.length, ready, next, slots: stationSlots(x.st, level) };
    })
    .sort((a, b) => b.ready - a.ready);
  return (
    <>
      <Head title="Atölyeler" onClose={onClose} />
      <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={{ gap: 8 }}>
        {rows.map((r) => (
          <Pressable
            key={r.k}
            onPress={() => onPick(r.k)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F6EFE6', borderRadius: 14, padding: 10 }}
          >
            <StockIcon k={r.st} w={40} h={36} />
            <View style={{ flex: 1 }}>
              <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 14, color: INK }}>
                {STATIONS[r.st].name}
              </Text>
              <Text
                maxFontSizeMultiplier={1.0}
                style={{ fontFamily: FONT_BODY, fontSize: 12, color: r.ready ? GREEN : MUTED, fontWeight: r.ready ? '800' : '400' }}
              >
                {r.ready
                  ? `${r.ready} ürün hazır, topla`
                  : r.next
                    ? `Üretimde · ${timeLeft(r.next.ready - now)} sonra hazır`
                    : `Boş · ${r.slots} ${STATIONS[r.st].slot}`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={MUTED} />
          </Pressable>
        ))}
      </ScrollView>
      <Btn kind="soft" label="Yeni atölye al" onPress={() => onPick(-1)} />
    </>
  );
}

function Kitchen({
  farm,
  level,
  now,
  station = 'mutfak',
  onCook,
  onCollect,
}: {
  farm: Farm;
  level: number;
  now: number;
  station?: Station;
  onCook: (r: RecipeId) => void;
  onCollect: () => void;
}) {
  const jobs = stationJobs(farm, station);
  const slots = Math.max(stationSlots(station, level), jobs.length);
  const full = jobs.length >= slots;
  const ready = jobs.filter((j) => j.ready <= now).length;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {Array.from({ length: slots }, (_, k) => {
          const j = jobs[k];
          const done = !!j && j.ready <= now;
          return (
            <View
              key={k}
              style={{ flex: 1, maxWidth: 62, aspectRatio: UI.slot.w / UI.slot.h, alignItems: 'center', justifyContent: 'center' }}
            >
              <SoftTileBg />
              {j && (
                <>
                  <StockIcon k={j.recipe} w={30} h={28} />
                  <GText size={10} color={done ? '#3F7A1E' : WOOD_INK} style={{ lineHeight: 12 }}>
                    {done ? 'Hazır' : timeLeft(j.ready - now)}
                  </GText>
                </>
              )}
            </View>
          );
        })}
      </View>
      {ready > 0 ? (
        <Btn kind="accent" label={`Hazır olanları topla (${ready})`} onPress={onCollect} />
      ) : (
        !jobs.length && <Note>Bir tarif seç; süresi dolunca buradan toplanır.</Note>
      )}
      <ScrollView style={{ maxHeight: 200 }} contentContainerStyle={{ gap: 8 }}>
        {(Object.keys(RECIPES) as RecipeId[])
          .filter((id) => stationOf(id, farm) === station)
          .sort((x, y) => RECIPES[x].lvl - RECIPES[y].lvl)
          // Liste uzamasın: açılmış tarifler ve sıradaki iki kilitli tarif görünür.
          .filter((id, k, all) => RECIPES[id].lvl <= level || all.filter((q) => RECIPES[q].lvl > level).indexOf(id) < 2)
          .map((id) => {
            const r = RECIPES[id];
            const locked = level < r.lvl;
            const ok = !locked && !full && hasAll(farm, r.needs);
            return (
              <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: locked ? 0.5 : 1 }}>
                <StockIcon k={id} w={34} h={34} />
                <View style={{ flex: 1 }}>
                  <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BOLD, fontSize: 13, color: INK }}>
                    {r.name} · {r.sell} altın · {timeLeft(r.mins * MIN)}
                    {(farm.stock[id] ?? 0) > 0 ? ` · depoda ${farm.stock[id]}` : ''}
                  </Text>
                  {locked ? (
                    <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}>
                      {r.lvl}. seviyede açılır
                    </Text>
                  ) : (
                    <>
                      {/* Malzemeler: her biri resmiyle ve "depoda/gereken" sayısıyla; yeten yeşil, eksik kırmızı. */}
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 3 }}>
                        {Object.entries(r.needs).map(([k, q]) => {
                          const have = farm.stock[k] ?? 0;
                          const enough = have >= q;
                          return (
                            <View
                              key={k}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 3,
                                paddingHorizontal: 6,
                                paddingVertical: 2,
                                borderRadius: 10,
                                backgroundColor: enough ? '#EEF2DC' : '#FBE9E4',
                              }}
                            >
                              <StockIcon k={k} w={16} h={16} />
                              <Text
                                maxFontSizeMultiplier={1.0}
                                style={{ fontSize: 12, fontFamily: FONT_BOLD, color: enough ? GREEN : '#C7354F' }}
                              >
                                {PRODUCT_NAME[k]} {have.toLocaleString('tr-TR')}/{q}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                      {/* Eksik malzeme nereden gelir: tek tek, açıkça. */}
                      {Object.entries(r.needs)
                        .filter(([k, q]) => (farm.stock[k] ?? 0) < q)
                        .map(([k, q]) => (
                          <Text
                            key={k}
                            maxFontSizeMultiplier={1.0}
                            style={{ fontFamily: FONT_BODY, fontSize: 12, color: '#C7354F', marginTop: 2 }}
                          >
                            {q - (farm.stock[k] ?? 0)} {PRODUCT_NAME[k].toLocaleLowerCase('tr-TR')} eksik · {sourceOf(k, farm)}
                          </Text>
                        ))}
                    </>
                  )}
                </View>
                <Btn
                  kind={ok ? 'green' : 'soft'}
                  label={ok ? 'Başlat' : locked ? 'Kilitli' : full ? 'Dolu' : 'Eksik'}
                  disabled={!ok}
                  onPress={() => onCook(id)}
                />
              </View>
            );
          })}
      </ScrollView>
    </>
  );
}

// Hediye sepeti: depodan hazırlanır, partnere gider. Partner açınca çiftlik altın, çift puan kazanır; ortak hasat sayılır.
function Baskets({
  farm,
  now,
  uid,
  partnerName,
  onGift,
  onOpen,
}: {
  farm: Farm;
  now: number;
  uid: string;
  partnerName: string;
  onGift: (b: BasketId, msg?: string) => void;
  onOpen: (id: string) => void;
}) {
  const incoming = (farm.gifts ?? []).filter((g) => g.from !== uid);
  const wait = giftWait(farm, uid, now);
  const [note, setNote] = useState(''); // sepete iliştirilecek kısa not
  const [opening, setOpening] = useState<Gift | null>(null); // açılış animasyonu gösterilen sepet
  // Gelen sepet hafifçe sallanır: açılmayı bekleyen bir paket olduğu belli olur.
  const wig = useRef(new Animated.Value(0)).current;
  const has = incoming.length > 0;
  useEffect(() => {
    if (!has) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(wig, { toValue: 1, duration: 110, useNativeDriver: true }),
        Animated.timing(wig, { toValue: -1, duration: 220, useNativeDriver: true }),
        Animated.timing(wig, { toValue: 0, duration: 110, useNativeDriver: true }),
        Animated.delay(1400),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [has, wig]);
  return (
    <>
      {incoming.map((g) => (
        <View
          key={g.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            padding: 12,
            borderRadius: 18,
            backgroundColor: '#FFF7DC',
            borderWidth: 1.5,
            borderColor: G.gold,
            ...G_SHADOW,
            shadowColor: '#C9A24B',
            shadowOpacity: 0.35,
          }}
        >
          <Animated.View style={{ transform: [{ rotate: wig.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] }) }] }}>
            <StockIcon k={BASKETS[g.kind].art} w={72} h={68} />
          </Animated.View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_TITLE_IT, fontSize: 13, color: SOFT_MUTED }}>
              {partnerName} sana gönderdi{g.msg ? ' · içinde bir not var' : ''}
            </Text>
            <GText size={18} lines={2}>
              {BASKETS[g.kind].name}
            </GText>
          </View>
          <SoftButton kind="gold" label="Aç" onPress={() => setOpening(g)} style={{ minWidth: 64 }} />
        </View>
      ))}
      <Note>
        {wait === 'pending'
          ? `Gönderdiğin sepet ${partnerName} açınca ödüle dönüşecek. O açmadan yenisi gönderilmez.`
          : wait === 'day'
            ? 'Bugünkü sepetini gönderdin; yarın yenisini hazırlayabilirsin.'
            : `Sepeti hazırla, ${partnerName} açsın: çiftliğe altın, ikinize puan gelir ve ortak hasat sayılır. Günde bir sepet.`}
      </Note>
      {opening && (
        <GiftOpen
          gift={opening}
          partnerName={partnerName}
          onDone={() => {
            onOpen(opening.id);
            setOpening(null);
          }}
        />
      )}
      {/* Sepete not: gönderdiğin sepetle gider, partnerin sepeti açınca okur. */}
      {!wait && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            minHeight: 42,
            borderRadius: 14,
            backgroundColor: G.white,
            borderWidth: 1,
            borderColor: G.line,
            paddingHorizontal: 12,
          }}
        >
          <Ionicons name="create-outline" size={17} color="#A8926E" />
          <TextInput
            value={note}
            onChangeText={(t) => setNote(t.slice(0, 80))}
            placeholder={`${partnerName} için kısa bir not (isteğe bağlı)`}
            placeholderTextColor="#A8926E"
            maxLength={80}
            returnKeyType="done"
            maxFontSizeMultiplier={1.1}
            style={{ flex: 1, fontFamily: FONT_BODY, fontSize: 14, color: SOFT_INK, paddingVertical: 8 }}
          />
          {!!note && (
            <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 12, color: SOFT_MUTED }}>
              {80 - note.length}
            </Text>
          )}
        </View>
      )}
      {/* Koleksiyon kartları: her sepet kendi büyük görseli, ödülleri ve malzeme yuvalarıyla; yana kaydırılır. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, marginHorizontal: -14 }}
        contentContainerStyle={{ gap: 10, paddingHorizontal: 14, paddingVertical: 6 }}
      >
        {(Object.keys(BASKETS) as BasketId[]).map((id) => {
          const b = BASKETS[id];
          const all = hasAll(farm, b.needs);
          const ok = !wait && all;
          return (
            <View
              key={id}
              style={{
                width: 176,
                borderRadius: 18,
                backgroundColor: G.white,
                borderWidth: 1,
                borderColor: all ? G.gold : G.line,
                padding: 10,
                alignItems: 'center',
                gap: 6,
                ...G_SHADOW,
                shadowOpacity: 0.12,
              }}
            >
              <View
                style={{
                  alignSelf: 'stretch',
                  height: 104,
                  borderRadius: 14,
                  backgroundColor: '#F6EDD8',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    bottom: 9,
                    width: 70,
                    height: 11,
                    borderRadius: 6,
                    backgroundColor: 'rgba(70,45,20,0.16)',
                  }}
                />
                <StockIcon k={b.art} w={96} h={90} />
              </View>
              <GText size={17} lines={1}>
                {b.name}
              </GText>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                <StatPill art="coin" text={b.coins} size={12.5} />
                <StatPill art="kalpaltin" text={b.points} size={12.5} />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, rowGap: 4, minHeight: 60 }}>
                {Object.entries(b.needs).map(([k, q]) => {
                  const have = farm.stock[k] ?? 0;
                  return (
                    <View key={k} style={{ alignItems: 'center' }}>
                      <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
                        <SoftTileBg radius={11} />
                        <StockIcon k={k} w={32} h={32} />
                      </View>
                      <StatPill text={`${have > 99 ? '99+' : have}/${q}`} bad={have < q} size={12} style={{ marginTop: -8 }} />
                    </View>
                  );
                })}
              </View>
              <SoftButton
                kind={ok ? 'green' : 'soft'}
                label={ok ? 'Gönder' : wait ? 'Bekle' : 'Malzeme eksik'}
                disabled={!ok}
                onPress={() => {
                  onGift(id, note);
                  setNote('');
                }}
                style={{ alignSelf: 'stretch' }}
              />
            </View>
          );
        })}
      </ScrollView>
    </>
  );
}

// Sepet açılışı: sepet sallanır, büyüyüp açılır, çevresine ışık saçılır; sonra not ve ödüller belirir.
// "Harika" deyince sepet gerçekten açılır (altın ve puan o an kazanılır).
function GiftOpen({ gift, partnerName, onDone }: { gift: Gift; partnerName: string; onDone: () => void }) {
  const b = BASKETS[gift.kind];
  const v = useRef(new Animated.Value(0)).current;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      setOpen(true);
      sfx('altin');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    });
  }, [v]);
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <Modal transparent animationType="fade" onRequestClose={onDone}>
      <View style={{ flex: 1, backgroundColor: 'rgba(40,28,14,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ width: 190, height: 190, alignItems: 'center', justifyContent: 'center' }}>
          {rays.map((deg) => (
            <Animated.View
              key={deg}
              style={{
                position: 'absolute',
                width: 6,
                height: 34,
                borderRadius: 3,
                backgroundColor: '#FFE9A0',
                opacity: v.interpolate({ inputRange: [0, 0.55, 0.7, 1], outputRange: [0, 0, 1, 0.55] }),
                transform: [
                  { rotate: `${deg}deg` },
                  { translateY: v.interpolate({ inputRange: [0, 0.55, 1], outputRange: [-30, -30, -96] }) },
                ],
              }}
            />
          ))}
          <Animated.View
            style={{
              transform: [
                {
                  rotate: v.interpolate({
                    inputRange: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 1],
                    outputRange: ['0deg', '-9deg', '9deg', '-9deg', '9deg', '0deg', '0deg'],
                  }),
                },
                { scale: v.interpolate({ inputRange: [0, 0.5, 0.68, 0.8, 1], outputRange: [0.8, 0.9, 1.3, 1.1, 1.15] }) },
              ],
            }}
          >
            <StockIcon k={b.art} w={150} h={140} />
          </Animated.View>
        </View>
        {open && (
          <SoftPanel style={{ alignItems: 'center', gap: 8, minWidth: 250, maxWidth: 330 }}>
            <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_TITLE_IT, fontSize: 14, color: SOFT_MUTED }}>
              {partnerName} senin için hazırladı
            </Text>
            <GText size={21} lines={2} style={{ textAlign: 'center' }}>
              {b.name}
            </GText>
            {!!gift.msg && (
              <View
                style={{
                  backgroundColor: '#FFFBEF',
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: G.line,
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                }}
              >
                <Text
                  maxFontSizeMultiplier={1.15}
                  style={{ fontFamily: FONT_TITLE_IT, fontSize: 17, lineHeight: 24, color: SOFT_INK, textAlign: 'center' }}
                >
                  “{gift.msg}”
                </Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <StatPill art="coin" text={`+${b.coins}`} size={15} />
              <StatPill art="kalpaltin" text={`+${b.points}`} size={15} />
              <StatPill star text={`+${b.xp}`} size={15} />
            </View>
            <SoftButton label="Harika" onPress={onDone} style={{ alignSelf: 'stretch', marginTop: 4 }} />
          </SoftPanel>
        )}
      </View>
    </Modal>
  );
}

function NoteTree({
  farm,
  now,
  uid,
  partnerName,
  onClose,
  onNote,
}: {
  farm: Farm;
  now: number;
  uid: string;
  partnerName: string;
  onClose: () => void;
  onNote: (text: string) => void;
}) {
  const [text, setText] = useState('');
  const leftToday = NOTES_PER_DAY - notesToday(farm, uid, now);
  return (
    <>
      <Head art="tree" title="Not Ağacı" onClose={onClose} />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={farm.notes.length ? 'Bir not as…' : 'İlk notu sen as: “Bugün seni düşündüm.”'}
          placeholderTextColor={MUTED}
          maxLength={NOTE_MAX}
          multiline
          style={{
            flex: 1,
            minHeight: 44,
            maxHeight: 90,
            borderWidth: 1,
            borderColor: '#E2D0A8',
            borderRadius: 12,
            padding: 10,
            color: INK,
            fontFamily: FONT_BODY,
            fontSize: 14,
          }}
        />
        <Btn
          label="As"
          disabled={!text.trim() || leftToday <= 0}
          onPress={() => {
            onNote(text);
            setText('');
          }}
        />
      </View>
      <ScrollView style={{ maxHeight: 170 }} contentContainerStyle={{ gap: 6 }}>
        {farm.notes.length === 0 && <Note>Ağaç boş. Birbirinize kısa notlar bırakın; yalnız ikiniz görürsünüz.</Note>}
        {farm.notes.map((n, k) => {
          const mine = n.by === uid;
          return (
            <View
              key={k}
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                backgroundColor: mine ? '#EAF6DF' : '#FFF4E6',
                borderRadius: 12,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Text maxFontSizeMultiplier={1.0} style={{ color: INK, fontFamily: FONT_BODY, fontSize: 14 }}>
                {n.text}
              </Text>
              <Text
                maxFontSizeMultiplier={1.0}
                style={{ color: MUTED, fontFamily: FONT_BODY, fontSize: 12, textAlign: mine ? 'right' : 'left' }}
              >
                {mine ? 'sen' : partnerName} · {ago(now - n.at)}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </>
  );
}
