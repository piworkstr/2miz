import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, Animated, Easing, Image, PanResponder, Pressable, ScrollView, Text, View, type ImageSourcePropType } from 'react-native';
import {
  DECOR,
  gemsOf,
  hasAll,
  MIN,
  PRODUCT_NAME,
  RECIPES,
  rushCost,
  stationJobs,
  stationOf,
  stationSlots,
  STOCK_EMOJI,
  timeLeft,
  type Farm,
  type ProdJob,
  type RecipeId,
  type Station,
} from '../../lib/farm';
import { ART, stockArt } from '../../lib/farmArt';
import { FONT_BODY, FONT_TITLE_IT, G, G_SHADOW, GText, Label, Shelf, SoftButton, SoftClose, SoftTileBg, StatPill } from './FarmUI';

// Atölye paneli (Çiftlik Arayüz Sistemi): ekranın altından açılan krem pencere.
// Üstte tarifler (büyük ürün görselleri), ortada seçili tarifin kartı (malzeme yuvaları, stok, süre, kazanç),
// altta tezgâh: üretim sırası gerçek ürün görselleriyle, kalan süre ve hazır olacağı saatle.
// Üretim iki yolla başlar: "Üret" düğmesi ya da tarifi tezgâha (ya da çiftlikteki atölyenin üstüne) sürüklemek.
// Atölyeyi taşımak ve kaldırmak Düzenle modundadır; burada yoktur.
const TILE = 58; // tarif yuvası
const SLOT = 62; // tezgâh yuvası
const DROP = 80; // çiftlikteki atölyeye bırakma yarıçapı

function Icon({ k, size }: { k: string; size: number }) {
  const a = stockArt(k);
  if (a)
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
        {/* temas gölgesi: ürün yüzeye oturur */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: size * 0.04,
            width: size * 0.62,
            height: size * 0.13,
            borderRadius: size * 0.1,
            backgroundColor: 'rgba(70,45,20,0.16)',
          }}
        />
        <Image source={a.src} style={{ width: size, height: size }} resizeMode="contain" />
      </View>
    );
  return (
    <GText size={Math.round(size * 0.6)} style={{ lineHeight: size, height: size, fontFamily: undefined }}>
      {STOCK_EMOJI[k] ?? '📦'}
    </GText>
  );
}

type St = 'ok' | 'missing' | 'full' | 'locked';
type DragApi = {
  touch: (on: boolean) => void; // parmak tarifte: pencerenin kaydırması durur, sürükleme bölünmez
  start: (id: RecipeId, x: number, y: number) => void;
  move: (x: number, y: number) => void;
  end: (id: RecipeId, x: number, y: number, moved: boolean) => void;
};
const clock = (ms: number) => new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

