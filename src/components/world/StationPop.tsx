import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '../../lib/haptics';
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
  type Farm,
  type ProdJob,
  type RecipeId,
  type Station,
} from '../../lib/farm';
import { ART, stockArt } from '../../lib/farmArt';
import { clockL, decorNameL, lowerL, productNameL, timeLeftL } from '../../lib/farmEn';
import { useL, useLang } from '../../lib/i18n';
import { FONT_BODY, FONT_TITLE_IT, G, G_SHADOW, GText, Label, Shelf, SoftButton, SoftClose, SoftTileBg, StatPill } from './FarmUI';

// Atölye paneli (Çiftlik Arayüz Sistemi): ekranın altından açılan krem pencere.
// Üstte tarifler (büyük ürün görselleri), ortada seçili tarifin kartı (malzeme yuvaları, stok, süre, kazanç),
// altta tezgâh: üretim sırası gerçek ürün görselleriyle, kalan süre ve hazır olacağı saatle.
// Üretim iki yolla başlar: "Üret" düğmesi ya da tarifi tezgâha (ya da çiftlikteki atölyenin üstüne) sürüklemek.
// Atölyeyi taşımak ve kaldırmak Düzenle modundadır; burada yoktur.
const TILE = 58; // tarif yuvası
const SLOT = 50; // tezgâh yuvası (küçük: alt alan yer kaplamasın)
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
  const { lang } = useLang();
  const l = useL();
  const moved = useRef(false);
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(scale, { toValue: picked ? 1.1 : 1, useNativeDriver: true, friction: 6, tension: 140 }).start();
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
  const name = productNameL(lang, id, r.name);
  return (
    <View
      {...pr.panHandlers}
      accessibilityRole="button"
      accessibilityLabel={state === 'locked' ? l(`${name}, ${r.lvl}. seviyede açılır`, `${name}, unlocks at level ${r.lvl}`) : name}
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
        {picked && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: -7,
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: G.gold,
              borderWidth: 1.5,
              borderColor: G.white,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="checkmark" size={11} color="#4A3312" />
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
          marginTop: 8,
          alignSelf: 'stretch',
          paddingHorizontal: 1,
          textAlign: 'center',
          fontFamily: picked ? 'DMSans_700Bold' : FONT_BODY,
          fontSize: 12,
          color: picked ? G.ink : G.muted,
        }}
      >
        {state === 'locked' ? l(`Seviye ${r.lvl}`, `Level ${r.lvl}`) : name}
      </Text>
    </View>
  );
}

