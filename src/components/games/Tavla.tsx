import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppWidth } from '../../lib/layout';
import { Animated, Easing, Image, PanResponder, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Polygon, Rect, Stop } from 'react-native-svg';
import { botTavla, commitTavla, partnerJoined, rollTavla, sideOf, type GameProps } from '../../lib/games';
import { notifyTurn, setGameOpen } from '../../lib/push';
import { useL, useLang, type Lang } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { setSfxMuted, sfx, sfxMuted } from '../../lib/sfx';
import { CallButton } from '../CallButton';
import { BAR, diceOf, flipMove, legalMoves, OFF, pipCount, play, toView, type Move, type View as TView } from '../../lib/tavla';
import { useTheme } from '../../lib/useTheme';
import { Done, ResultHeader, useFinishOnce } from './shared';

// Tavla: uygulamanın renklerinde tahta — gül rengi çerçeve, krem zemin (ortasında silik logo), pembe ve gül taşlar.
// Tavla: Gidilecek yer gösterilmez; oyuncu pulu sürükler ya da pula sonra haneye dokunur.
// Tur telefonda oynanır; oynanacak hamle kalmayınca 1,5 sn sonra kendiliğinden kaydedilir (geri al iptal eder). Partnerin hamleleri pul pul kayarak görünür.

// Taşlar logodaki iki ton: benimki açık pembe, rakibinki gül. Sıra: [iç halka, dolgu, kenar].
// (Adlar eski tahtadan kaldı: CREAM = benim taşım, BROWN = rakibin taşı.)
const CREAM = ['#FBC8D0', '#F7A1AE', '#E07F92'];
const BROWN = ['#F0778B', '#E8516A', '#B8324B'];
const ROSE = '#E8516A';
const INK = '#4A1D2B';
const LEATHER = '#B93A55';
// Haneler bilerek nötr: pembe ve gül taşlar üstlerinde kaybolmasın.
const POINT_DARK = '#E7CFC6';
const POINT_LIGHT = '#F6E3DC';
const LOGO = require('../../../assets/splash-icon.png');

type Geo = {
  W: number;
  H: number;
  f: number;
  tray: number;
  bar: number;
  L0: number;
  R0: number;
  pw: number;
  ptLen: number;
  d: number;
  barX: number;
  trayX: number;
};
function geo(W: number, H0?: number): Geo {
  const H = H0 ?? Math.round(W * 0.8);
  const f = 9;
  const tray = 22;
  const bar = 16;
  const x0 = f + 2;
  const x1 = W - f - tray - 4;
  const half = (x1 - x0 - bar) / 2;
  const pw = half / 6;
  const ptLen = H * 0.42;
  return {
    W,
    H,
    f,
    tray,
    bar,
    L0: x0,
    R0: x0 + half + bar,
    pw,
    ptLen,
    d: Math.min(pw * 0.92, ptLen / 5),
    barX: x0 + half,
    trayX: W - f - tray,
  };
}
const ptX = (g: Geo, i: number) =>
  i <= 5
    ? g.R0 + (5 - i + 0.5) * g.pw
    : i <= 11
      ? g.L0 + (11 - i + 0.5) * g.pw
      : i <= 17
        ? g.L0 + (i - 12 + 0.5) * g.pw
        : g.R0 + (i - 18 + 0.5) * g.pw;

// k'ıncı pulun (alttan/üstten) merkezi
function slot(g: Geo, mine: boolean, loc: number, k: number, count: number) {
  if (loc === BAR) return { x: g.barX + g.bar / 2, y: mine ? g.H / 2 + g.d * 0.9 + k * g.d * 0.7 : g.H / 2 - g.d * 0.9 - k * g.d * 0.7 };
  if (loc === OFF) return { x: g.trayX + g.tray / 2, y: mine ? g.H - g.f - 8 - k * 6 : g.f + 8 + k * 6 };
  const sp = count <= 5 ? g.d : (g.ptLen - g.d) / (count - 1);
  const top = loc >= 12;
  return { x: ptX(g, loc), y: top ? g.f + g.d / 2 + k * sp : g.H - g.f - g.d / 2 - k * sp };
}

