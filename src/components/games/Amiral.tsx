import Ionicons from '@expo/vector-icons/Ionicons';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, AppState, Easing, PanResponder, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { SIZE, cellOf, deadWater, fits, hitsOn, isSunk, markOf, randomFleet, shipAt, validFleet, type Ship } from '../../lib/amiral';
import { shipShapes, silhouette, U } from '../../lib/amiralArt';
import { botAmiral, fireAmiral, gameInfo, partnerJoined, pingAmiral, placeFleet, sendInvite, type GameProps } from '../../lib/games';
import * as Haptics from '../../lib/haptics';
import { useL } from '../../lib/i18n';
import { countGame, FREE, gamesToday, openPlus, usePlus } from '../../lib/plus';
import { notifyPartner, setGameOpen } from '../../lib/push';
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

// ---------- Gemi ----------

const ShipArt = memo(function ShipArt({ len, cell, v, tint }: { len: number; cell: number; v?: boolean; tint?: string }) {
  const shapes = useMemo(() => shipShapes(len), [len]);
  const w = len * cell;
  const art = (
    <Svg width={w} height={cell} viewBox={`0 0 ${len * U} ${U}`}>
      {shapes.map((s, k) => (
        <Path
          key={k}
          d={s.d}
          fill={s.fill ?? 'none'}
          stroke={s.stroke ?? 'none'}
          strokeWidth={s.sw ?? 0}
          opacity={s.o ?? 1}
          strokeLinecap="round"
        />
      ))}
      {tint && <Path d={shapes[1].d} fill={tint} />}
    </Svg>
  );
  if (!v) return art;
  // dikey: kutu cell × len*cell; çizim ortasından 90° döner (pruva aşağıda)
  return (
    <View style={{ width: cell, height: w }}>
      <View style={{ position: 'absolute', left: (cell - w) / 2, top: (w - cell) / 2, transform: [{ rotate: '90deg' }] }}>{art}</View>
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

// Hafif dalgalı, derinlik hissi veren yüzey: koyulaşan zemin + iki yöne kayan dalga çizgileri + ızgara.
const Sea = memo(function Sea({ size }: { size: number }) {
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const la = Animated.loop(Animated.timing(a, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: ND }));
    const lb = Animated.loop(Animated.timing(b, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: ND }));
    la.start();
    lb.start();
    return () => {
      la.stop();
      lb.stop();
    };
  }, [a, b]);
  const waves = useMemo(() => {
    // periyodu "size" olan dalga çizgileri: iki tahta genişliğinde çizilir, bir tahta kayınca başa sarar
    const rows = (off: number, amp: number, n: number) => {
      let d = '';
      const q = size / 4;
      for (let k = 0; k < n; k++) {
        d += `M0,${((k + 0.5) * size) / n + off} `;
        for (let x = 0; x < size * 2; x += q * 2) d += `q${q / 2},${-amp} ${q},0 t${q},0 `;
      }
      return d;
    };
    return [rows(0, size * 0.018, 7), rows(size / 14, size * 0.012, 6)];
  }, [size]);
  const grid = [];
  const cell = size / SIZE;
  const ln = 'rgba(255,255,255,0.07)'; // koordinat okunur, deniz bozulmaz
  for (let k = 1; k < SIZE; k++) {
    grid.push(
      <View key={`v${k}`} style={{ position: 'absolute', left: k * cell - 0.5, top: 0, width: 1, height: size, backgroundColor: ln }} />,
    );
    grid.push(
      <View key={`h${k}`} style={{ position: 'absolute', top: k * cell - 0.5, left: 0, height: 1, width: size, backgroundColor: ln }} />,
    );
  }
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, overflow: 'hidden', borderRadius: 6 }}
    >
      <LinearGradient
        colors={['#2A86A6', '#17607F', '#0E4263']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', left: 0, top: 0, width: size, height: size }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [-size, 0] }) }],
        }}
      >
        <Svg width={size * 2} height={size}>
          <Path d={waves[0]} stroke="rgba(255,255,255,0.16)" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transform: [{ translateX: b.interpolate({ inputRange: [0, 1], outputRange: [0, -size] }) }],
        }}
      >
        <Svg width={size * 2} height={size}>
          <Path d={waves[1]} stroke="rgba(170,230,245,0.14)" strokeWidth={1} fill="none" strokeLinecap="round" />
        </Svg>
      </Animated.View>
      {grid}
      {/* kenarlarda derinlik */}
      <LinearGradient
        colors={['rgba(3,20,36,0.35)', 'transparent']}
        style={{ position: 'absolute', left: 0, top: 0, width: size, height: size * 0.12 }}
      />
      <LinearGradient
        colors={['transparent', 'rgba(3,20,36,0.4)']}
        style={{ position: 'absolute', left: 0, bottom: 0, width: size, height: size * 0.14 }}
      />
    </View>
  );
});