// Tezgâh yuvası: üretimdeki ürün, altında durum ve saat. Yeni iş gelince yuva hafifçe zıplar; hazır olunca yeşil çerçeveyle parlar.
function JobSlot({ job, now, onPress }: { job: ProdJob; now: number; onPress: () => void }) {
  const { lang } = useLang();
  const l = useL();
  const name = productNameL(lang, job.recipe, RECIPES[job.recipe].name);
  const done = job.ready <= now;
  const waiting = !done && job.at > now; // önündeki iş bitmeden başlamaz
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
        done
          ? l(`${name} hazır, topla`, `${name} is ready, collect`)
          : waiting
            ? l(`${name} sırada, ${clockL(lang, job.ready)} hazır olur`, `${name} is queued, ready at ${clockL(lang, job.ready)}`)
            : l(`${name}, ${timeLeftL(lang, job.ready - now)} kaldı`, `${name}, ${timeLeftL(lang, job.ready - now)} left`)
      }
      hitSlop={4}
      style={{ width: SLOT + 16, alignItems: 'center' }}
    >
      <Animated.View
        style={{
          width: SLOT,
          height: SLOT,
          borderRadius: 12,
          backgroundColor: G.white,
          borderWidth: 2,
          borderColor: done ? G.olive : waiting ? G.line : G.gold,
          opacity: waiting ? 0.75 : 1,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: Animated.multiply(pop, glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] })) }],
          ...G_SHADOW,
        }}
      >
        <Icon k={job.recipe} size={SLOT - 10} />
      </Animated.View>
      <GText size={12.5} color={done ? G.oliveDark : G.ink} style={{ marginTop: 3 }}>
        {done ? l('Hazır', 'Ready') : waiting ? l('Sırada', 'Queued') : timeLeftL(lang, job.ready - now)}
      </GText>
      {!done && (
        <>
          <View style={{ width: SLOT - 6, height: 4, borderRadius: 2, backgroundColor: G.linen, overflow: 'hidden', marginVertical: 2 }}>
            <View style={{ width: `${v * 100}%`, height: 4, backgroundColor: G.gold }} />
          </View>
          <Text maxFontSizeMultiplier={1.0} numberOfLines={1} style={{ fontFamily: FONT_BODY, fontSize: 12, color: G.muted }}>
            {clockL(lang, job.ready)}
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
  const { lang } = useLang();
  const l = useL();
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
  const pName = pk && pr ? productNameL(lang, pk, pr.name) : '';
  const stuff = (k: string) => productNameL(lang, k, PRODUCT_NAME[k]);
  const pState = pk ? stateOf(pk) : null;
  const needs = pr ? Object.entries(pr.needs) : [];
  const why =
    pState === 'locked'
      ? l(`${pr?.lvl}. seviyede açılır`, `Unlocks at level ${pr?.lvl}`)
      : pState === 'full'
        ? l('Tezgâh dolu · hazır olanı topla', 'Counter full · collect what’s ready')
        : pState === 'missing'
          ? l('', 'Missing ') +
            needs
              .filter(([k, q]) => (farm.stock[k] ?? 0) < q)
              .map(([k, q]) => `${q - (farm.stock[k] ?? 0)} ${lowerL(lang, stuff(k))}`)
              .join(', ') +
            l(' eksik', '')
          : '';

  const wait = jobs.filter((j) => j.ready > now).sort((a, b) => a.ready - b.ready);
  const allAt = wait.length ? clockL(lang, wait[wait.length - 1].ready) : '';
  const sub = !jobs.length
    ? l('Tezgâh boş', 'Counter empty')
    : l(`Tezgâh ${jobs.length}/${slots}`, `Counter ${jobs.length}/${slots}`) +
      (ready ? l(` · ${ready} ürün hazır`, ` · ${ready} ready`) : '') +
      (wait.length ? l(` · hepsi ${allAt}’de hazır`, ` · all ready at ${allAt}`) : '');
  const rush = (j: ProdJob) => {
    if (!onRush) return;
    const cost = rushCost(j, now);
    const gems = gemsOf(farm);
    const jn = productNameL(lang, j.recipe, RECIPES[j.recipe].name);
    if (gems < cost)
      Alert.alert(
        l('Elmas yetmiyor', 'Not enough gems'),
        l(`Bu üretimi hemen bitirmek ${cost} elmas ister; sizde ${gems} var.`, `Finishing this now takes ${cost} gems; you have ${gems}.`),
      );
    else
      Alert.alert(
        l('Hemen bitir', 'Finish now'),
        l(`${jn} için ${cost} elmas harcansın mı? (Sizde ${gems} elmas var.)`, `Spend ${cost} gems on ${jn}? (You have ${gems} gems.)`),
        [
          { text: l('Vazgeç', 'Cancel'), style: 'cancel' },
          { text: l(`${cost} elmasla bitir`, `Finish for ${cost} gems`), onPress: () => onRush(j.id) },
        ],
      );
  };
  const next = wait[0];
  const openN = list.filter((id) => stateOf(id) !== 'locked').length;
  const maxH = box.h - top - bottom - 8;
  const art = ART[d.sp] ? d.sp : null;

  return (
    <View ref={rootRef} onLayout={measure} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 46 }}>
      {/* Karartı: çiftliğe dokunuşu keser, dokununca pencere kapanır. */}
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: enter }}>
        <Pressable
          accessibilityLabel={l('Atölyeyi kapat', 'Close workshop')}
          onPress={close}
          style={{ flex: 1, backgroundColor: 'rgba(40,28,14,0.42)' }}
        />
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
                <GText size={21}>{decorNameL(lang, st, d.name)}</GText>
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
              contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 }}
              onScroll={measure}
              scrollEventThrottle={64}
            >
              <Label style={{ marginLeft: 2 }}>{l(`Tarifler · ${openN} açık`, `Recipes · ${openN} open`)}</Label>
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

              {/* 2 · Seçili ürün: görsel, ad, süre ve kazanç; altında malzemeler ve tek belirgin Üret düğmesi */}
              {pr && pk && (
                <View
                  style={{
                    marginTop: 12,
                    borderRadius: 18,
                    backgroundColor: G.white,
                    borderWidth: 1.5,
                    borderColor: G.gold,
                    overflow: 'hidden',
                    ...G_SHADOW,
                    shadowColor: '#C9A24B',
                    shadowOpacity: 0.28,
                  }}
                >
                  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 10, backgroundColor: '#FFF9E6' }}>
                    <View
                      style={{
                        width: 78,
                        height: 78,
                        borderRadius: 14,
                        backgroundColor: '#F6EDD8',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon k={pk} size={70} />
                    </View>
                    <View style={{ flex: 1, gap: 6 }}>
                      <GText size={20} lines={2}>
                        {pName}
                      </GText>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <StatPill text={timeLeftL(lang, pr.mins * MIN)} />
                        <StatPill art="coin" text={pr.sell} />
                        <StatPill star text={pr.xp} />
                      </View>
                    </View>
                  </View>
                  <View style={{ height: 1, backgroundColor: G.linen }} />
                  <View style={{ padding: 10, gap: 8 }}>
                    <Label>{l('Malzemeler', 'Ingredients')}</Label>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, rowGap: 6 }}>
                      {needs.map(([k, q]) => {
                        const have = farm.stock[k] ?? 0;
                        return (
                          <View
                            key={k}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 6,
                              paddingLeft: 4,
                              paddingRight: 8,
                              height: 46,
                              borderRadius: 12,
                              backgroundColor: have < q ? G.roseBg : '#F8F1DF',
                              borderWidth: 1,
                              borderColor: have < q ? '#D49A90' : G.line,
                            }}
                          >
                            <Icon k={k} size={38} />
                            <View>
                              <Text
                                maxFontSizeMultiplier={1.0}
                                numberOfLines={1}
                                style={{ fontFamily: FONT_BODY, fontSize: 12, color: G.muted, maxWidth: 78 }}
                              >
                                {stuff(k)}
                              </Text>
                              <Text
                                maxFontSizeMultiplier={1.0}
                                style={{ fontFamily: 'DMSans_700Bold', fontSize: 14, color: have < q ? '#9C4A40' : G.ink }}
                              >
                                {`${have > 999 ? '999+' : have} / ${q}`}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                    <SoftButton
                      label={
                        pState === 'ok'
                          ? l(`Üret · ${timeLeftL(lang, pr.mins * MIN)}`, `Make · ${timeLeftL(lang, pr.mins * MIN)}`)
                          : why || l('Üret', 'Make')
                      }
                      kind={pState === 'ok' ? 'green' : 'soft'}
                      height={44}
                      size={15}
                      disabled={pState !== 'ok'}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                        onCook(pk);
                      }}
                    />
                    {pState === 'ok' && (
                      <Text
                        maxFontSizeMultiplier={1.0}
                        style={{ fontFamily: FONT_TITLE_IT, fontSize: 12.5, color: G.muted, textAlign: 'center', marginTop: -3 }}
                      >
                        {l('ya da tarifi tezgâha sürükle', 'or drag the recipe onto the counter')}
                      </Text>
                    )}
                  </View>
                </View>
              )}

              {/* 3 · Tezgâh: üretim sırası (tek satır, küçük yuvalar) */}
              <View style={{ height: 1, backgroundColor: G.linen, marginTop: 12, marginHorizontal: -12 }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, marginLeft: 2, gap: 8 }}>
                <Label style={{ flex: 1 }}>{l(`Tezgâh · ${jobs.length}/${slots}`, `Counter · ${jobs.length}/${slots}`)}</Label>
                {ready > 0 && <SoftButton height={34} size={13} label={l(`Topla (${ready})`, `Collect (${ready})`)} onPress={onCollect} />}
                {next && !!onRush && (
                  <SoftButton
                    kind="gold"
                    height={34}
                    size={13}
                    label={l(`${rushCost(next, now)} · Hızlandır`, `${rushCost(next, now)} · Speed up`)}
                    icon={<Image source={ART.elmas.src} style={{ width: 15, height: 15 }} resizeMode="contain" />}
                    onPress={() => rush(next)}
                  />
                )}
              </View>
              <View
                ref={benchRef}
                onLayout={measure}
                style={{
                  marginTop: 6,
                  borderRadius: 14,
                  paddingVertical: 6,
                  paddingHorizontal: 4,
                  backgroundColor: drag && over ? '#EEF2DC' : '#F8F1DF',
                  borderWidth: 1.5,
                  borderStyle: drag ? 'dashed' : 'solid',
                  borderColor: drag ? (over ? G.olive : G.gold) : G.line,
                }}
              >
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', rowGap: 6 }}>
                  {jobs.map((j) => (
                    <JobSlot key={j.id} job={j} now={now} onPress={() => (j.ready <= now ? onCollect() : rush(j))} />
                  ))}
                  {Array.from({ length: Math.max(0, slots - jobs.length) }, (_, k) => (
                    <View key={`e${k}`} style={{ width: 44, height: SLOT, alignItems: 'center', justifyContent: 'center' }}>
                      <View
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          borderWidth: 1.5,
                          borderColor: '#D9C59C',
                          borderStyle: 'dashed',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="add" size={16} color="#C4AE86" />
                      </View>
                    </View>
                  ))}
                </View>
              </View>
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