function dropTarget(g: Geo, x: number, y: number): number | null {
  if (x >= g.trayX - 4 && y > g.H / 2) return OFF;
  if (x >= g.barX && x <= g.barX + g.bar) return BAR;
  let k: number;
  if (x >= g.R0 && x < g.R0 + 6 * g.pw) k = Math.floor((x - g.R0) / g.pw) + 6;
  else if (x >= g.L0 && x < g.L0 + 6 * g.pw) k = Math.floor((x - g.L0) / g.pw);
  else return null;
  return y < g.H / 2 ? 12 + k : 11 - k;
}

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
// Çift zar adları: Türkçede tavla dili, İngilizcede yaygın karşılıkları.
const DOUBLES: Record<Lang, string[]> = {
  tr: ['', 'Hep yek!', 'Dubara!', 'Dü se!', 'Dört cihar!', 'Dü beş!', 'Düşeş!'],
  en: ['', 'Snake eyes!', 'Double twos!', 'Double threes!', 'Double fours!', 'Double fives!', 'Boxcars!'],
};
const I_HIT = (n: string, lang: Lang) =>
  pick(
    lang === 'en'
      ? [
          `Hit! ${n} is waiting on the bar 🚪`,
          `Oops! ${n} goes back to the start, better refill the tea ☕`,
          `No mercy! Let ${n} think about that one 😏`,
          `That checker shouldn’t have been left alone 😄`,
        ]
      : [
          `Kırdın! ${n} kapıda bekliyor 🚪`,
          `Oh! ${n} başa döndü, çayını tazelesin ☕`,
          `Affetmedin! ${n} şimdi düşünsün 😏`,
          `Bu pul burada yalnız kalmamalıydı 😄`,
        ],
  );
const GOT_HIT = (n: string, lang: Lang) =>
  pick(
    lang === 'en'
      ? [
          `Ouch! ${n} hit you, revenge is a dish best served cold 🥶`,
          `Your checker went visiting… ${n} is grinning 😅`,
          `Shouldn’t have left it open! Back in from the bar 🚪`,
        ]
      : [
          `Ah! ${n} seni kırdı, intikam soğuk yenir 🥶`,
          `Pulun misafirliğe gitti… ${n} gülüyor 😅`,
          `Açık bırakmayacaktın! Kapıdan giriş var 🚪`,
        ],
  );

// Partnerin hamlesini benim açımdan uygular.
function applyOpp(v: TView, m: { from: number; to: number }): TView {
  const n = { ...v, pts: [...v.pts] };
  if (m.from === BAR) n.barOpp--;
  else n.pts[m.from]++;
  if (m.to === OFF) n.offOpp++;
  else {
    if (n.pts[m.to] === 1) {
      n.pts[m.to] = 0;
      n.barMe++;
    }
    n.pts[m.to]--;
  }
  return n;
}

function Checker({ x, y, d, mine, lift, dim }: { x: number; y: number; d: number; mine: boolean; lift?: boolean; dim?: boolean }) {
  const c = mine ? CREAM : BROWN;
  const s = lift ? d * 1.16 : d;
  return (
    <View
      style={{
        position: 'absolute',
        left: x - s / 2,
        top: y - s / 2,
        width: s,
        height: s,
        borderRadius: s / 2,
        backgroundColor: c[1],
        borderWidth: 1,
        borderColor: c[2],
        alignItems: 'center',
        justifyContent: 'center',
        opacity: dim ? 0 : 1,
        shadowColor: '#000',
        shadowOpacity: lift ? 0.45 : 0.35,
        shadowRadius: lift ? 6 : 2,
        shadowOffset: { width: 0, height: lift ? 6 : 2 },
        elevation: lift ? 8 : 3,
        zIndex: lift ? 30 : 2,
      }}
    >
      <View
        style={{
          width: s * 0.66,
          height: s * 0.66,
          borderRadius: s,
          borderWidth: 1.5,
          borderColor: mine ? 'rgba(224,127,146,0.5)' : 'rgba(184,50,75,0.45)',
          backgroundColor: c[0],
          opacity: 0.7,
        }}
      />
    </View>
  );
}

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function Die({ n, mine, used }: { n: number; mine: boolean; used?: boolean }) {
  return (
    <View
      style={{
        width: 26,
        height: 26,
        borderRadius: 6,
        padding: 3,
        flexDirection: 'row',
        flexWrap: 'wrap',
        backgroundColor: mine ? '#FFFFFF' : ROSE,
        borderWidth: 1.5,
        borderColor: mine ? '#F3C2C9' : '#FFE3E6',
        opacity: used ? 0.35 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
      }}
    >
      {Array.from({ length: 9 }, (_, k) => (
        <View key={k} style={{ width: '33.3%', height: '33.3%', alignItems: 'center', justifyContent: 'center' }}>
          {PIPS[n].includes(k) && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: mine ? ROSE : '#FFFFFF' }} />}
        </View>
      ))}
    </View>
  );
}

