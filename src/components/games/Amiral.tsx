import Ionicons from '@expo/vector-icons/Ionicons';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Image,
  type ImageSourcePropType,
  AppState,
  Easing,
  PanResponder,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SIZE, cellOf, deadWater, fits, hitsOn, isSunk, markOf, randomFleet, shipAt, validFleet, type Ship } from '../../lib/amiral';
import { botAmiral, fireAmiral, gameInfo, partnerJoined, pingAmiral, placeFleet, sendInvite, type GameProps } from '../../lib/games';
import * as Haptics from '../../lib/haptics';
import { useL } from '../../lib/i18n';
import { countGame, FREE, gamesToday, openPlus, usePlus } from '../../lib/plus';
import { notifyPartner, notifyTurn, setGameOpen } from '../../lib/push';
import { useSession } from '../../lib/session';
import { setSfxMuted, sfx, sfxMuted } from '../../lib/sfx';
import { useTheme } from '../../lib/useTheme';
import { Avatar } from '../Avatar';
import { CallButton } from '../CallButton';
import { useFinishOnce } from './shared';

// Amiral Battı: kendi tam ekranı (deniz temalı başlık, kompakt oyuncu paneli, ortada 10×10 deniz).
// Kurallar src/lib/amiral.ts'te; burada yalnız görünüm, animasyon ve ses var.
// Filo dizme: gemiyi sürükle; dokununca döner; "Rastgele" yeniden dizer.
// Atış: isabet eden tekrar atar. Partner katılana kadar karşı tarafı Usta (yapay zekâ) oynar.

const C = {
  bg0: '#123A56',
  bg1: '#0A2033',
  panel: 'rgba(255,255,255,0.08)',
  line: 'rgba(255,255,255,0.16)',
  text: '#F3F7FA',
  dim: 'rgba(243,247,250,0.66)',
  gold: '#F2C14E',
  goldInk: '#3A2A05',
  brass: '#B88A44',
  red: '#E4573D',
};
const LABEL_BIG = 16; // koordinat şeridi
const LABEL = LABEL_BIG;
const LETTERS = 'ABCDEFGHIJ';
const coord = (cell: number) => `${LETTERS[cell % SIZE]}${Math.floor(cell / SIZE) + 1}`;
const ND = true; // animasyonlar yerel sürücüde (kaydırma ve dokunma takılmaz)

// ---------- Çizimler (assets/amiral; kaynak paftalar assets/kaynak/amiral, kesim scripts/amiral_isle.py) ----------

/* eslint-disable @typescript-eslint/no-require-imports */
// Gemi sınıfları (pruva sağda, üstten görünüm): 4 zırhlı, 3 kruvazör, 2 muhrip, 1 hücumbot. "as": çizimin en/boy oranı.
const SHIP: Record<number, { src: ImageSourcePropType; wreck: ImageSourcePropType; as: number; tall: number }> = {
  4: { src: require('../../../assets/amiral/gemi4.webp'), wreck: require('../../../assets/amiral/enkaz4.webp'), as: 900 / 147, tall: 1.3 },
  3: { src: require('../../../assets/amiral/gemi3.webp'), wreck: require('../../../assets/amiral/enkaz3.webp'), as: 900 / 130, tall: 1.65 },
  2: { src: require('../../../assets/amiral/gemi2.webp'), wreck: require('../../../assets/amiral/enkaz2.webp'), as: 900 / 127, tall: 2.0 },
  1: { src: require('../../../assets/amiral/gemi1.webp'), wreck: require('../../../assets/amiral/enkaz1.webp'), as: 600 / 128, tall: 1.45 },
};
const IMG = {
  sea: require('../../../assets/amiral/deniz.webp'),
  banner: require('../../../assets/amiral/baslik.webp'),
  win: require('../../../assets/amiral/zafer.webp'),
  lose: require('../../../assets/amiral/yenilgi.webp'),
};
// Patlama ve su sıçraması: 6'şar kare tek şeritte yan yana (EAS güncellemesinde dosya sayısı sınırlı)
const BOOM: ImageSourcePropType = require('../../../assets/amiral/pat.webp');
const SPLASH: ImageSourcePropType = require('../../../assets/amiral/su.webp');
const NF = 6;
/* eslint-enable @typescript-eslint/no-require-imports */

// ---------- Gemi ----------

// Gemi kutusu len*cell × cell (dikeyse cell × len*cell). Çizim kutuya enine oturur; ince uzun sınıflar biraz
// enlendirilir ki küçük karede de seçilsin. Tek karelik hücumbot çapraz durur. wreck: hasarlı (batmış) hâli.
const ShipArt = memo(function ShipArt({
  len,
  cell,
  v,
  wreck,
  tint,
}: {
  len: number;
  cell: number;
  v?: boolean;
  wreck?: boolean;
  tint?: string; // verilirse tek renk silüet
}) {
  const s = SHIP[len] ?? SHIP[1];
  const boxW = len * cell;
  const w = len === 1 ? cell * 1.25 : boxW * 0.98;
  const h = Math.min(cell * 0.94, (w / s.as) * s.tall);
  const art = (
    <View style={{ width: boxW, height: cell, alignItems: 'center', justifyContent: 'center' }}>
      {!tint && (
        <View
          style={{
            position: 'absolute',
            width: w * 0.94,
            height: h * 0.8,
            borderRadius: h,
            backgroundColor: 'rgba(3,18,32,0.42)',
            transform: [{ translateY: h * 0.12 }, ...(len === 1 ? [{ rotate: '-32deg' as const }] : [])],
          }}
        />
      )}
      <Image
        source={wreck ? s.wreck : s.src}
        resizeMode="stretch"
        style={[{ width: w, height: h }, len === 1 && { transform: [{ rotate: '-32deg' }] }, !!tint && { tintColor: tint }]}
      />
    </View>
  );
  if (!v || len === 1) return art;
  // dikey: kutu cell × len*cell; çizim ortasından 90° döner (pruva aşağıda)
  return (
    <View style={{ width: cell, height: boxW }}>
      <View style={{ position: 'absolute', left: (cell - boxW) / 2, top: (boxW - cell) / 2, transform: [{ rotate: '90deg' }] }}>{art}</View>
    </View>
  );
});

// Geminin çevresinde yavaşça açılıp kaybolan su halkası.
const Ripple = memo(function Ripple({ ship, cell, delay }: { ship: Ship; cell: number; delay: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const lp = Animated.loop(
      Animated.timing(a, { toValue: 1, duration: 3800, delay, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
    );
    lp.start();
    return () => lp.stop();
  }, [a, delay]);
  const w = (ship.v ? 1 : ship.len) * cell;
  const h = (ship.v ? ship.len : 1) * cell;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: ship.c * cell + 1,
        top: ship.r * cell + 1,
        width: w - 2,
        height: h - 2,
        borderRadius: cell * 0.5,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.55)',
        opacity: a.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.5, 0] }),
        transform: [
          { scaleX: a.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1 + (cell * 0.5) / w] }) },
          { scaleY: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1 + (cell * 0.5) / h] }) },
        ],
      }}
    />
  );
});

// ---------- Deniz ----------