// ---------- Atış izleri ----------

// Iska: su sıçrar (yeni atışta), yerinde küçük bir halka kalır.
const MissMark = memo(function MissMark({ cell, fresh }: { cell: number; fresh: boolean }) {
  const a = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  useEffect(() => {
    if (fresh) Animated.timing(a, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: ND }).start();
  }, [fresh, a]);
  const drops = [0, 1, 2, 3, 4, 5];
  return (
    <View pointerEvents="none" style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
      {fresh && (
        <>
          <Animated.View
            style={{
              position: 'absolute',
              width: cell * 0.9,
              height: cell * 0.9,
              borderRadius: cell,
              borderWidth: 2,
              borderColor: 'rgba(255,255,255,0.9)',
              opacity: a.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
              transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1.7] }) }],
            }}
          />
          <Animated.View
            style={{
              position: 'absolute',
              width: cell * 0.9,
              height: cell * 0.9,
              borderRadius: cell,
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.7)',
              opacity: a.interpolate({ inputRange: [0, 0.35, 0.5, 1], outputRange: [0, 0, 0.8, 0] }),
              transform: [{ scale: a.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.2, 0.2, 1.3] }) }],
            }}
          />
          {drops.map((k) => {
            const ang = (k / drops.length) * Math.PI * 2 + 0.4;
            return (
              <Animated.View
                key={k}
                style={{
                  position: 'absolute',
                  width: cell * 0.14,
                  height: cell * 0.14,
                  borderRadius: cell,
                  backgroundColor: '#E8F7FC',
                  opacity: a.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 0.6, 0] }),
                  transform: [
                    { translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(ang) * cell * 0.75] }) },
                    {
                      translateY: a.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [0, Math.sin(ang) * cell * 0.5 - cell * 0.5, Math.sin(ang) * cell * 0.75],
                      }),
                    },
                  ],
                }}
              />
            );
          })}
        </>
      )}
      <Animated.View
        style={{
          width: cell * 0.36,
          height: cell * 0.36,
          borderRadius: cell,
          borderWidth: 1.5,
          borderColor: 'rgba(255,255,255,0.75)',
          backgroundColor: 'rgba(255,255,255,0.16)',
          opacity: a,
        }}
      />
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
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: cell * 0.46,
        height: cell * 0.46,
        borderRadius: cell,
        backgroundColor: 'rgba(36,40,48,0.78)',
        opacity: s.interpolate({ inputRange: [0, 0.22, 1], outputRange: [0, 0.65, 0] }),
        transform: [
          { translateY: s.interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.88] }) },
          { translateX: s.interpolate({ inputRange: [0, 1], outputRange: [0, cell * 0.22] }) },
          { scale: s.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.55] }) },
        ],
      }}
    />
  );
});