function BoardArt({ g }: { g: Geo }) {
  const { W, H, f, pw, ptLen, L0, R0, barX, bar, trayX, tray } = g;
  const half = pw * 6;
  const pts: React.ReactNode[] = [];
  for (let k = 0; k < 12; k++) {
    const hx = k < 6 ? L0 + k * pw : R0 + (k - 6) * pw;
    const dark = k % 2 === 0;
    pts.push(
      <Polygon
        key={`t${k}`}
        points={`${hx + 1.5},${f} ${hx + pw - 1.5},${f} ${hx + pw / 2},${f + ptLen}`}
        fill={dark ? POINT_DARK : POINT_LIGHT}
      />,
      <Polygon
        key={`ts${k}`}
        points={`${hx + 3.5},${f + 1} ${hx + pw - 3.5},${f + 1} ${hx + pw / 2},${f + ptLen - 6}`}
        fill="none"
        stroke={dark ? '#D2ADA2' : '#E6CCC3'}
        strokeWidth={0.8}
        strokeDasharray="2 1.6"
      />,
      <Polygon
        key={`b${k}`}
        points={`${hx + 1.5},${H - f} ${hx + pw - 1.5},${H - f} ${hx + pw / 2},${H - f - ptLen}`}
        fill={dark ? POINT_LIGHT : POINT_DARK}
      />,
      <Polygon
        key={`bs${k}`}
        points={`${hx + 3.5},${H - f - 1} ${hx + pw - 3.5},${H - f - 1} ${hx + pw / 2},${H - f - ptLen + 6}`}
        fill="none"
        stroke={dark ? '#E6CCC3' : '#D2ADA2'}
        strokeWidth={0.8}
        strokeDasharray="2 1.6"
      />,
    );
  }
  // Zeminde silik logo: iki yarının ortasında.
  const ls = Math.min(half * 0.62, H * 0.3);
  return (
    <>
      <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <LinearGradient id="felt" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF6EE" />
            <Stop offset="1" stopColor="#FDEDE7" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={H} rx={10} fill={LEATHER} />
        <Rect x={L0} y={f} width={half} height={H - 2 * f} rx={3} fill="url(#felt)" />
        <Rect x={R0} y={f} width={half} height={H - 2 * f} rx={3} fill="url(#felt)" />
        {pts}
        <Rect x={barX} y={0} width={bar} height={H} fill="#9E2F48" />
        <Rect x={barX + 3} y={H * 0.3} width={bar - 6} height={H * 0.4} rx={3} fill="#B93A55" />
        <Rect
          x={barX + 5}
          y={H * 0.3 + 2}
          width={bar - 10}
          height={H * 0.4 - 4}
          rx={2}
          fill="none"
          stroke="#FFE3E6"
          strokeWidth={0.8}
          strokeDasharray="2 1.6"
        />
        <Rect x={trayX} y={f} width={tray} height={H / 2 - f - 3} rx={3} fill="#9E2F48" />
        <Rect x={trayX} y={H / 2 + 3} width={tray} height={H / 2 - f - 3} rx={3} fill="#9E2F48" />
        <Rect
          x={3.5}
          y={3.5}
          width={W - 7}
          height={H - 7}
          rx={7}
          fill="none"
          stroke="#FFE3E6"
          strokeWidth={0.9}
          strokeDasharray="3 2"
          opacity={0.7}
        />
      </Svg>
      {[L0, R0].map((x0) => (
        <Image
          key={x0}
          source={LOGO}
          resizeMode="contain"
          style={{ position: 'absolute', left: x0 + half / 2 - ls / 2, top: H / 2 - ls / 2, width: ls, height: ls, opacity: 0.22 }}
        />
      ))}
    </>
  );
}