// Tarif yuvası: dokununca seçilir, sürüklenince parmağı izler. Seçiliyken ince altın çerçeve ve hafif ışık.
function RecipeTile({
  id,
  state,
  picked,
  hidden,
  stock,
  api,
}: {
  id: RecipeId;
  state: St;
  picked: boolean;
  hidden: boolean;
  stock: number;
  api: React.RefObject<DragApi | null>;
}) {
  const moved = useRef(false);
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(scale, { toValue: picked ? 1.06 : 1, useNativeDriver: true, friction: 6, tension: 140 }).start();
  }, [picked, scale]);
  const pr = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          moved.current = false;
          api.current?.touch(true);
        },
        onPanResponderMove: (_e, g) => {
          if (!moved.current && Math.hypot(g.dx, g.dy) > 8) {
            moved.current = true;
            api.current?.start(id, g.moveX, g.moveY);
          }
          if (moved.current) api.current?.move(g.moveX, g.moveY);
        },
        onPanResponderRelease: (_e, g) => api.current?.end(id, g.moveX, g.moveY, moved.current),
        onPanResponderTerminate: (_e, g) => api.current?.end(id, g.moveX, g.moveY, false),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );
  const r = RECIPES[id];
  return (
    <View
      {...pr.panHandlers}
      accessibilityRole="button"
      accessibilityLabel={state === 'locked' ? `${r.name}, ${r.lvl}. seviyede açılır` : r.name}
      accessibilityState={{ selected: picked }}
      style={{ width: '20%', alignItems: 'center', opacity: hidden ? 0.35 : 1, paddingVertical: 3 }}
    >
      <Animated.View style={{ width: TILE, height: TILE, alignItems: 'center', justifyContent: 'center', transform: [{ scale }] }}>
        <SoftTileBg on={picked} />
        <View style={{ opacity: state === 'locked' ? 0.35 : 1 }}>
          <Icon k={id} size={TILE - 12} />
        </View>
        {state === 'locked' && (
          <View
            style={{
              position: 'absolute',
              right: -4,
              top: -4,
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: G.muted,
              borderWidth: 1.5,
              borderColor: G.white,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="lock-closed" size={11} color="#fff" />
          </View>
        )}
        {state !== 'locked' && stock > 0 && (
          <StatPill text={`×${stock > 999 ? '999+' : stock}`} size={12} style={{ position: 'absolute', right: -6, top: -7 }} />
        )}
      </Animated.View>
      <Text
        maxFontSizeMultiplier={1.0}
        numberOfLines={1}
        style={{
          marginTop: 5,
          alignSelf: 'stretch',
          paddingHorizontal: 1,
          textAlign: 'center',
          fontFamily: picked ? 'DMSans_700Bold' : FONT_BODY,
          fontSize: 12,
          color: picked ? G.ink : G.muted,
        }}
      >
        {state === 'locked' ? `Seviye ${r.lvl}` : r.name}
      </Text>
    </View>
  );
}

// Tezgâh yuvası: üretimdeki ürün, altında durum ve saat. Yeni iş gelince yuva hafifçe zıplar; hazır olunca yeşil çerçeveyle parlar.
function JobSlot({ job, now, onPress }: { job: ProdJob; now: number; onPress: () => void }) {
  const done = job.ready <= now;
  const pop = useRef(new Animated.Value(0.6)).current;
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, friction: 5, tension: 160 }).start();
  }, [pop]);
  useEffect(() => {
    if (!done) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [done, glow]);
  const total = Math.max(1, job.ready - job.at);
  const v = Math.max(0, Math.min(1, 1 - (job.ready - now) / total));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        done ? `${RECIPES[job.recipe].name} hazır, topla` : `${RECIPES[job.recipe].name}, ${timeLeft(job.ready - now)} kaldı`
      }
      hitSlop={4}
      style={{ flex: 1, alignItems: 'center', minWidth: SLOT + 8 }}
    >
      <Animated.View
        style={{
          width: SLOT,
          height: SLOT,
          borderRadius: 14,
          backgroundColor: G.white,
          borderWidth: 2,
          borderColor: done ? G.olive : v > 0 ? G.gold : G.line,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: Animated.multiply(pop, glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] })) }],
          ...G_SHADOW,
        }}
      >
        <Icon k={job.recipe} size={SLOT - 14} />
      </Animated.View>
      <GText size={13} color={done ? G.oliveDark : G.ink} style={{ marginTop: 5 }}>
        {done ? 'Hazır' : timeLeft(job.ready - now)}
      </GText>
      {done ? (
        <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 12, color: G.muted }}>
          Dokun, topla
        </Text>
      ) : (
        <>
          <View style={{ width: SLOT - 8, height: 5, borderRadius: 3, backgroundColor: G.linen, overflow: 'hidden', marginVertical: 3 }}>
            <View style={{ width: `${v * 100}%`, height: 5, backgroundColor: G.gold }} />
          </View>
          <Text maxFontSizeMultiplier={1.0} numberOfLines={1} style={{ fontFamily: FONT_BODY, fontSize: 12, color: G.muted }}>
            {`${clock(job.ready)}’de`}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function StationPop({
  farm,
  i,
  now,
  level,
  sx,
  sy,
  spr,
  box,
  top,
  bottom,
  onCook,
  onCollect,
  onRush,
  onClose,
}: {
  farm: Farm;
  i: number;
  now: number;
  level: number;
  sx: number; // atölyenin ekrandaki yeri (çizim yoksa)
  sy: number;
  spr: { src: ImageSourcePropType; left: number; top: number; w: number; h: number } | null; // atölye çiziminin ekrandaki yeri
  box: { w: number; h: number };
  top: number; // üstte ve altta boş bırakılacak pay (güvenli alan)
  bottom: number;
  onCook: (r: RecipeId) => void;
  onCollect: () => void;
  onRush?: (job: string) => void; // üretimi elmasla hemen bitir
  onRemove?: () => void; // kullanılmıyor: kaldırma Düzenle modunda
  onClose: () => void;
}) {
  const t = farm.tiles[i];
  const st = (t && t.k === 'decor' ? t.item : 'firin') as Station;
  const d = DECOR[st as keyof typeof DECOR];
  const jobs = stationJobs(farm, st);
  const slots = Math.max(stationSlots(st, level), jobs.length);
  const full = jobs.length >= slots;
  const ready = jobs.filter((j) => j.ready <= now).length;
  const list = (Object.keys(RECIPES) as RecipeId[])
    .filter((id) => stationOf(id, farm) === st)
    // Soldan sağa: önce açılan önce gelir; aynı seviyede açılanlarda ucuz (basit) olan solda durur. Sıra hiç değişmez.
    .sort((a, b) => RECIPES[a].lvl - RECIPES[b].lvl || RECIPES[a].sell - RECIPES[b].sell || a.localeCompare(b))
    // Açılmış tarifler ve sıradaki tek kilitli tarif (ne geleceği görünsün).
    .filter((id, _k, all) => RECIPES[id].lvl <= level || all.filter((q) => RECIPES[q].lvl > level).indexOf(id) < 1)
    .slice(0, 10);
  const stateOf = (id: RecipeId): St =>
    level < RECIPES[id].lvl ? 'locked' : full ? 'full' : hasAll(farm, RECIPES[id].needs) ? 'ok' : 'missing';

  // Pencere açılınca yapılabilen ilk ürün seçili gelir: kart boş kalmaz.
  const [pick, setPick] = useState<RecipeId | null>(() => list.find((id) => stateOf(id) === 'ok') ?? list[0] ?? null);
  const [drag, setDrag] = useState<RecipeId | null>(null);
  const [over, setOver] = useState(false);
  const [hold, setHold] = useState(false);
  const xy = useRef(new Animated.ValueXY()).current;
  const overRef = useRef(false);

  // Açılış: panel alttan yaylanarak gelir, karartı belirir. Kapanış: hızlıca aşağı süzülür.
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, useNativeDriver: true, friction: 9, tension: 80 }).start();
  }, [enter]);
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(enter, { toValue: 0, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => onClose());
  };

  // Bırakma alanları pencere koordinatında: tezgâh (ölçülür) ve çiftlikteki atölye çizimi.
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const benchRef = useRef<ComponentRef<typeof View>>(null);
  const off = useRef({ x: 0, y: 0 });
  const bench = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const measure = () => {
    rootRef.current?.measureInWindow((x: number, y: number) => {
      off.current = { x, y };
    });
    benchRef.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      bench.current = { x, y, w, h };
    });
  };
  const mcx = spr ? spr.left + spr.w / 2 : sx;
  const mcy = spr ? spr.top + spr.h / 2 : sy;
  const near = (px: number, py: number) => {
    const b = bench.current;
    if (b.w > 0 && px > b.x - 8 && px < b.x + b.w + 8 && py > b.y - 14 && py < b.y + b.h + 14) return true;
    return Math.hypot(px - off.current.x - mcx, py - off.current.y - mcy) < DROP;
  };

  const api = useRef<DragApi | null>(null);
  api.current = {
    touch: (on) => setHold(on),
    start: (id, x, y) => {
      measure();
      xy.setValue({ x: x - off.current.x - 38, y: y - off.current.y - 38 });
      overRef.current = false;
      setOver(false);
      setDrag(id);
      setPick(id);
      Haptics.selectionAsync().catch(() => {});
    },
    move: (x, y) => {
      xy.setValue({ x: x - off.current.x - 38, y: y - off.current.y - 38 });
      const o = near(x, y);
      if (o !== overRef.current) {
        overRef.current = o;
        setOver(o);
        if (o) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    },
    end: (id, x, y, moved) => {
      setHold(false);
      setDrag(null);
      setOver(false);
      if (!moved) {
        Haptics.selectionAsync().catch(() => {});
        setPick(id);
        return;
      }
      if (!near(x, y)) return;
      if (stateOf(id) === 'ok') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onCook(id);
      } else setPick(id); // neden olmadığı kartta yazar
    },
  };

  const pk = pick && list.includes(pick) ? pick : null;
  const pr = pk ? RECIPES[pk] : null;
  const pState = pk ? stateOf(pk) : null;
  const needs = pr ? Object.entries(pr.needs) : [];
  const why =
    pState === 'locked'
      ? `${pr?.lvl}. seviyede açılır`
      : pState === 'full'
        ? 'Tezgâh dolu · hazır olanı topla'
        : pState === 'missing'
          ? needs
              .filter(([k, q]) => (farm.stock[k] ?? 0) < q)
              .map(([k, q]) => `${q - (farm.stock[k] ?? 0)} ${PRODUCT_NAME[k].toLocaleLowerCase('tr-TR')}`)
              .join(', ') + ' eksik'
          : '';

  const wait = jobs.filter((j) => j.ready > now).sort((a, b) => a.ready - b.ready);
  const sub = !jobs.length
    ? 'Tezgâh boş'
    : `Tezgâh ${jobs.length}/${slots}` +
      (ready ? ` · ${ready} ürün hazır` : '') +
      (wait.length ? ` · hepsi ${clock(wait[wait.length - 1].ready)}’de hazır` : '');
  const rush = (j: ProdJob) => {
    if (!onRush) return;
    const cost = rushCost(j, now);
    if (gemsOf(farm) < cost) Alert.alert('Elmas yetmiyor', `Bu üretimi hemen bitirmek ${cost} elmas ister; sizde ${gemsOf(farm)} var.`);
    else
      Alert.alert('Hemen bitir', `${RECIPES[j.recipe].name} için ${cost} elmas harcansın mı? (Sizde ${gemsOf(farm)} elmas var.)`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: `${cost} elmasla bitir`, onPress: () => onRush(j.id) },
      ]);
  };
  const next = wait[0];
  const maxH = box.h - top - bottom - 8;
  const art = ART[d.sp] ? d.sp : null;

  return (
    <View ref={rootRef} onLayout={measure} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 46 }}>
      {/* Karartı: çiftliğe dokunuşu keser, dokununca pencere kapanır. */}
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: enter }}>
        <Pressable accessibilityLabel="Atölyeyi kapat" onPress={close} style={{ flex: 1, backgroundColor: 'rgba(40,28,14,0.42)' }} />
      </Animated.View>
      <Animated.View
        style={{
          position: 'absolute',
          left: 8,
          right: 8,
          bottom,
          maxHeight: maxH,
          opacity: enter,
          transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }],
        }}
      >
        <View
          style={{
            backgroundColor: G.oak,
            borderRadius: 24,
            padding: 3,
            maxHeight: maxH,
            ...G_SHADOW,
            shadowOpacity: 0.3,
            shadowRadius: 18,
          }}
        >
          <View
            style={{
              backgroundColor: G.cream,
              borderRadius: 21,
              borderWidth: 1,
              borderColor: G.goldLine,
              overflow: 'hidden',
              flexShrink: 1,
            }}
          >
            {/* Başlık */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingHorizontal: 14,
                paddingTop: 12,
                paddingBottom: 10,
                borderBottomWidth: 1,
                borderBottomColor: G.linen,
              }}
            >
              {art && <Image source={ART[art].src} style={{ width: 48, height: 48 }} resizeMode="contain" />}
              <View style={{ flex: 1 }}>
                <GText size={21}>{d.name}</GText>
                <Text maxFontSizeMultiplier={1.0} numberOfLines={1} style={{ fontFamily: FONT_BODY, fontSize: 12.5, color: G.muted }}>
                  {sub}
                </Text>
              </View>
              <SoftClose onPress={close} />
            </View>
            <ScrollView
              bounces={false}
              scrollEnabled={!drag && !hold}
              showsVerticalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: 14 }}
              onScroll={measure}
              scrollEventThrottle={64}
            >
              <Label style={{ marginLeft: 2 }}>Tarifler</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6, rowGap: 6 }}>
                {list.map((id) => (
                  <RecipeTile
                    key={id}
                    id={id}
                    state={stateOf(id)}
                    picked={pk === id}
                    hidden={drag === id}
                    stock={farm.stock[id] ?? 0}
                    api={api}
                  />
                ))}
              </View>

              {/* Seçili tarifin kartı */}
              {pr && pk && (
                <View
                  style={{
                    marginTop: 12,
                    borderRadius: 18,
                    backgroundColor: G.white,
                    borderWidth: 1,
                    borderColor: G.line,
                    padding: 12,
                    ...G_SHADOW,
                    shadowOpacity: 0.1,
                  }}
                >
                  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                    <View
                      style={{
                        width: 92,
                        height: 92,
                        borderRadius: 16,
                        backgroundColor: '#F6EDD8',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon k={pk} size={82} />
                    </View>
                    <View style={{ flex: 1, gap: 6 }}>
                      <GText size={20} lines={2}>
                        {pr.name}
                      </GText>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <StatPill text={timeLeft(pr.mins * MIN)} />
                        <StatPill art="coin" text={pr.sell} />
                        <StatPill star text={pr.xp} />
                      </View>
                      {pState === 'ok' && (
                        <Text
                          maxFontSizeMultiplier={1.0}
                          style={{ fontFamily: FONT_TITLE_IT, fontSize: 13, lineHeight: 17, color: G.muted }}
                        >
                          Üret’e dokun ya da tezgâha sürükle
                        </Text>
                      )}
                    </View>
                  </View>
                  <Label style={{ marginTop: 12 }}>Malzemeler</Label>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 8, gap: 10 }}>
                    <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 8 }}>
                      {needs.map(([k, q]) => {
                        const have = farm.stock[k] ?? 0;
                        return (
                          <View key={k} style={{ alignItems: 'center', width: 62 }}>
                            <View style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
                              <SoftTileBg />
                              <Icon k={k} size={44} />
                            </View>
                            <StatPill text={`${have > 999 ? '999+' : have}/${q}`} bad={have < q} size={12.5} style={{ marginTop: -9 }} />
                            <Text
                              maxFontSizeMultiplier={1.0}
                              numberOfLines={1}
                              style={{ fontFamily: FONT_BODY, fontSize: 12, color: G.muted, marginTop: 3, maxWidth: 66 }}
                            >
                              {PRODUCT_NAME[k] ?? k}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                    <View style={{ alignItems: 'center', gap: 4, maxWidth: 124, alignSelf: 'center' }}>
                      <SoftButton
                        label="Üret"
                        disabled={pState !== 'ok'}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                          onCook(pk);
                        }}
                        style={{ minWidth: 92 }}
                      />
                      {!!why && (
                        <Text
                          maxFontSizeMultiplier={1.0}
                          numberOfLines={3}
                          style={{ fontFamily: FONT_BODY, fontSize: 12, lineHeight: 15, color: '#9C4A40', textAlign: 'center' }}
                        >
                          {why}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>
              )}

              {/* Tezgâh: üretim sırası */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, marginLeft: 2, gap: 8 }}>
                <Label style={{ flex: 1 }}>Tezgâh · üretim sırası</Label>
                {next && !!onRush && (
                  <SoftButton
                    kind="gold"
                    height={34}
                    size={13}
                    label={`${rushCost(next, now)} · Hızlandır`}
                    icon={<Image source={ART.elmas.src} style={{ width: 15, height: 15 }} resizeMode="contain" />}
                    onPress={() => rush(next)}
                  />
                )}
              </View>
              <View
                ref={benchRef}
                onLayout={measure}
                style={{
                  marginTop: 8,
                  borderRadius: 16,
                  paddingTop: 8,
                  backgroundColor: drag && over ? '#EEF2DC' : 'transparent',
                  borderWidth: 1.5,
                  borderStyle: drag ? 'dashed' : 'solid',
                  borderColor: drag ? (over ? G.olive : G.gold) : 'transparent',
                }}
              >
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', rowGap: 8 }}>
                  {jobs.map((j) => (
                    <JobSlot key={j.id} job={j} now={now} onPress={() => (j.ready <= now ? onCollect() : rush(j))} />
                  ))}
                  {Array.from({ length: Math.max(0, slots - jobs.length) }, (_, k) => (
                    <View key={`e${k}`} style={{ flex: 1, alignItems: 'center', minWidth: SLOT + 8 }}>
                      <View
                        style={{
                          width: SLOT,
                          height: SLOT,
                          borderRadius: 14,
                          borderWidth: 1.5,
                          borderColor: '#DCCBA6',
                          borderStyle: 'dashed',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="add" size={20} color="#C4AE86" />
                      </View>
                      <Text maxFontSizeMultiplier={1.0} style={{ fontFamily: FONT_BODY, fontSize: 12, color: G.muted, marginTop: 5 }}>
                        Boş
                      </Text>
                    </View>
                  ))}
                </View>
                <Shelf style={{ marginTop: 6 }} />
              </View>
              {ready > 0 && <SoftButton label={`Hazır ${ready} ürünü topla`} onPress={onCollect} style={{ marginTop: 10 }} />}
            </ScrollView>
          </View>
        </View>
      </Animated.View>
      {/* Parmağın altındaki ürün */}
      {drag && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 76,
            height: 76,
            borderRadius: 18,
            backgroundColor: G.white,
            borderWidth: 2,
            borderColor: over ? G.olive : G.gold,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [...xy.getTranslateTransform(), { scale: 1.08 }],
            ...G_SHADOW,
            shadowOpacity: 0.3,
          }}
        >
          <Icon k={drag} size={62} />
        </Animated.View>
      )}
    </View>
  );
}