// İsabet: patlama (yeni atışta), ardından yanan ateş ve yükselen duman.
const HitMark = memo(function HitMark({ cell, fresh }: { cell: number; fresh: boolean }) {
  const boom = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  const flick = useRef(new Animated.Value(0)).current;
  const ms = useRef(1900 + Math.random() * 700).current;
  useEffect(() => {
    if (fresh) Animated.timing(boom, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
    const d = 250 + Math.random() * 170;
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
      {/* ateş: dış turuncu, iç sarı */}
      <Animated.View
        style={{
          position: 'absolute',
          width: cell * 0.56,
          height: cell * 0.62,
          borderTopLeftRadius: cell,
          borderTopRightRadius: cell,
          borderBottomLeftRadius: cell * 0.3,
          borderBottomRightRadius: cell * 0.3,
          backgroundColor: '#F26B21',
          opacity: boom,
          transform: [
            { scaleY: flick.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1.14] }) },
            { scaleX: flick.interpolate({ inputRange: [0, 1], outputRange: [1.06, 0.92] }) },
          ],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          top: cell * 0.36,
          width: cell * 0.3,
          height: cell * 0.36,
          borderRadius: cell,
          backgroundColor: '#FFD34D',
          opacity: boom,
          transform: [{ scale: flick.interpolate({ inputRange: [0, 1], outputRange: [1.1, 0.8] }) }],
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
                width: cell * 0.09,
                height: cell * 0.09,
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
      {/* patlama parlaması */}
      {fresh && (
        <Animated.View
          style={{
            position: 'absolute',
            width: cell,
            height: cell,
            borderRadius: cell,
            backgroundColor: '#FFF1B8',
            opacity: boom.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] }),
            transform: [{ scale: boom.interpolate({ inputRange: [0, 1], outputRange: [0.2, 2.2] }) }],
          }}
        />
      )}
    </View>
  );
});

// Batan gemi: bütünüyle görünür; yeni battıysa yana yatıp kararır, sonra enkaz olarak kalır.
const Wreck = memo(function Wreck({ ship, cell, fresh }: { ship: Ship; cell: number; fresh: boolean }) {
  const a = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  useEffect(() => {
    if (fresh)
      Animated.timing(a, { toValue: 1, duration: 1500, delay: 250, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start();
  }, [fresh, a]);
  const w = (ship.v ? 1 : ship.len) * cell;
  const h = (ship.v ? ship.len : 1) * cell;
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
          transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.18] }) }],
        }}
      />
      <Animated.View
        style={{
          opacity: a.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] }), // battıktan sonra su yüzeyinin altında
          transform: [
            { rotate: a.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '-5deg', '4deg'] }) },
            { scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) },
            { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, cell * 0.08] }) },
          ],
        }}
      >
        <ShipArt len={ship.len} cell={cell} v={ship.v} tint="rgba(8,40,66,0.7)" />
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