export function Tavla({ game, coupleId, uid, partnerId, partnerName, myName, onExit }: GameProps) {
  const t = useTheme();
  const { couple, partnerProfile } = useSession();
  const l = useL();
  const { lang } = useLang();
  const tv = game.tavla!;
  const side = sideOf(game, uid);
  const server = useMemo(() => toView(tv, side), [tv, side]);
  const myTurn = tv.turn === uid && !tv.winner;
  const rolled = tv.rolled.length > 0;
  // Partner henüz katılmadıysa onun tarafını bilgisayar oynar (kuranın telefonundan, sırası gelince).
  const solo = !partnerJoined(game);
  const oppName = solo ? l('Usta', 'Pro') : partnerName;
  const botTurn = solo && uid === game.from && tv.turn === partnerId && !tv.rolled.length && !tv.winner;
  const turnKey = `${tv.turn}|${tv.rolled.join(',')}|${tv.pts.join(',')}`;

  // Yatay tam ekran: uygulama dikey kilitli olduğundan tahta 90° döndürülür; telefon yan çevrilerek oynanır.
  const win = { width: useAppWidth(), height: useWindowDimensions().height }; // iPad'de ortadaki sütunun genişliği
  const insets = useSafeAreaInsets();
  const PANEL = 148;
  const Lw = win.height - insets.top - Math.max(insets.bottom, 10) - 12; // yatay genişlik
  const Lh = win.width - 12; // yatay yükseklik
  const land = !tv.winner;
  const W = land ? Math.round(Lw - PANEL - 8 - 16) : Math.round(Math.min(win.width - 40, 420));
  const g = useMemo(() => (land ? geo(W, Math.round(Math.min(Lh - 16, W * 0.8))) : geo(W)), [W, land, Lh]);
  const landRef = useRef(land);
  landRef.current = land;
  const [view, setView] = useState<TView>(server);
  const [dice, setDice] = useState<number[]>(diceOf(tv.rolled));
  const [hist, setHist] = useState<{ view: TView; dice: number[] }[]>([]);
  const [path, setPath] = useState<Move[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [ghost, setGhost] = useState<{ from: number; x: number; y: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [fly, setFly] = useState<{ mine: boolean; x0: number; y0: number; x1: number; y1: number } | null>(null);
  const flyV = useRef(new Animated.Value(0)).current;
  const prevServer = useRef<TView>(server);
  const prevBoard = useRef(JSON.stringify(server)); // rakibin hamlesi yalnızca tahta gerçekten değiştiyse oynatılır
  const [animating, setAnimating] = useState(false);
  // Esprili cümleler tahtanın üstünde balon olarak çıkar, birkaç saniye sonra kaybolur.
  const [quip, setQuip] = useState('');
  const quipT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = (text: string) => {
    if (quipT.current) clearTimeout(quipT.current);
    setQuip(text);
    quipT.current = setTimeout(() => setQuip(''), 3600);
  };
  const [mute, setMute] = useState(sfxMuted());
  const [seenKey, setSeenKey] = useState(''); // rakibin son hamlesi ekranda tamamlandı mı
  const [oppDice, setOppDice] = useState<number[] | null>(null); // rakibin hamlesi oynanırken zarları

  // Sunucudan yeni durum geldi: partner oynadıysa hamlelerini tek tek kaydır.
  useEffect(() => {
    const last = tv.last;
    const from = prevServer.current;
    prevServer.current = server;
    setDice(diceOf(tv.rolled));
    setHist([]);
    setPath([]);
    setSel(null);
    // Zar atmak tahtayı değiştirmez: o anda rakibin son hamlesi yeniden oynatılmamalı
    // (yoksa "rakip benim zarımla bir daha oynuyor" gibi görünür).
    const board = JSON.stringify(server);
    const boardChanged = board !== prevBoard.current;
    prevBoard.current = board;
    if (!last || last.by === uid || !last.path?.length || !W || !boardChanged) {
      setAnimating(false);
      setOppDice(null);
      setFly(null);
      setView(server);
      setSeenKey(turnKey);
      return;
    }
    let cancelled = false;
    (async () => {
      setAnimating(true);
      let v = from;
      setView(v);
      // Önce rakibin zarı görünür, sonra pulları tek tek yürür.
      setOppDice(last.dice);
      sfx('zar');
      const dbl = last.dice[0] === last.dice[1] ? DOUBLES[lang][last.dice[0]] : '';
      if (dbl) say(`${oppName}: ${dbl}`);
      await new Promise((res) => setTimeout(res, 900));
      let hit = false;
      for (const abs of last.path!) {
        if (cancelled) return;
        const m = flipMove(side, abs);
        const count = m.from === BAR ? v.barOpp : m.from === OFF ? 0 : -v.pts[m.from];
        const a = slot(g, false, m.from, Math.max(0, count - 1), count);
        const toCount = m.to === BAR || m.to === OFF ? 0 : Math.max(0, -v.pts[m.to]);
        const b = slot(g, false, m.to, toCount, toCount + 1);
        const kills = m.to !== OFF && m.to !== BAR && v.pts[m.to] === 1;
        hit = hit || kills;
        v = applyOpp(v, m);
        flyV.setValue(0);
        setFly({ mine: false, x0: a.x, y0: a.y, x1: b.x, y1: b.y });
        await new Promise<void>((res) =>
          Animated.timing(flyV, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => res()),
        );
        setView(v);
        setFly(null);
        sfx(kills ? 'kir' : 'tas');
        await new Promise((res) => setTimeout(res, 180));
      }
      setView(server);
      setOppDice(null);
      if (hit) say(GOT_HIT(oppName, lang));
      setSeenKey(turnKey);
      setAnimating(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnKey, W]);

  useEffect(() => {
    if (!botTurn || animating) return;
    const tm = setTimeout(() => botTavla(coupleId, game.id).catch(() => {}), 1400);
    return () => clearTimeout(tm);
  }, [botTurn, animating, coupleId, game.id, turnKey]);

  useEffect(() => {
    setGameOpen(game.id);
    return () => setGameOpen(null);
  }, [game.id]);

  useFinishOnce(!!tv.winner, game, coupleId, uid);

  const legal = myTurn && rolled && !animating ? legalMoves(view, dice) : [];
  const turnDone = myTurn && rolled && !animating && legal.length === 0;

  // Tur bitince kısa bir bekleme: son pulu yanlış koyduysan "Geri al" bu süreyi iptal eder.
  const [countdown, setCountdown] = useState(false);
  const finishRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!turnDone || busy) {
      setCountdown(false);
      return;
    }
    setCountdown(true);
    const t = setTimeout(
      () => {
        setCountdown(false);
        finishRef.current();
      },
      hist.length ? 1500 : 400,
    );
    return () => clearTimeout(t);
  }, [turnDone, busy, hist.length]);

  // Bir puldan gidilebilecek haneler: tek zar ya da aynı pulla zarların toplamı (6-2 ile 8 hane gibi).
  function routesFrom(from: number) {
    const out = new Map<number, Move[]>();
    const walk = (v: TView, ds: number[], cur: number, pathSoFar: Move[]) => {
      for (const m of legalMoves(v, ds)) {
        if (m.from !== cur) continue;
        const next = [...pathSoFar, m];
        if (!out.has(m.to) || out.get(m.to)!.length > next.length) out.set(m.to, next);
        if (m.to === OFF) continue;
        const r = play(v, ds, m);
        walk(r.view, r.dice, m.to, next);
      }
    };
    if (myTurn && rolled && !animating) walk(view, dice, from, []);
    return out;
  }

  function tryMove(from: number, to: number) {
    const route = routesFrom(from).get(to);
    if (!route) {
      setMsg(l('Bu zarlarla oraya gidemezsin · parlayan hanelere bırak', 'Your dice can’t reach there · drop it on a glowing point'));
      setTimeout(() => setMsg(''), 2200);
      return false;
    }
    let v = view;
    let ds = dice;
    const steps: { view: TView; dice: number[] }[] = [];
    let hit = false;
    for (const m of route) {
      steps.push({ view: v, dice: ds });
      if (m.to !== OFF && v.pts[m.to] === -1) hit = true;
      const r = play(v, ds, m);
      v = r.view;
      ds = r.dice;
    }
    setHist((h) => [...h, ...steps]);
    setPath((p) => [...p, ...route]);
    setView(v);
    setDice(ds);
    sfx(hit ? 'kir' : 'tas');
    setMsg('');
    if (hit) say(I_HIT(oppName, lang));
    return true;
  }

  const ref = useRef({ legal, view, sel, g, myTurn, rolled, animating });
  ref.current = { legal, view, sel, g, myTurn, rolled, animating };
  const drag = useRef<{ from: number | null; x0: number; y0: number; moved: boolean }>({ from: null, x0: 0, y0: 0, moved: false });
  const act = useRef({ tryMove, setSel, setGhost });
  act.current = { tryMove, setSel, setGhost };

  const pr = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const { g: gg, view: v, myTurn: mt, rolled: rl, animating: an } = ref.current;
          const x = e.nativeEvent.locationX;
          const y = e.nativeEvent.locationY;
          let from: number | null = null;
          if (mt && rl && !an) {
            const tgt = dropTarget(gg, x, y);
            if (tgt === BAR && v.barMe > 0) from = BAR;
            else if (tgt !== null && tgt >= 0 && tgt < 24 && v.pts[tgt] > 0) from = tgt;
          }
          drag.current = { from, x0: x, y0: y, moved: false };
        },
        onPanResponderMove: (e, gs) => {
          const d = drag.current;
          if (d.from === null) return;
          if (!d.moved && Math.hypot(gs.dx, gs.dy) > 6) d.moved = true;
          const [lx, ly] = landRef.current ? [gs.dy, -gs.dx] : [gs.dx, gs.dy]; // döndürülmüş tahtada eksenler
          if (d.moved) act.current.setGhost({ from: d.from, x: d.x0 + lx, y: d.y0 + ly });
        },
        onPanResponderRelease: (e, gs) => {
          const d = drag.current;
          const { g: gg, sel: s, view: v, myTurn: mt, rolled: rl } = ref.current;
          const [lx, ly] = landRef.current ? [gs.dy, -gs.dx] : [gs.dx, gs.dy];
          const x = d.x0 + lx;
          const y = d.y0 + ly;
          act.current.setGhost(null);
          if (d.from !== null && d.moved) {
            const to = dropTarget(gg, x, y);
            if (to !== null && to !== d.from) act.current.tryMove(d.from, to);
            act.current.setSel(null);
            return;
          }
          if (!mt || !rl) return;
          // dokunma: önce pul, sonra hedef
          const tgt = dropTarget(gg, d.x0, d.y0);
          if (s === null) {
            if (d.from !== null) act.current.setSel(d.from);
          } else if (tgt === s) act.current.setSel(null);
          else if (tgt !== null) {
            if (!act.current.tryMove(s, tgt) && tgt >= 0 && tgt < 24 && v.pts[tgt] > 0) act.current.setSel(tgt);
            else act.current.setSel(null);
          }
        },
      }),
    [],
  );

  async function roll() {
    setBusy(true);
    setMsg('');
    try {
      sfx('zar');
      const r = await rollTavla(coupleId, game.id, uid);
      if (r && !r.blocked && r.rolled[0] === r.rolled[1]) {
        say(DOUBLES[lang][r.rolled[0]]);
      }
      if (r?.blocked) {
        setMsg(
          l(
            `${r.rolled.join('-')} attın, oynanacak hamle yok. Sıra ${partnerName}'de.`,
            `You rolled ${r.rolled.join('-')}, no moves to play. ${partnerName}’s turn.`,
          ),
        );
      }
    } catch {
      setMsg(l('Zar atılamadı, tekrar dene.', 'Couldn’t roll, try again.'));
    }
    setBusy(false);
  }

  async function finishTurn() {
    if (busy) return;
    setBusy(true);
    try {
      const st = await commitTavla(coupleId, game.id, uid, view, path);
      // Sıra partnere geçtiyse haber ver (oyunun ekranındaysa bildirim görünmez; aynı oyun için 2 dakikada en fazla bir).
      if (st && !st.winner && partnerJoined(game)) {
        const en = partnerProfile?.lang === 'en';
        notifyTurn(
          partnerId,
          game.id,
          en ? 'Backgammon: your turn 🎲' : 'Tavla: sıra sende 🎲',
          en ? `${myName} made a move.` : `${myName} hamlesini yaptı.`,
        );
      }
    } catch {
      setMsg(l('Kaydedilemedi, tekrar dene.', 'Couldn’t save, try again.'));
    }
    setBusy(false);
  }

  finishRef.current = finishTurn;

  function undo() {
    const last = hist[hist.length - 1];
    if (!last) return;
    setView(last.view);
    setDice(last.dice);
    setHist((h) => h.slice(0, -1));
    setPath((p) => p.slice(0, -1));
    setSel(null);
  }

  // ---------- pullar ----------
  const pieces: React.ReactNode[] = [];
  const stack = (mine: boolean, loc: number, count: number) => {
    const shown = loc === OFF ? count : count;
    for (let k = 0; k < shown; k++) {
      const top = k === shown - 1;
      const p = slot(g, mine, loc, k, count);
      if (loc === OFF) {
        pieces.push(
          <View
            key={`${mine}-${loc}-${k}`}
            style={{
              position: 'absolute',
              left: g.trayX + 3,
              top: p.y - 2.5,
              width: g.tray - 6,
              height: 5,
              borderRadius: 2,
              backgroundColor: (mine ? CREAM : BROWN)[1],
              borderWidth: 0.5,
              borderColor: (mine ? CREAM : BROWN)[2],
            }}
          />,
        );
        continue;
      }
      const lifted = mine && top && sel === loc;
      const hidden = mine && top && ghost?.from === loc;
      pieces.push(<Checker key={`${mine}-${loc}-${k}`} x={p.x} y={p.y} d={g.d} mine={mine} lift={lifted} dim={hidden} />);
    }
  };
  // Seçili ya da sürüklenen pulun gidebileceği haneler parlar.
  const active = ghost?.from ?? sel;
  if (W && active !== null && active !== undefined) {
    for (const to of routesFrom(active).keys()) {
      const n = to === OFF ? view.offMe : Math.max(0, view.pts[to]);
      const p = slot(g, true, to, Math.min(n, 5), Math.max(n + 1, 1));
      const y = to === OFF ? g.H * 0.75 : p.y;
      pieces.push(
        <View
          key={`hint-${to}`}
          style={{
            position: 'absolute',
            left: p.x - g.d / 2,
            top: y - g.d / 2,
            width: g.d,
            height: g.d,
            borderRadius: g.d / 2,
            borderWidth: 2,
            borderColor: ROSE,
            backgroundColor: 'rgba(232,81,106,0.2)',
          }}
        />,
      );
    }
  }
  if (W) {
    view.pts.forEach((n, i) => n !== 0 && stack(n > 0, i, Math.abs(n)));
    if (view.barMe) stack(true, BAR, view.barMe);
    if (view.barOpp) stack(false, BAR, view.barOpp);
    if (view.offMe) stack(true, OFF, view.offMe);
    if (view.offOpp) stack(false, OFF, view.offOpp);
  }

  // Rakibin son zarı, ben zar atana kadar tahtada kalır (ne oynadığı belli olsun).
  const lastOpp = tv.last && tv.last.by !== uid ? tv.last.dice : null;
  const showOpp = oppDice ?? (myTurn && !rolled ? lastOpp : null);
  const allDice = showOpp ? diceOf(showOpp) : diceOf(tv.rolled);
  const usedN = showOpp ? 0 : allDice.length - dice.length;
  const diceOwnerMine = !showOpp && tv.turn === uid;
  const wins = couple?.tavlaWins ?? {};
  const oppPip = pipCount({
    pts: view.pts.map((_, i) => -view.pts[23 - i]),
    barMe: view.barOpp,
    barOpp: view.barMe,
    offMe: view.offOpp,
    offOpp: view.offMe,
  });

  const board = (
    <View
      style={{
        width: g.W,
        height: g.H,
        borderRadius: 10,
        shadowColor: '#000',
        shadowOpacity: 0.45,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 8 },
        elevation: 10,
      }}
      {...pr.panHandlers}
    >
      {W > 0 && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: g.W, height: g.H }}>
          <BoardArt g={g} />
          {pieces}
          {(rolled || !!showOpp) && (
            <View
              style={{
                position: 'absolute',
                flexDirection: 'row',
                gap: 7,
                top: g.H / 2 - 13,
                left: (diceOwnerMine ? g.R0 : g.L0) + (g.pw * 6 - (allDice.length * 33 - 7)) / 2,
              }}
            >
              {allDice.map((d, k) => (
                <Die key={k} n={d} mine={diceOwnerMine} used={diceOwnerMine && k < usedN} />
              ))}
            </View>
          )}
          {fly && (
            <Animated.View
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                zIndex: 40,
                transform: [
                  { translateX: flyV.interpolate({ inputRange: [0, 1], outputRange: [fly.x0, fly.x1] }) },
                  { translateY: flyV.interpolate({ inputRange: [0, 1], outputRange: [fly.y0, fly.y1] }) },
                ],
              }}
            >
              <Checker x={0} y={0} d={g.d} mine={fly.mine} lift />
            </Animated.View>
          )}
          {ghost && <Checker x={ghost.x} y={ghost.y} d={g.d} mine lift />}
          {!!quip && (
            <View style={{ position: 'absolute', left: 0, right: 0, top: g.H / 2 - 62, alignItems: 'center', zIndex: 60 }}>
              <Text
                maxFontSizeMultiplier={1.0}
                style={{
                  maxWidth: g.W * 0.8,
                  backgroundColor: 'rgba(122,42,63,0.94)',
                  color: '#FFE3E6',
                  fontWeight: '800',
                  fontSize: 16,
                  textAlign: 'center',
                  paddingHorizontal: 16,
                  paddingVertical: 9,
                  borderRadius: 16,
                  overflow: 'hidden',
                }}
              >
                {quip}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );

  const table = (children: React.ReactNode) => (
    <View style={{ borderRadius: 18, padding: 8, gap: 10, backgroundColor: '#FBD3D8', overflow: 'hidden', alignSelf: 'center' }}>
      <Svg style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} width="100%" height="100%">
        {Array.from({ length: 30 }, (_, k) => (
          <Rect key={k} x={k * 16} y={0} width={k % 3 === 0 ? 9 : 5} height={2000} fill={k % 2 ? '#FCE0E3' : '#F9C6CD'} opacity={0.6} />
        ))}
      </Svg>
      {children}
    </View>
  );

  if (tv.winner) {
    const iWon = tv.winner === uid;
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg, paddingHorizontal: 20 }}>
        <Done>
          <View style={{ height: insets.top + 8 }} />
          <ResultHeader
            big={iWon ? l('Kazandın!', 'You won!') : l(`${partnerName} kazandı`, `${partnerName} won`)}
            line={
              (tv.mars ? l('Mars! 2 sayı. ', 'Gammon! 2 points. ') : '') +
              l(
                `Genel skor: Sen ${wins[uid] ?? 0} - ${wins[partnerId] ?? 0} ${partnerName}`,
                `Overall: You ${wins[uid] ?? 0} - ${wins[partnerId] ?? 0} ${partnerName}`,
              )
            }
            game={game}
            uid={uid}
          />
          {table(board)}
        </Done>
      </View>
    );
  }

  const status =
    msg ||
    (animating || !myTurn
      ? l(`${partnerName} oynuyor…`, `${partnerName} is playing…`)
      : !rolled
        ? lastOpp
          ? l(
              `${oppName} ${lastOpp.join('-')} oynadı. Sıra sende, zarı at`,
              `${oppName} played ${lastOpp.join('-')}. Your turn, roll the dice`,
            )
          : l('Sıra sende, zarı at', 'Your turn, roll the dice')
        : turnDone
          ? dice.length
            ? l('Kalan zar oynanamıyor, sıra geçiyor…', 'The remaining die can’t be played, passing the turn…')
            : l('Hamlen tamam, sıra geçiyor…', 'Move done, passing the turn…')
          : l(`Kalan zar: ${dice.join(', ')}`, `Dice left: ${dice.join(', ')}`));

  const who = (mine: boolean) => (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 }}>
      <Text maxFontSizeMultiplier={1.0} numberOfLines={1} style={{ color: mine === myTurn ? ROSE : INK, fontWeight: '800', fontSize: 14 }}>
        {mine ? `🩷 ${l('Sen', 'You')}` : `❤️ ${oppName}`}
      </Text>
      <Text maxFontSizeMultiplier={1.0} style={{ color: INK, fontSize: 12, opacity: 0.75 }}>
        {mine ? pipCount(view) : oppPip} pip · {wins[mine ? uid : partnerId] ?? 0} {l('galibiyet', 'wins')}
      </Text>
    </View>
  );
  const pbtn = (label: string, onPress: () => void, primary?: boolean) => (
    <Pressable
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => ({
        borderRadius: 14,
        paddingVertical: 12,
        alignItems: 'center',
        backgroundColor: primary ? ROSE : 'rgba(232,81,106,0.14)',
        opacity: pressed || busy ? 0.6 : 1,
      })}
    >
      <Text maxFontSizeMultiplier={1.0} style={{ color: primary ? '#FFFFFF' : '#B8324B', fontWeight: '800', fontSize: 15 }}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF8F3' }}>
      <View
        style={{
          position: 'absolute',
          width: win.height,
          height: win.width,
          left: (win.width - win.height) / 2,
          top: (win.height - win.width) / 2,
          transform: [{ rotate: '90deg' }],
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingLeft: insets.top + 4,
          paddingRight: Math.max(insets.bottom, 10),
          paddingVertical: 6,
        }}
      >
        {table(board)}
        <View style={{ width: PANEL, alignSelf: 'stretch', gap: 8, paddingVertical: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Pressable onPress={() => (onExit ? onExit() : router.back())} hitSlop={12}>
              <Ionicons name="close" size={26} color={INK} />
            </Pressable>
            <Text maxFontSizeMultiplier={1.0} style={{ flex: 1, color: INK, fontWeight: '800', fontSize: 16 }}>
              {l('Tavla', 'Backgammon')}
            </Text>
            <Pressable
              hitSlop={10}
              accessibilityLabel={mute ? l('Sesi aç', 'Unmute') : l('Sesi kapat', 'Mute')}
              onPress={() => {
                setSfxMuted(!mute);
                setMute(!mute);
              }}
            >
              <Ionicons name={mute ? 'volume-mute-outline' : 'volume-high-outline'} size={22} color={INK} />
            </Pressable>
            <CallButton where="tavla" color={INK} />
          </View>
          {who(false)}
          <View style={{ flex: 1, justifyContent: 'center', gap: 8 }}>
            <Text maxFontSizeMultiplier={1.0} style={{ textAlign: 'center', color: INK, fontWeight: '700', fontSize: 13 }}>
              {status}
            </Text>
            {myTurn && !rolled && !animating && seenKey === turnKey && pbtn(l('Zar at', 'Roll'), roll, true)}
            {myTurn &&
              rolled &&
              !animating &&
              hist.length > 0 &&
              !busy &&
              pbtn(countdown ? l('Geri al (1,5 sn)', 'Undo (1.5 s)') : l('Geri al', 'Undo'), undo)}
            {solo && (
              <Text maxFontSizeMultiplier={1.0} style={{ textAlign: 'center', color: INK, opacity: 0.6, fontSize: 10 }}>
                {l(`${partnerName} katılınca Usta’nın yerine geçer`, `${partnerName} replaces Pro once they join`)}
              </Text>
            )}
          </View>
          {who(true)}
        </View>
      </View>
    </View>
  );
}