// Su dokusu üst üste iki katman hâlinde ağır ağır kayar: dalgalar ve ışık yansımaları canlı durur.
// Kare çizgileri çok ince; koordinatlar çerçevede.
const Sea = memo(function Sea({ size }: { size: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const lp = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 11000, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(a, { toValue: 0, duration: 11000, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ]),
    );
    lp.start();
    return () => lp.stop();
  }, [a]);
  const big = size * 1.3;
  const d = size * 0.12;
  const grid = [];
  const cell = size / SIZE;
  const ln = 'rgba(255,255,255,0.1)'; // koordinat okunur, deniz bozulmaz
  for (let k = 1; k < SIZE; k++) {
    grid.push(
      <View key={`v${k}`} style={{ position: 'absolute', left: k * cell - 0.25, top: 0, width: 0.5, height: size, backgroundColor: ln }} />,
    );
    grid.push(
      <View key={`h${k}`} style={{ position: 'absolute', top: k * cell - 0.25, left: 0, height: 0.5, width: size, backgroundColor: ln }} />,
    );
  }
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: size,
        height: size,
        overflow: 'hidden',
        borderRadius: 6,
        backgroundColor: '#0E4263',
      }}
    >
      <Animated.Image
        source={IMG.sea}
        resizeMode="cover"
        style={{
          position: 'absolute',
          left: -size * 0.15,
          top: -size * 0.15,
          width: big,
          height: big,
          transform: [
            { translateX: a.interpolate({ inputRange: [0, 1], outputRange: [-d, d] }) },
            { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [d * 0.5, -d * 0.5] }) },
          ],
        }}
      />
      <Animated.Image
        source={IMG.sea}
        resizeMode="cover"
        style={{
          position: 'absolute',
          left: -size * 0.15,
          top: -size * 0.15,
          width: big,
          height: big,
          opacity: 0.42,
          transform: [
            { rotate: '180deg' },
            { translateX: a.interpolate({ inputRange: [0, 1], outputRange: [-d, d] }) },
            { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-d * 0.7, d * 0.7] }) },
          ],
        }}
      />
      <View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, backgroundColor: 'rgba(5,28,48,0.2)' }} />
      {grid}
      {/* kenarlarda derinlik */}
      <LinearGradient
        colors={['rgba(3,20,36,0.4)', 'transparent']}
        style={{ position: 'absolute', left: 0, top: 0, width: size, height: size * 0.1 }}
      />
      <LinearGradient
        colors={['transparent', 'rgba(3,20,36,0.45)']}
        style={{ position: 'absolute', left: 0, bottom: 0, width: size, height: size * 0.12 }}
      />
    </View>
  );
});

// ---------- Atış izleri ----------

// Şeridin tek karesi (duran görüntü)
const Frame = memo(function Frame({ strip, k, size, style }: { strip: ImageSourcePropType; k: number; size: number; style?: object }) {
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, overflow: 'hidden' }, style]}>
      <Image
        source={strip}
        resizeMode="stretch"
        style={{ position: 'absolute', left: -k * size, top: 0, width: size * NF, height: size }}
      />
    </Animated.View>
  );
});

// Kare kare oynayan efekt (patlama, su sıçraması): şerit, tek bir zamanlayıcıyla kare kare kayar; sonunda solar.
const Frames = memo(function Frames({
  strip,
  size,
  ms,
  onEnd,
}: {
  strip: ImageSourcePropType;
  size: number;
  ms: number;
  onEnd?: () => void;
}) {
  const a = useRef(new Animated.Value(0)).current;
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: ND }).start(
      ({ finished }) => finished && end.current?.(),
    );
  }, [a, ms]);
  const inp: number[] = [];
  const out: number[] = [];
  for (let k = 0; k < NF; k++) {
    inp.push(k / NF, (k + 1) / NF - 0.001);
    out.push(-k * size, -k * size);
  }
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        overflow: 'hidden',
        opacity: a.interpolate({ inputRange: [0, 0.88, 1], outputRange: [1, 1, 0] }),
      }}
    >
      <Animated.Image
        source={strip}
        resizeMode="stretch"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: size * NF,
          height: size,
          transform: [{ translateX: a.interpolate({ inputRange: inp, outputRange: out, extrapolate: 'clamp' }) }],
        }}
      />
    </Animated.View>
  );
});

// Iska: su sıçrar ve halkalar yayılır (yeni atışta); yerinde soluk bir halka ve küçük işaret kalır.
const MissMark = memo(function MissMark({ cell, fresh }: { cell: number; fresh: boolean }) {
  const [playing, setPlaying] = useState(fresh);
  return (
    <View pointerEvents="none" style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
      <Frame strip={SPLASH} k={5} size={cell * 1.25} style={{ opacity: playing ? 0 : 0.8 }} />
      <View
        style={{
          width: Math.max(3, cell * 0.16),
          height: Math.max(3, cell * 0.16),
          borderRadius: cell,
          backgroundColor: 'rgba(255,255,255,0.85)',
          opacity: playing ? 0 : 1,
        }}
      />
      {playing && <Frames strip={SPLASH} size={cell * 2.3} ms={900} onEnd={() => setPlaying(false)} />}
    </View>
  );
});

// Yükselen duman (yanan isabet ve enkaz için)
const Smoke = memo(function Smoke({ cell, ms }: { cell: number; ms: number }) {
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const lp = Animated.loop(Animated.timing(s, { toValue: 1, duration: ms, easing: Easing.out(Easing.quad), useNativeDriver: ND }));
    lp.start();
    return () => lp.stop();
  }, [s, ms]);
  return (
    <Frame
      strip={BOOM}
      k={4}
      size={cell * 1.1}
      style={{
        opacity: s.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.85, 0] }),
        transform: [
          { translateY: s.interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.95] }) },
          { translateX: s.interpolate({ inputRange: [0, 1], outputRange: [0, cell * 0.25] }) },
          { scale: s.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.5] }) },
        ],
      }}
    />
  );
});

// İsabet: patlama ve kıvılcımlar (yeni atışta), ardından yanan ateş ve yükselen duman.
const HitMark = memo(function HitMark({ cell, fresh }: { cell: number; fresh: boolean }) {
  const [playing, setPlaying] = useState(fresh);
  const boom = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  const flick = useRef(new Animated.Value(0)).current;
  const ms = useRef(1900 + Math.random() * 700).current;
  useEffect(() => {
    if (fresh) Animated.timing(boom, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
    const d = 240 + Math.random() * 160;
    const lf = Animated.loop(
      Animated.sequence([
        Animated.timing(flick, { toValue: 1, duration: d, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
        Animated.timing(flick, { toValue: 0, duration: d, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
      ]),
    );
    lf.start();
    return () => lf.stop();
  }, [fresh, boom, flick]);
  return (
    <View pointerEvents="none" style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
      <Smoke cell={cell} ms={ms} />
      {/* yanan ateş */}
      <Frame
        strip={BOOM}
        k={1}
        size={cell * 1.3}
        style={{
          opacity: boom.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0, 1] }),
          transform: [
            { scaleY: flick.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1.12] }) },
            { scaleX: flick.interpolate({ inputRange: [0, 1], outputRange: [1.06, 0.9] }) },
          ],
        }}
      />
      {/* kıvılcımlar */}
      {fresh &&
        [0, 1, 2, 3, 4, 5, 6].map((k) => {
          const ang = (k / 7) * Math.PI * 2 + 0.3;
          const far = cell * (0.9 + (k % 3) * 0.25);
          return (
            <Animated.View
              key={k}
              style={{
                position: 'absolute',
                width: Math.max(2, cell * 0.08),
                height: Math.max(2, cell * 0.08),
                borderRadius: cell,
                backgroundColor: k % 2 ? '#FFE27A' : '#FF9A3D',
                opacity: boom.interpolate({ inputRange: [0, 0.1, 0.7, 1], outputRange: [0, 1, 0.9, 0] }),
                transform: [
                  { translateX: boom.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(ang) * far] }) },
                  {
                    translateY: boom.interpolate({
                      inputRange: [0, 0.6, 1],
                      outputRange: [0, Math.sin(ang) * far - cell * 0.3, Math.sin(ang) * far + cell * 0.15],
                    }),
                  },
                ],
              }}
            />
          );
        })}
      {playing && <Frames strip={BOOM} size={cell * 2.4} ms={780} onEnd={() => setPlaying(false)} />}
    </View>
  );
});