// Kalan gemiler: yandan gemi silüetleri; batanlar soluk ve üstü çizili.
function FleetStrip({ label, fleet, shots }: { label: string; fleet: Ship[]; shots: number[] }) {
  const sorted = [...fleet].sort((a, b) => b.len - a.len);
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        rowGap: 4,
        paddingHorizontal: 12,
      }}
    >
      <Text maxFontSizeMultiplier={1.1} style={{ color: C.dim, fontSize: 12 }}>
        {label}
      </Text>
      {sorted.map((s, k) => {
        const dead = isSunk(s, shots);
        return (
          <View key={k} style={{ opacity: dead ? 0.3 : 1 }}>
            <Svg width={s.len * 9.5} height={11} viewBox={`0 0 ${s.len * 14} 12`}>
              <Path d={silhouette(s.len)} fill={dead ? '#9AA7B5' : '#F3F7FA'} />
            </Svg>
            {dead && <View style={{ position: 'absolute', left: 0, right: 0, top: 5, height: 1.5, backgroundColor: C.red }} />}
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

// Deniz ve gemi temalı başlık: gün batımı göğü, ufukta filo, altında dalgalar.
function Banner({ top, title, onClose, right }: { top: number; title: string; onClose: () => void; right: ReactNode }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const H = top + 62;
  const hor = H - 22;
  const q = width / 8;
  const wave = (x0: number, y: number, amp: number) => {
    let d = `M${x0},${y} q${q / 2},${-amp} ${q},0 `;
    for (let k = 0; k < 9; k++) d += `t${q},0 `;
    return d;
  };
  const sil = (x: number, k: number, len: number) => (
    <Path key={x} d={silhouette(len)} fill="rgba(18,38,58,0.9)" transform={`translate(${x},${hor - 11 * k}) scale(${k})`} />
  );
  return (
    <View style={{ height: H }}>
      <LinearGradient
        colors={['#2B4C7E', '#C96F5A', '#F4B860']}
        locations={[0, 0.62, 1]}
        style={{ position: 'absolute', left: 0, top: 0, right: 0, height: hor }}
      />
      <LinearGradient colors={['#1D6384', C.bg0]} style={{ position: 'absolute', left: 0, right: 0, top: hor, height: H - hor }} />
      <Svg width={width} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Circle cx={width * 0.72} cy={hor} r={26} fill="rgba(255,236,170,0.35)" />
        <Circle cx={width * 0.72} cy={hor} r={15} fill="#FFE9A8" />
        {sil(width * 0.08, 1.5, 4)}
        {sil(width * 0.36, 1.05, 3)}
        {sil(width * 0.86, 0.9, 2)}
        <Path d={wave(0, hor + 7, 4)} stroke="rgba(255,255,255,0.35)" strokeWidth={1.2} fill="none" />
        <Path d={wave(-q / 2, hor + 14, 3)} stroke="rgba(255,255,255,0.2)" strokeWidth={1} fill="none" />
      </Svg>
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
            textShadowColor: 'rgba(8,20,36,0.7)',
            textShadowRadius: 8,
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

// Kazanma / kaybetme perdesi: zaferde gün batımında ilerleyen filo ve kutlama; yenilgide sisli deniz ve hasarlı gemi.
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
  const sink = useRef(new Animated.Value(0)).current;
  const grow = pop.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }); // yazılar hiç görünmez kalmasın
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, useNativeDriver: ND, friction: 6, tension: 60 }).start();
    const lp = Animated.loop(
      Animated.timing(loop, { toValue: 1, duration: won ? 7000 : 3200, easing: Easing.linear, useNativeDriver: ND }),
    );
    const dr = Animated.loop(Animated.timing(drift, { toValue: 1, duration: 26000, easing: Easing.linear, useNativeDriver: ND }));
    lp.start();
    dr.start();
    if (!won)
      Animated.timing(sink, { toValue: 1, duration: 2600, delay: 300, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start();
    return () => {
      lp.stop();
      dr.stop();
    };
  }, [won, pop, loop, drift, sink]);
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
  const hor = height * 0.3; // ufuk
  const bob = loop.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -3, 0, 3, 0] });
  const big = Math.min(60, width / 6.5);
  const cells: [string, string][] = [
    [String(stat.shots), l('atış', 'shots')],
    [`%${stat.rate}`, l('isabet', 'accuracy')],
    [`${stat.sunk}/${stat.total}`, l('batan gemi', 'ships sunk')],
  ];
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      <LinearGradient
        colors={won ? ['#27457A', '#C8684F', '#F6BE63'] : ['#2A3644', '#56616C', '#7C8790']}
        locations={[0, 0.7, 1]}
        style={{ position: 'absolute', left: 0, top: 0, right: 0, height: hor }}
      />
      <LinearGradient
        colors={won ? ['#E59A55', '#1F6E8C', '#0C344F'] : ['#5E6B76', '#24333F', '#0B141C']}
        locations={[0, 0.25, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: hor, bottom: 0 }}
      />
      {won ? (
        <>
          {/* güneş ve sudaki yansıması */}
          <View
            style={{
              position: 'absolute',
              left: width / 2 - 70,
              top: hor - 70,
              width: 140,
              height: 70,
              borderTopLeftRadius: 70,
              borderTopRightRadius: 70,
              backgroundColor: 'rgba(255,230,160,0.28)',
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: width / 2 - 34,
              top: hor - 34,
              width: 68,
              height: 34,
              borderTopLeftRadius: 34,
              borderTopRightRadius: 34,
              backgroundColor: '#FFE7A6',
            }}
          />
          <LinearGradient
            colors={['rgba(255,226,150,0.55)', 'rgba(255,226,150,0)']}
            style={{ position: 'absolute', left: width / 2 - 26, top: hor, width: 52, height: height * 0.3 }}
          />
          {/* ufukta ilerleyen filo */}
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: hor - 31,
              left: 0,
              transform: [
                { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-width * 0.9, width] }) },
                { translateY: bob },
              ],
            }}
          >
            <Svg width={width * 0.9} height={(width * 0.9 * 34) / 300} viewBox="0 0 300 34">
              <Path d={silhouette(4)} fill="rgba(20,30,52,0.92)" transform="translate(150,4) scale(2.3)" />
              <Path d={silhouette(3)} fill="rgba(20,30,52,0.85)" transform="translate(74,12) scale(1.7)" />
              <Path d={silhouette(2)} fill="rgba(20,30,52,0.78)" transform="translate(18,17) scale(1.3)" />
            </Svg>
          </Animated.View>
          {bits.map((b, k) => (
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
          ))}
        </>
      ) : (
        <>
          {/* sis katmanları */}
          {[0, 1, 2].map((k) => (
            <Animated.View
              key={k}
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: hor - 46 + k * 34,
                left: -width,
                width: width * 3,
                height: 70,
                transform: [{ translateX: drift.interpolate({ inputRange: [0, 1], outputRange: k % 2 ? [0, width] : [width, 0] }) }],
              }}
            >
              <LinearGradient
                colors={['rgba(200,208,214,0)', 'rgba(200,208,214,0.34)', 'rgba(200,208,214,0)']}
                style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
              />
            </Animated.View>
          ))}
          {[0, 1, 2, 3, 4].map((k) => (
            <Animated.View
              key={`b${k}`}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: width / 2 - 50 + k * 22,
                top: hor + 40,
                width: 8 + (k % 3) * 4,
                height: 8 + (k % 3) * 4,
                borderRadius: 20,
                borderWidth: 1.5,
                borderColor: 'rgba(190,225,240,0.6)',
                opacity: loop.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.9, 0] }),
                transform: [{ translateY: loop.interpolate({ inputRange: [0, 1], outputRange: [20 + k * 6, -70 - k * 12] }) }],
              }}
            />
          ))}
        </>
      )}
      {/* öndeki gemi: zaferde süzülür, yenilgide yana yatıp batar */}
      <Animated.View
        style={{
          position: 'absolute',
          top: hor + 20,
          left: width / 2 - big * 2,
          opacity: won ? 1 : sink.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }),
          transform: won
            ? [{ translateY: bob }]
            : [
                { translateY: sink.interpolate({ inputRange: [0, 1], outputRange: [0, 30] }) },
                { rotate: sink.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '18deg'] }) },
              ],
        }}
      >
        <ShipArt len={4} cell={big} tint={won ? undefined : 'rgba(8,40,66,0.6)'} />
        {!won && (
          <View
            style={{
              position: 'absolute',
              left: big * 1.5,
              top: 0,
              width: big,
              height: big,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Smoke cell={big * 1.4} ms={2400} />
          </View>
        )}
      </Animated.View>
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: hor + 20 + big + 44,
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
            textShadowColor: 'rgba(0,0,0,0.5)',
            textShadowRadius: 10,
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
                backgroundColor: 'rgba(8,24,40,0.5)',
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
      await fireAmiral(coupleId, game.id, uid, i);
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