// Batan gemi: hasarlı hâliyle bütünüyle görünür; yeni battıysa büyük bir patlamayla yana yatıp suyun altına iner.
const Wreck = memo(function Wreck({ ship, cell, fresh }: { ship: Ship; cell: number; fresh: boolean }) {
  const a = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  const [playing, setPlaying] = useState(fresh);
  useEffect(() => {
    if (fresh)
      Animated.timing(a, { toValue: 1, duration: 1700, delay: 200, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start();
  }, [fresh, a]);
  const w = (ship.v ? 1 : ship.len) * cell;
  const h = (ship.v ? ship.len : 1) * cell;
  const boom = Math.max(cell * 2.6, Math.min(w, h) * 2.6, Math.max(w, h) * 0.9);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: ship.c * cell, top: ship.r * cell, width: w, height: h }}>
      {/* köpük halkası */}
      <Animated.View
        style={{
          position: 'absolute',
          left: -cell * 0.1,
          top: -cell * 0.1,
          width: w + cell * 0.2,
          height: h + cell * 0.2,
          borderRadius: cell * 0.5,
          borderWidth: 2,
          borderColor: 'rgba(255,255,255,0.8)',
          opacity: a.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.9, 0] }),
          transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.2] }) }],
        }}
      />
      <Animated.View
        style={{
          opacity: a.interpolate({ inputRange: [0, 1], outputRange: [1, 0.72] }), // battıktan sonra su yüzeyinin altında
          transform: [
            { rotate: a.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '-4deg', '3deg'] }) },
            { scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 0.93] }) },
          ],
        }}
      >
        <ShipArt len={ship.len} cell={cell} v={ship.v} wreck />
      </Animated.View>
      {/* enkazdan tüten duman */}
      <View
        style={{
          position: 'absolute',
          left: w / 2 - cell / 2,
          top: h / 2 - cell / 2,
          width: cell,
          height: cell,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Smoke cell={cell} ms={2600} />
      </View>
      {playing && (
        <View style={{ position: 'absolute', left: w / 2 - boom / 2, top: h / 2 - boom / 2 }}>
          <Frames strip={BOOM} size={boom} ms={950} onEnd={() => setPlaying(false)} />
        </View>
      )}
    </View>
  );
});

// ---------- Tahta ----------

// Pirinç çerçeve, A–J ve 1–10 koordinatları; içine deniz ve katmanlar gelir.
function BoardFrame({ cell, children, mini, glow }: { cell: number; children: ReactNode; mini?: boolean; glow?: boolean }) {
  const size = cell * SIZE;
  const LABEL = mini ? 11 : LABEL_BIG;
  const lab = { color: 'rgba(243,247,250,0.8)', fontSize: mini ? 7.5 : 10.5, fontWeight: '700' as const };
  return (
    <View style={{ alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', marginLeft: LABEL + 4, height: LABEL - 2 }}>
        {LETTERS.split('').map((ch) => (
          <Text key={ch} maxFontSizeMultiplier={1.0} style={[lab, { width: cell, textAlign: 'center' }]}>
            {ch}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ width: LABEL, paddingTop: 4 }}>
          {Array.from({ length: SIZE }, (_, r) => (
            <Text key={r} maxFontSizeMultiplier={1.0} style={[lab, { height: cell, lineHeight: cell, textAlign: 'center' }]}>
              {r + 1}
            </Text>
          ))}
        </View>
        <View
          style={{
            padding: mini ? 2 : 3,
            borderRadius: mini ? 7 : 10,
            backgroundColor: glow ? C.gold : C.brass,
            borderWidth: 1,
            borderColor: glow ? '#FFE7A6' : '#7A5A2A',
            shadowColor: '#000',
            shadowOpacity: 0.45,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <View style={{ width: size, height: size }}>
            <Sea size={size} />
            {children}
          </View>
        </View>
      </View>
    </View>
  );
}

type Fx = { by: string; cell: number; res: 'iska' | 'isabet' | 'batti'; at: number } | null;

// Bir denizin atış izleri: ıska halkaları, yanan isabetler, batan gemilerin enkazı.
function Marks({ fleet, shots, cell, fresh, lastCell }: { fleet: Ship[]; shots: number[]; cell: number; fresh: Fx; lastCell: number }) {
  const sunk = fleet.filter((s) => isSunk(s, shots));
  const freshShip = fresh && fresh.res === 'batti' ? shipAt(fleet, fresh.cell) : undefined;
  return (
    <>
      {sunk.map((s) => (
        <Wreck key={`w${s.r}-${s.c}`} ship={s} cell={cell} fresh={s === freshShip} />
      ))}
      {shots.map((x) => {
        const m = markOf(fleet, shots, x);
        if (m === 'batti' || m === '') return null;
        const isFresh = !!fresh && fresh.cell === x;
        return (
          <View key={x} pointerEvents="none" style={{ position: 'absolute', left: (x % SIZE) * cell, top: Math.floor(x / SIZE) * cell }}>
            {m === 'iska' ? <MissMark cell={cell} fresh={isFresh} /> : <HitMark cell={cell} fresh={isFresh} />}
          </View>
        );
      })}
      {lastCell >= 0 && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: (lastCell % SIZE) * cell,
            top: Math.floor(lastCell / SIZE) * cell,
            width: cell,
            height: cell,
            borderRadius: 5,
            borderWidth: 2,
            borderColor: C.gold,
          }}
        />
      )}
    </>
  );
}

// ---------- Filo dizme: sürüklenen gemi ----------

function DragShip({
  ship,
  cell,
  selected,
  onTap,
  onDrop,
  onGhost,
}: {
  ship: Ship;
  cell: number;
  selected: boolean;
  onTap: () => void;
  onDrop: (dr: number, dc: number) => void;
  onGhost: (dr: number, dc: number, on: boolean) => void;
}) {
  const pan = useRef(new Animated.ValueXY()).current;
  const lift = useRef(new Animated.Value(0)).current;
  const cb = useRef({ onTap, onDrop, onGhost, cell });
  cb.current = { onTap, onDrop, onGhost, cell };
  const last = useRef('');
  const responder = useMemo(() => {
    const settle = () => {
      Animated.spring(lift, { toValue: 0, useNativeDriver: ND, speed: 30 }).start();
      pan.setValue({ x: 0, y: 0 });
      cb.current.onGhost(0, 0, false);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        last.current = '';
        Animated.spring(lift, { toValue: 1, useNativeDriver: ND, speed: 30 }).start();
      },
      onPanResponderMove: (_, g) => {
        pan.setValue({ x: g.dx, y: g.dy });
        const dr = Math.round(g.dy / cb.current.cell);
        const dc = Math.round(g.dx / cb.current.cell);
        const k = `${dr},${dc}`;
        if (k !== last.current && (Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6)) {
          last.current = k;
          cb.current.onGhost(dr, dc, true);
        }
      },
      onPanResponderRelease: (_, g) => {
        settle();
        if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) cb.current.onTap();
        else cb.current.onDrop(Math.round(g.dy / cb.current.cell), Math.round(g.dx / cb.current.cell));
      },
      onPanResponderTerminate: settle,
    });
  }, [pan, lift]);
  const w = (ship.v ? 1 : ship.len) * cell;
  const h = (ship.v ? ship.len : 1) * cell;
  return (
    <Animated.View
      {...responder.panHandlers}
      style={{
        position: 'absolute',
        left: ship.c * cell,
        top: ship.r * cell,
        width: w,
        height: h,
        zIndex: selected ? 5 : 1,
        transform: [
          { translateX: pan.x },
          { translateY: pan.y },
          { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
        ],
      }}
    >
      {selected && (
        <View
          style={{
            position: 'absolute',
            left: 1,
            top: 1,
            right: 1,
            bottom: 1,
            borderRadius: 8,
            borderWidth: 2,
            borderColor: C.gold,
            backgroundColor: 'rgba(242,193,78,0.18)',
          }}
        />
      )}
      <ShipArt len={ship.len} cell={cell} v={ship.v} />
    </Animated.View>
  );
}

// ---------- Küçük parçalar ----------

// Kalan gemiler: gerçek gemi silüetleri (üstten); batanlar soluk ve üstü çizili.
function FleetStrip({ label, fleet, shots }: { label: string; fleet: Ship[]; shots: number[] }) {
  const sorted = [...fleet].sort((a, b) => b.len - a.len);
  const u = 11;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        rowGap: 3,
        paddingHorizontal: 12,
      }}
    >
      {!!label && (
        <Text maxFontSizeMultiplier={1.1} style={{ color: C.dim, fontSize: 12 }}>
          {label}
        </Text>
      )}
      {sorted.map((s, k) => {
        const dead = isSunk(s, shots);
        return (
          <View key={k} style={{ opacity: dead ? 0.32 : 1, justifyContent: 'center' }}>
            <ShipArt len={s.len} cell={u} tint={dead ? '#9AA7B5' : '#F3F7FA'} />
            {dead && <View style={{ position: 'absolute', left: 0, right: 0, height: 1.5, backgroundColor: C.red }} />}
          </View>
        );
      })}
    </View>
  );
}

function Btn({
  label,
  onPress,
  kind = 'gold',
  icon,
  flex,
}: {
  label: string;
  onPress: () => void;
  kind?: 'gold' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  flex?: boolean;
}) {
  const gold = kind === 'gold';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: flex ? 1 : undefined,
        minHeight: 46,
        borderRadius: 14,
        paddingHorizontal: 14,
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: gold ? C.gold : 'rgba(255,255,255,0.1)',
        borderWidth: gold ? 0 : 1,
        borderColor: C.line,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {icon && <Ionicons name={icon} size={17} color={gold ? C.goldInk : C.text} />}
      <Text maxFontSizeMultiplier={1.15} style={{ color: gold ? C.goldInk : C.text, fontWeight: '700', fontSize: 15 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const ROUND = {
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: 'rgba(8,24,40,0.45)',
  alignItems: 'center',
  justifyContent: 'center',
} as const;

// Sinematik deniz manzaralı başlık: gün batımında filo. Üstte ve altta yazı okunsun diye koyulaşır.
function Banner({ top, title, onClose, right }: { top: number; title: string; onClose: () => void; right: ReactNode }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const H = top + 62;
  return (
    <View style={{ height: H, overflow: 'hidden', backgroundColor: C.bg0 }}>
      <Image
        source={IMG.banner}
        resizeMode="cover"
        style={{ position: 'absolute', left: 0, top: 0, width, height: Math.max(H, width * 0.2936) }}
      />
      <LinearGradient
        colors={['rgba(8,20,36,0.62)', 'rgba(8,20,36,0.08)']}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, height: H * 0.7 }}
      />
      <LinearGradient colors={['rgba(18,58,86,0)', C.bg0]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 22 }} />
      <View style={{ position: 'absolute', left: 12, right: 12, top: top + 4, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Kapat" style={ROUND}>
          <Ionicons name="close" size={22} color="#fff" />
        </Pressable>
        <Text
          maxFontSizeMultiplier={1.1}
          numberOfLines={1}
          style={{
            flex: 1,
            color: '#fff',
            fontFamily: t.fonts.title,
            fontSize: 26,
            textShadowColor: 'rgba(8,20,36,0.85)',
            textShadowRadius: 10,
            textShadowOffset: { width: 0, height: 1 },
          }}
        >
          {title}
        </Text>
        {right}
      </View>
    </View>
  );
}

// Kazanma / kaybetme perdesi: zaferde gün batımında ilerleyen muzaffer filo ve kutlama; yenilgide sisli deniz ve hasarlı gemi.
// Altında maçın özeti (toplam atış, isabet oranı, batırılan gemi) ve rövanş.
type Stat = { shots: number; rate: number; sunk: number; total: number };
function EndScene({
  won,
  rival,
  score,
  stat,
  rematch,
  onPeek,
  onDone,
}: {
  won: boolean;
  rival: string;
  score: string;
  stat: Stat;
  rematch?: { label: string; onPress: () => void };
  onPeek: () => void;
  onDone: () => void;
}) {
  const l = useL();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const pop = useRef(new Animated.Value(0)).current;
  const loop = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const grow = pop.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }); // yazılar hiç görünmez kalmasın
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, useNativeDriver: ND, friction: 6, tension: 60 }).start();
    const lp = Animated.loop(Animated.timing(loop, { toValue: 1, duration: 7000, easing: Easing.linear, useNativeDriver: ND }));
    const dr = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: 14000, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(drift, { toValue: 0, duration: 14000, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ]),
    );
    lp.start();
    dr.start();
    return () => {
      lp.stop();
      dr.stop();
    };
  }, [pop, loop, drift]);
  const bits = useMemo(
    () =>
      Array.from({ length: 18 }, (_, k) => ({
        x: Math.random() * width,
        d: Math.random(),
        s: 5 + Math.random() * 6,
        c: ['#F2C14E', '#FFFFFF', '#7FD4E8', '#F28B6B'][k % 4],
      })),
    [width],
  );
  const heroH = Math.max(height * 0.56, width * 0.706); // sahne ekranın üst yarısını kaplar
  const dark = won ? '#0C2A44' : '#0B141C';
  const cells: [string, string][] = [
    [String(stat.shots), l('atış', 'shots')],
    [`%${stat.rate}`, l('isabet', 'accuracy')],
    [`${stat.sunk}/${stat.total}`, l('batan gemi', 'ships sunk')],
  ];
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden', backgroundColor: dark }}>
      {/* sahne: ağır ağır yaklaşan kamera */}
      <Animated.Image
        source={won ? IMG.win : IMG.lose}
        resizeMode="cover"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height: heroH,
          transform: [
            { scale: drift.interpolate({ inputRange: [0, 1], outputRange: [1.04, 1.14] }) },
            { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-6, 6] }) },
          ],
        }}
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0)']}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 40 }}
      />
      <LinearGradient
        colors={[won ? 'rgba(12,42,68,0)' : 'rgba(11,20,28,0)', dark]}
        style={{ position: 'absolute', left: 0, right: 0, top: heroH * 0.55, height: heroH * 0.46 }}
      />
      {won
        ? bits.map((b, k) => (
            <Animated.View
              key={k}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: b.x,
                top: -20,
                width: b.s,
                height: b.s * 1.6,
                borderRadius: 2,
                backgroundColor: b.c,
                transform: [
                  { translateY: loop.interpolate({ inputRange: [0, 1], outputRange: [-(b.d * height), height * (1.1 - b.d) + 40] }) },
                  { rotate: loop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${360 * (2 + (k % 3))}deg`] }) },
                ],
              }}
            />
          ))
        : // kayan sis
          [0, 1, 2].map((k) => (
            <Animated.View
              key={k}
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: heroH * (0.28 + k * 0.17),
                left: -width,
                width: width * 3,
                height: 90,
                transform: [
                  {
                    translateX: drift.interpolate({
                      inputRange: [0, 1],
                      outputRange: k % 2 ? [-width * 0.4, width * 0.4] : [width * 0.4, -width * 0.4],
                    }),
                  },
                ],
              }}
            >
              <LinearGradient
                colors={['rgba(196,206,214,0)', 'rgba(196,206,214,0.3)', 'rgba(196,206,214,0)']}
                style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
              />
            </Animated.View>
          ))}
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: heroH * 0.8,
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 20,
          transform: [{ scale: grow }],
        }}
      >
        <Text
          maxFontSizeMultiplier={1.1}
          style={{
            color: '#fff',
            fontFamily: t.fonts.title,
            fontSize: 44,
            textAlign: 'center',
            textShadowColor: 'rgba(0,0,0,0.6)',
            textShadowRadius: 12,
          }}
        >
          {won ? l('Zafer!', 'Victory!') : l('Filon battı', 'Your fleet sank')}
        </Text>
        <Text maxFontSizeMultiplier={1.2} style={{ color: C.text, fontSize: 15, textAlign: 'center' }}>
          {won
            ? l(`Amiral battı: ${rival} filosunu kaybetti.`, `${rival}’s fleet is sunk.`)
            : l(`Bu sefer ${rival} kazandı. Rövanş senin.`, `${rival} won this time. Rematch is yours.`)}
        </Text>
        <View style={{ flexDirection: 'row', alignSelf: 'stretch', gap: 8, marginTop: 10 }}>
          {cells.map(([v, k]) => (
            <View
              key={k}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 9,
                borderRadius: 14,
                backgroundColor: 'rgba(8,24,40,0.6)',
                borderWidth: 1,
                borderColor: C.line,
              }}
            >
              <Text maxFontSizeMultiplier={1.1} style={{ color: '#fff', fontWeight: '800', fontSize: 20 }}>
                {v}
              </Text>
              <Text
                maxFontSizeMultiplier={1.1}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{ color: C.dim, fontSize: 12 }}
              >
                {k}
              </Text>
            </View>
          ))}
        </View>
        <Text maxFontSizeMultiplier={1.1} style={{ color: C.gold, fontWeight: '800', fontSize: 15, marginTop: 4 }}>
          {l(`Skor ${score}`, `Score ${score}`)}
        </Text>
      </Animated.View>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 14, gap: 8 }}>
        {rematch && <Btn icon="reload" label={rematch.label} onPress={rematch.onPress} />}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn flex kind="ghost" icon="map-outline" label={l('Denizlere bak', 'See the boards')} onPress={onPeek} />
          <Btn flex kind="ghost" label={l('Bitir', 'Finish')} onPress={onDone} />
        </View>
      </View>
    </View>
  );
}

// ---------- Oyun ----------

export function Amiral({ game, coupleId, uid, partnerId, partnerName, myName, onExit }: GameProps) {
  const l = useL();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { couple, profile, partnerProfile } = useSession();
  const plus = usePlus();
  const am = game.amiral!;
  const other = uid === game.from ? game.to : game.from;
  const solo = !partnerJoined(game);
  const vsBot = solo && uid === game.from;
  const rival = vsBot ? l('Usta', 'the Master') : partnerName;
  const myFleet = am.fleets[uid];
  const theirFleet = useMemo(() => am.fleets[other] ?? [], [am.fleets, other]);
  const myShots = am.shots[uid] ?? [];
  const theirShots = am.shots[other] ?? [];
  const over = !!am.winner;
  const myTurn = am.turn === uid && !over;

  // tahta: genişliğe ve yüksekliğe sığan en büyük kare
  const cell = Math.max(22, Math.floor(Math.min((width - 24 - LABEL - 8) / SIZE, (height - insets.top - insets.bottom - 352) / SIZE)));
  const size = cell * SIZE;
  // Atış ekranında iki deniz birden görünür: rakip deniz büyük (atış buraya), kendi denizin küçük (gelen atışlar).
  // Geniş ekranda (tablet, yatay) ikisi eşit boyda yan yana durur.
  const wide = width >= 700;
  const avail = height - insets.top - insets.bottom - 230;
  const cellMe = wide ? 0 : Math.max(9, Math.min(17, Math.floor((avail * 0.3 - 20) / SIZE)));
  const cellThem = wide
    ? Math.max(20, Math.floor(Math.min((width / 2 - 20 - LABEL - 8) / SIZE, (avail - 40) / SIZE)))
    : Math.max(20, Math.floor(Math.min((width - 24 - LABEL - 8) / SIZE, (avail - (cellMe * SIZE + 22) - 46) / SIZE)));

  const [muted, setMuted] = useState(sfxMuted());
  const [, tick] = useState(0);

  useEffect(() => {
    setGameOpen(game.id);
    return () => setGameOpen(null);
  }, [game.id]);

  useFinishOnce(over, game, coupleId, uid);

  // Deniz sesi (döngü): ses açıkken ve oyun sürerken kısık çalar.
  // Yalnız bu ekran öndeyken ve uygulama açıkken çalar: başka sayfaya geçince ya da uygulama arka plana gidince susar
  // (oyun ekranı yığında altta kalabildiği için "ekran kapandı" beklenmez).
  const seaRef = useRef<AudioPlayer | null>(null);
  const [focused, setFocused] = useState(true);
  const [awake, setAwake] = useState(AppState.currentState === 'active');
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        try {
          seaRef.current?.pause(); // durum güncellemesini beklemeden hemen sus
        } catch {
          /* yok say */
        }
      };
    }, []),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => setAwake(st === 'active'));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    try {
      if (muted || over || !focused || !awake) {
        seaRef.current?.pause();
        return;
      }
      const p = (seaRef.current ??= createAudioPlayer(require('../../../assets/sfx/a_deniz.wav')));
      p.loop = true;
      p.volume = 0.22;
      p.play();
    } catch {
      /* ses çalamıyorsa oyun yine sürer */
    }
  }, [muted, over, focused, awake]);
  useEffect(
    () => () => {
      try {
        seaRef.current?.pause();
        seaRef.current?.remove();
      } catch {
        /* yok say */
      }
      seaRef.current = null;
    },
    [],
  );

  // Kalp atışı: partner bu ekranı açık tutuyor mu (çevrim içi göstergesi).
  useEffect(() => {
    if (over || !focused || !awake) return;
    const ping = () => pingAmiral(coupleId, game.id, uid).catch(() => {});
    ping();
    const a = setInterval(ping, 30000);
    const b = setInterval(() => tick((n) => n + 1), 15000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [coupleId, game.id, uid, over, focused, awake]);
  const partnerHere = !solo && Date.now() - (am.seen?.[other] ?? 0) < 80000;

  // Usta: partner katılmadıysa ve sıra ondaysa, kuranın telefonu atışı yaptırır (her atışta bir kez).
  const botTurn = vsBot && am.turn === game.to && !over && !!am.ready[uid];
  const botKey = theirShots.length;
  useEffect(() => {
    if (!botTurn) return;
    const tm = setTimeout(() => botAmiral(coupleId, game.id).catch(() => {}), 1500);
    return () => clearTimeout(tm);
  }, [botTurn, botKey, coupleId, game.id]);

  // ---- Yeni atış: animasyon ve ses ----
  const lastKey = am.last ? `${am.last.by}:${am.last.cell}` : '';
  const seenKey = useRef(lastKey); // ekran açılırken eski atış yeniden oynatılmaz
  const [fx, setFx] = useState<Fx>(null);
  useEffect(() => {
    if (!am.last || lastKey === seenKey.current) return;
    seenKey.current = lastKey;
    const ev = { ...am.last, at: Date.now() };
    setFx(ev);
    if (ev.by !== uid) sfx('a_top');
    const t1 = setTimeout(
      () => {
        sfx(ev.res === 'iska' ? 'a_su' : ev.res === 'batti' ? 'a_batis' : 'a_isabet');
        if (ev.res === 'batti') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        else if (ev.res === 'isabet') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      },
      ev.by !== uid ? 380 : 120,
    );
    const t2 = setTimeout(() => setFx((f) => (f && f.at === ev.at ? null : f)), 2600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [lastKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Bitiş perdesi ----
  const [endOn, setEndOn] = useState(over); // bitmiş oyuna girildiyse perde hemen, sessiz açılır
  const wasOver = useRef(over);
  useEffect(() => {
    if (!over || wasOver.current) return;
    wasOver.current = true;
    const tm = setTimeout(() => {
      setEndOn(true);
      sfx(am.winner === uid ? 'a_zafer' : 'a_yenilgi');
    }, 1900);
    return () => clearTimeout(tm);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Filo dizme ----
  const canReplace = !over && theirShots.length === 0; // bana atış yapılmadıysa filomu değiştirebilirim
  const [editing, setEditing] = useState(false);
  const placing = !over && (!am.ready[uid] || (editing && canReplace));
  const [ships, setShips] = useState<Ship[]>(() => myFleet ?? randomFleet());
  const [sel, setSel] = useState<number | null>(null);
  const [ghost, setGhost] = useState<{ s: Ship; ok: boolean } | null>(null);
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const shipsRef = useRef(ships);
  shipsRef.current = ships;

  const clamp = (s: Ship): Ship => ({
    ...s,
    r: Math.max(0, Math.min(SIZE - (s.v ? s.len : 1), s.r)),
    c: Math.max(0, Math.min(SIZE - (s.v ? 1 : s.len), s.c)),
  });
  const without = (i: number) => shipsRef.current.filter((_, j) => j !== i);
  const warn = () => {
    setHint(l('Buraya sığmıyor: gemiler birbirine değmemeli.', 'It doesn’t fit here: ships can’t touch.'));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  };
  function moved(i: number, dr: number, dc: number): Ship {
    const s = shipsRef.current[i];
    return clamp({ ...s, r: s.r + dr, c: s.c + dc });
  }
  function drop(i: number, dr: number, dc: number) {
    const next = moved(i, dr, dc);
    setSel(i);
    if (!fits(next, without(i))) return warn();
    setHint('');
    setShips(shipsRef.current.map((s, j) => (j === i ? next : s)));
    Haptics.selectionAsync();
  }
  function rotate(i: number) {
    const cur = shipsRef.current[i];
    setSel(i);
    if (cur.len === 1) return;
    const others = without(i);
    // ortasından döndür; sığmazsa yakın kaydırmaları dene
    const mid = Math.floor((cur.len - 1) / 2);
    const base: Ship = cur.v ? { r: cur.r + mid, c: cur.c - mid, len: cur.len } : { r: cur.r - mid, c: cur.c + mid, len: cur.len, v: true };
    const tries = [0, 1, -1, 2, -2, 3, -3];
    for (const a of tries)
      for (const b of tries) {
        const cand = clamp({ ...base, r: base.r + (base.v ? a : b), c: base.c + (base.v ? b : a) });
        if (fits(cand, others)) {
          setHint('');
          setShips(shipsRef.current.map((s, j) => (j === i ? cand : s)));
          Haptics.selectionAsync();
          return;
        }
      }
    warn();
  }
  async function ready() {
    if (busy || !validFleet(ships)) return;
    setBusy(true);
    try {
      const ok = await placeFleet(coupleId, game.id, uid, ships);
      if (ok) {
        setEditing(false);
        setSel(null);
        setHint('');
      } else setHint(l('Filo kaydedilemedi; oyun başlamış olabilir.', 'Couldn’t save the fleet; the game may have started.'));
    } catch {
      setHint(l('Bağlantı yok gibi; tekrar dene.', 'Looks like you’re offline; try again.'));
    }
    setBusy(false);
  }

  // ---- Atış ----
  const dead = useMemo(() => deadWater(theirFleet, myShots), [theirFleet, myShots]);
  async function shoot(i: number) {
    if (!myTurn || busy || myShots.includes(i) || dead.has(i) || !am.ready[other]) return;
    setBusy(true);
    sfx('a_top');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await fireAmiral(coupleId, game.id, uid, i);
      // Iskalayınca sıra partnere geçer: oyunda değilse haber ver.
      if (res === 'iska' && !solo && !partnerHere) {
        const en = partnerProfile?.lang === 'en';
        notifyTurn(
          partnerId,
          game.id,
          en ? 'Battleship: your turn ⚓' : 'Amiral Battı: sıra sende ⚓',
          en ? `${myName} missed. Your shot.` : `${myName} ıskaladı. Atış sırası sende.`,
        );
      }
    } catch {
      // ağ hatasında sessizce devam; kare yeniden denenebilir
    }
    setBusy(false);
  }

  // Rövanş: yeni bir Amiral Battı kurar (ana ekrandaki "oyun başlat" ile aynı akış ve aynı günlük sınır).
  const [rebusy, setRebusy] = useState(false);
  async function rematch() {
    if (rebusy || !couple) return;
    if (!plus.active && gamesToday(couple) >= FREE.gamesPerDay) return openPlus('game');
    setRebusy(true);
    try {
      const id = await sendInvite(coupleId, uid, partnerId, 'amiral');
      countGame(coupleId, couple).catch(() => {});
      const en = partnerProfile?.lang === 'en';
      notifyPartner(
        partnerId,
        en ? `${myName} wants a ${gameInfo('amiral', 'en').name} rematch ⚓` : `${myName} Amiral Battı rövanşı istiyor ⚓`,
        en ? 'Join when you’re free; the game is waiting for you.' : 'Müsait olunca katıl; oyun seni bekliyor.',
        { type: 'game', url: '/' },
      );
      router.replace({ pathname: '/game/[id]', params: { id } });
    } catch {
      setRebusy(false);
    }
  }
  const stat: Stat = {
    shots: myShots.length,
    rate: myShots.length ? Math.round((hitsOn(theirFleet, myShots) / myShots.length) * 100) : 0,
    sunk: theirFleet.filter((s) => isSunk(s, myShots)).length,
    total: theirFleet.length,
  };

  const wins = couple?.amiralWins ?? {};
  const score = `${wins[uid] ?? 0} – ${wins[partnerId] ?? 0}`;
  const left = (fleet: Ship[], shots: number[]) => fleet.filter((s) => !isSunk(s, shots)).length;

  // ---- Durum satırı ----
  const at = am.last ? coord(am.last.cell) : '';
  const lastLine = !am.last
    ? ''
    : am.last.by === uid
      ? am.last.res === 'iska'
        ? l(`${at}: ıska.`, `${at}: miss.`)
        : am.last.res === 'batti'
          ? l(`${at}: gemi battı! Tekrar at.`, `${at}: ship sunk! Shoot again.`)
          : l(`${at}: isabet! Tekrar at.`, `${at}: hit! Shoot again.`)
      : am.last.res === 'iska'
        ? l(`${rival} ${at} karesini ıskaladı.`, `${rival} missed at ${at}.`)
        : am.last.res === 'batti'
          ? l(`${rival} ${at} ile bir gemini batırdı.`, `${rival} sank your ship at ${at}.`)
          : l(`${rival} ${at} karesinde isabet ettirdi.`, `${rival} hit you at ${at}.`);
  const status = placing
    ? l('Filonu diz', 'Place your fleet')
    : !am.ready[other]
      ? l(`${partnerName} filosunu diziyor…`, `${partnerName} is placing their fleet…`)
      : myTurn
        ? l('Sıra sende · rakip denizde bir kareye dokun', 'Your turn · tap a square on the enemy sea')
        : vsBot
          ? l('Usta (yapay zekâ) nişan alıyor…', 'The Master (AI) is taking aim…')
          : partnerHere
            ? l(`${partnerName} nişan alıyor…`, `${partnerName} is taking aim…`)
            : l(
                `Sıra ${partnerName}'de · şu an oyunda değil, dönünce oynayacak`,
                `${partnerName}’s turn · away right now, will play when back`,
              );
  const partnerState = vsBot
    ? l('yapay zekâ', 'AI')
    : game.declined?.[partnerId]
      ? l('müsait değil', 'not free')
      : solo
        ? l('bekleniyor', 'waiting')
        : partnerHere
          ? l('oyunda', 'in game')
          : l('çevrim dışı', 'offline');

  const ring = (mine: boolean) => {
    const on = !over && !placing && !!am.ready[other] && (mine ? myTurn : !myTurn);
    return { borderWidth: 2, borderColor: on ? C.gold : 'transparent', borderRadius: 999, padding: 1 };
  };
  const mineLeft = left(myFleet ?? ships, theirShots);
  const theirLeft = left(theirFleet, myShots);

  const panel = (
    <View
      style={{
        marginHorizontal: 12,
        marginTop: -14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(8,24,40,0.72)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: C.line,
        paddingVertical: 6,
        paddingHorizontal: 8,
      }}
    >
      <View style={ring(true)}>
        <Avatar p={profile} name={myName} size={40} showMood={false} />
      </View>
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: C.text, fontWeight: '700', fontSize: 13 }}>
          {l('Sen', 'You')}
        </Text>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: C.dim, fontSize: 12 }}>
          {l(`${mineLeft} gemi`, `${mineLeft} ships`)}
        </Text>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text maxFontSizeMultiplier={1.1} style={{ color: C.gold, fontWeight: '800', fontSize: 17 }}>
          {score}
        </Text>
        <Text maxFontSizeMultiplier={1.0} style={{ color: C.dim, fontSize: 12 }}>
          {over
            ? l('bitti', 'done')
            : placing
              ? l('hazırlık', 'setup')
              : myTurn
                ? l('sıra sende', 'your turn')
                : l('sıra onda', 'their turn')}
        </Text>
      </View>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: C.text, fontWeight: '700', fontSize: 13 }}>
          {rival}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {!vsBot && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: partnerHere ? '#5BD48A' : '#8A97A6' }} />}
          <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: C.dim, fontSize: 12 }}>
            {partnerState} · {theirLeft}
          </Text>
        </View>
      </View>
      <View style={ring(false)}>
        {vsBot ? (
          <View
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#2B4C7E', alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="hardware-chip-outline" size={19} color="#fff" />
          </View>
        ) : (
          <View style={{ opacity: solo ? 0.55 : 1 }}>
            <Avatar p={partnerProfile} name={partnerName} size={40} showMood={false} />
          </View>
        )}
      </View>
    </View>
  );

  const statusBar = (
    <View
      style={{
        marginHorizontal: 12,
        borderRadius: 12,
        paddingVertical: 6,
        paddingHorizontal: 10,
        backgroundColor: myTurn ? C.gold : C.panel,
        borderWidth: 1,
        borderColor: myTurn ? C.gold : C.line,
      }}
    >
      <Text
        maxFontSizeMultiplier={1.15}
        numberOfLines={2}
        style={{ textAlign: 'center', fontWeight: '700', fontSize: 13.5, color: myTurn ? C.goldInk : C.text }}
      >
        {status}
      </Text>
      {!placing && !!lastLine && (
        <Text
          maxFontSizeMultiplier={1.15}
          numberOfLines={1}
          style={{ textAlign: 'center', fontSize: 12, color: myTurn ? '#5A4410' : C.dim }}
        >
          {lastLine}
        </Text>
      )}
    </View>
  );

  const banner = (
    <Banner
      top={insets.top}
      title="Amiral Battı"
      onClose={() => (onExit ? onExit() : router.back())}
      right={
        <>
          <Pressable
            onPress={() => {
              setSfxMuted(!muted);
              setMuted(!muted);
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={muted ? 'Sesi aç' : 'Sesi kapat'}
            style={ROUND}
          >
            <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={19} color="#fff" />
          </Pressable>
          <View style={ROUND}>
            <CallButton where="amiral" color="#fff" size={19} />
          </View>
        </>
      }
    />
  );

  const shell = (body: ReactNode, foot: ReactNode) => (
    <View style={{ flex: 1, backgroundColor: C.bg1 }}>
      <LinearGradient colors={[C.bg0, C.bg1]} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      {banner}
      {panel}
      <View style={{ flex: 1, justifyContent: 'center', gap: 8, paddingVertical: 8 }}>{body}</View>
      <View style={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 10, gap: 8 }}>{foot}</View>
    </View>
  );

  if (placing) {
    return shell(
      <>
        {statusBar}
        <BoardFrame cell={cell}>
          {ghost && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: ghost.s.c * cell + 1,
                top: ghost.s.r * cell + 1,
                width: (ghost.s.v ? 1 : ghost.s.len) * cell - 2,
                height: (ghost.s.v ? ghost.s.len : 1) * cell - 2,
                borderRadius: 7,
                borderWidth: 2,
                borderColor: ghost.ok ? '#7CE0A0' : C.red,
                backgroundColor: ghost.ok ? 'rgba(124,224,160,0.25)' : 'rgba(228,87,61,0.28)',
              }}
            />
          )}
          {ships.map((s, i) => (
            <DragShip
              key={i}
              ship={s}
              cell={cell}
              selected={sel === i}
              onTap={() => rotate(i)}
              onDrop={(dr, dc) => drop(i, dr, dc)}
              onGhost={(dr, dc, on) => {
                if (!on) return setGhost(null);
                const next = moved(i, dr, dc);
                setSel(i);
                setGhost({ s: next, ok: fits(next, without(i)) });
              }}
            />
          ))}
        </BoardFrame>
        <Text
          maxFontSizeMultiplier={1.15}
          style={{ textAlign: 'center', color: hint ? '#FFB3A3' : C.dim, fontSize: 12.5, paddingHorizontal: 16 }}
        >
          {hint || l('Gemiyi sürükle · dokununca döner · gemiler birbirine değmez', 'Drag a ship · tap to rotate · ships can’t touch')}
        </Text>
      </>,
      <>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn
            flex
            kind="ghost"
            icon="shuffle"
            label={l('Rastgele', 'Random')}
            onPress={() => {
              setShips(randomFleet());
              setSel(null);
              setHint('');
            }}
          />
          <Btn
            flex
            kind="ghost"
            icon="refresh"
            label={l('Döndür', 'Rotate')}
            onPress={() => (sel === null ? setHint(l('Önce bir gemiye dokun.', 'Tap a ship first.')) : rotate(sel))}
          />
        </View>
        <Btn icon="checkmark" label={busy ? l('Kaydediliyor…', 'Saving…') : l('Hazırım', 'Ready')} onPress={ready} />
      </>,
    );
  }

  const fxThem = fx && fx.by === uid ? fx : null;
  const fxMe = fx && fx.by === other ? fx : null;
  const lastOnThem = am.last && am.last.by === uid ? am.last.cell : -1;
  const lastOnMe = am.last && am.last.by === other ? am.last.cell : -1;

  const ct = cellThem;
  const cm = wide ? cellThem : cellMe;
  const theirTurn = !over && !myTurn && !!am.ready[other];
  const cap = { color: C.text, fontWeight: '700' as const, fontSize: 12.5 };
  const themBoard = (
    <View style={{ gap: 6 }}>
      <Text maxFontSizeMultiplier={1.1} style={[cap, { textAlign: 'center' }]}>
        {l(`Rakip deniz · ${rival}`, `Enemy sea · ${rival}`)}
      </Text>
      <BoardFrame cell={ct} glow={myTurn}>
        {/* oyun bitince rakibin batmamış gemileri de görünür */}
        {over &&
          theirFleet
            .filter((s) => !isSunk(s, myShots))
            .map((s, k) => (
              <View key={k} pointerEvents="none" style={{ position: 'absolute', left: s.c * ct, top: s.r * ct }}>
                <ShipArt len={s.len} cell={ct} v={s.v} />
              </View>
            ))}
        {/* batan geminin çevresi: orada gemi olamaz */}
        {[...dead]
          .filter((x) => !myShots.includes(x))
          .map((x) => (
            <View
              key={`d${x}`}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: (x % SIZE) * ct + ct * 0.4,
                top: Math.floor(x / SIZE) * ct + ct * 0.4,
                width: ct * 0.2,
                height: ct * 0.2,
                borderRadius: ct,
                backgroundColor: 'rgba(255,255,255,0.28)',
              }}
            />
          ))}
        <Marks fleet={theirFleet} shots={myShots} cell={ct} fresh={fxThem} lastCell={lastOnThem} />
        <Pressable
          disabled={!myTurn || busy}
          onPress={(e) => {
            const c = Math.floor(e.nativeEvent.locationX / ct);
            const r = Math.floor(e.nativeEvent.locationY / ct);
            if (r >= 0 && c >= 0 && r < SIZE && c < SIZE) shoot(cellOf(r, c));
          }}
          style={{ position: 'absolute', left: 0, top: 0, width: ct * SIZE, height: ct * SIZE }}
        />
      </BoardFrame>
      <FleetStrip label={l('Rakip filo:', 'Enemy fleet:')} fleet={theirFleet} shots={myShots} />
    </View>
  );
  const meFrame = (
    <BoardFrame cell={cm} mini={!wide} glow={theirTurn}>
      {(myFleet ?? [])
        .filter((s) => !isSunk(s, theirShots))
        .map((s, k) => (
          <Ripple key={`r${k}`} ship={s} cell={cm} delay={k * 420} />
        ))}
      {(myFleet ?? [])
        .filter((s) => !isSunk(s, theirShots))
        .map((s, k) => (
          <View key={k} pointerEvents="none" style={{ position: 'absolute', left: s.c * cm, top: s.r * cm }}>
            <ShipArt len={s.len} cell={cm} v={s.v} />
          </View>
        ))}
      <Marks fleet={myFleet ?? []} shots={theirShots} cell={cm} fresh={fxMe} lastCell={lastOnMe} />
    </BoardFrame>
  );
  const meHits = hitsOn(myFleet ?? [], theirShots);
  const boards = wide ? (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
      {themBoard}
      <View style={{ gap: 6 }}>
        <Text maxFontSizeMultiplier={1.1} style={[cap, { textAlign: 'center' }]}>
          {l('Senin denizin', 'Your sea')}
        </Text>
        {meFrame}
        <FleetStrip label={l('Filon:', 'Your fleet:')} fleet={myFleet ?? []} shots={theirShots} />
      </View>
    </View>
  ) : (
    <>
      {themBoard}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 }}>
        {meFrame}
        <View style={{ flex: 1, gap: 5 }}>
          <Text maxFontSizeMultiplier={1.1} style={cap}>
            {l('Senin denizin', 'Your sea')}
          </Text>
          <Text maxFontSizeMultiplier={1.1} style={{ color: C.dim, fontSize: 12 }}>
            {l(`${rival}: ${theirShots.length} atış, ${meHits} isabet`, `${rival}: ${theirShots.length} shots, ${meHits} hits`)}
          </Text>
          <View style={{ alignItems: 'flex-start' }}>
            <FleetStrip label="" fleet={myFleet ?? []} shots={theirShots} />
          </View>
        </View>
      </View>
    </>
  );

  const soloLine =
    solo && uid === game.from && !over
      ? game.declined?.[partnerId]
        ? l(`${partnerName} şimdi müsait değil; Usta'ya karşı oynuyorsun.`, `${partnerName} isn’t free now; you’re playing the Master.`)
        : l(
            `${partnerName}'e haber gitti. Katılırsa Usta'nın yerini alır.`,
            `${partnerName} was notified. If they join, they replace the Master.`,
          )
      : '';

  return (
    <View style={{ flex: 1 }}>
      {shell(
        <>
          {statusBar}
          {boards}
        </>,
        <>
          {!!soloLine && (
            <Text maxFontSizeMultiplier={1.15} style={{ textAlign: 'center', color: C.dim, fontSize: 12 }}>
              {soloLine}
            </Text>
          )}
          {over ? (
            <Btn label={l('Sonucu göster', 'Show result')} onPress={() => setEndOn(true)} />
          ) : (
            canReplace && (
              <Pressable
                onPress={() => {
                  setShips(myFleet ?? randomFleet());
                  setSel(null);
                  setHint('');
                  setEditing(true);
                }}
                hitSlop={8}
                style={{ alignSelf: 'center', minHeight: 36, justifyContent: 'center' }}
              >
                <Text maxFontSizeMultiplier={1.15} style={{ color: C.gold, fontSize: 13, fontWeight: '700' }}>
                  {l('Filomu yeniden diz', 'Rearrange my fleet')}
                </Text>
              </Pressable>
            )
          )}
        </>,
      )}
      {over && endOn && (
        <EndScene
          won={am.winner === uid}
          rival={rival}
          score={score}
          stat={stat}
          rematch={{ label: rebusy ? l('Kuruluyor…', 'Setting up…') : l('Rövanş', 'Rematch'), onPress: rematch }}
          onPeek={() => setEndOn(false)}
          onDone={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      )}
    </View>
  );
}
