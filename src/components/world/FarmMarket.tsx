import { router } from 'expo-router';
import { useNeighbors } from '../../lib/farmVisit';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { G, G_SHADOW, GText, Label, Shelf, SoftClose, StatPill } from './FarmUI';
import { dayKey } from '../../lib/date';
import {
  farmAction,
  TOOL_MAX,
  TOOLS,
  TOOLS_ON,
  toolsOf,
  type ToolId,
  levelOf,
  xpOf,
  PRICE,
  PRODUCT_NAME,
  STALL_GOODS,
  STALL_MAX,
  STOCK_EMOJI,
  stallPrice,
  type Farm,
} from '../../lib/farm';
import {
  buyListing,
  createListing,
  loadMarket,
  MARKET_HOURS,
  MARKET_MAX,
  MARKET_MAX_QTY,
  settleMine,
  takeBack,
  traderOffers,
  unitRange,
  type Listing,
} from '../../lib/market';
import { ART, stockArt } from '../../lib/farmArt';

type Who = { coupleId: string; uid: string; name: string; partnerName: string };
const label = (key: string, n: number) => `${n} ${PRODUCT_NAME[key] ?? key}`;

// Çiftliğin kendi renkleri: krem zemin, ahşap çerçeve.
const INK = '#4A2E1C';
const MUTED = '#8A7358';
const BROWN = '#EADBBB'; // ince kenarlık (sade görünüm)
const CREAM = '#FBF5E8';
const CELL = '#FFFFFF';
const LINE = '#EADBBB';
const SAND = '#EADBBB'; // ikincil düğme ve başlık zemini
const ROSE = '#6C7E43'; // asıl düğme ve seçili sekme (yeşil)
const GOLD = '#4A2E1C';

function Icon({ k, size }: { k: string; size: number }) {
  const a = stockArt(k);
  if (a)
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: size * 0.03,
            width: size * 0.6,
            height: size * 0.12,
            borderRadius: size * 0.1,
            backgroundColor: 'rgba(70,45,20,0.18)',
          }}
        />
        <Image source={a.src} style={{ width: size, height: size }} resizeMode="contain" />
      </View>
    );
  if (k === 'balta' || k === 'kazma')
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={k === 'balta' ? 'hammer' : 'construct'} size={Math.round(size * 0.7)} color={MUTED} />
      </View>
    );
  return (
    <Text
      maxFontSizeMultiplier={1.0}
      style={{ fontFamily: 'DMSans_500Medium', fontSize: Math.round(size * 0.7), lineHeight: size, height: size, textAlign: 'center' }}
    >
      {STOCK_EMOJI[k] ?? '📦'}
    </Text>
  );
}
function Coins({ n, size = 14, color = GOLD }: { n: number | string; size?: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      <Image source={ART.coin.src} style={{ width: size + 2, height: size + 2 }} resizeMode="contain" />
      <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: 'DMSans_700Bold', fontSize: size, color }}>
        {typeof n === 'number' ? n.toLocaleString('tr-TR') : n}
      </Text>
    </View>
  );
}
function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ marginTop: 8, gap: 1 }}>
      <GText size={18}>{title}</GText>
      {!!sub && (
        <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: 'DMSans_500Medium', fontSize: 12.5, color: MUTED }}>
          {sub}
        </Text>
      )}
    </View>
  );
}
// Ahşap kasa ya da hasır sepet: pazardaki ürün bunun içinde durur (ürün görseli üstüne biner).
function Crate({ w, basket }: { w: number; basket?: boolean }) {
  if (basket)
    return (
      <View
        pointerEvents="none"
        style={{
          width: w,
          height: 26,
          borderTopLeftRadius: 6,
          borderTopRightRadius: 6,
          borderBottomLeftRadius: 18,
          borderBottomRightRadius: 18,
          backgroundColor: '#C9A067',
          borderWidth: 1,
          borderColor: '#A67C45',
          overflow: 'hidden',
        }}
      >
        <View style={{ height: 5, backgroundColor: '#B48A52' }} />
        {[0, 1, 2].map((k) => (
          <View key={k} style={{ height: 1, backgroundColor: 'rgba(110,70,25,0.35)', marginTop: 5 }} />
        ))}
      </View>
    );
  return (
    <View
      pointerEvents="none"
      style={{
        width: w,
        height: 28,
        borderRadius: 4,
        backgroundColor: '#D3AC7A',
        borderWidth: 1,
        borderColor: '#A97C52',
        overflow: 'hidden',
      }}
    >
      {[0, 1].map((k) => (
        <View key={k} style={{ height: 1.5, backgroundColor: '#B88A5C', marginTop: 7.5 }} />
      ))}
      <View style={{ position: 'absolute', left: 5, top: 0, bottom: 0, width: 5, backgroundColor: '#C39A69' }} />
      <View style={{ position: 'absolute', right: 5, top: 0, bottom: 0, width: 5, backgroundColor: '#C39A69' }} />
    </View>
  );
}
const Note = ({ children }: { children: ReactNode }) => (
  <Text maxFontSizeMultiplier={1.2} style={{ color: MUTED, fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18 }}>
    {children}
  </Text>
);
// Altın fiyatlı düğme: kum rengi; "ana" olan pembe. Yetmeyen altında soluk durur ama basılabilir (uyarı verir).
function Pill({
  children,
  onPress,
  main,
  busy,
  dim,
  flex,
}: {
  children: ReactNode;
  onPress: () => void;
  main?: boolean;
  busy?: boolean;
  dim?: boolean;
  flex?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => ({
        flex: flex ? 1 : undefined,
        minHeight: 40,
        paddingHorizontal: 14,
        borderRadius: 12,
        backgroundColor: main ? G.olive : G.white,
        borderWidth: 1,
        borderColor: main ? G.oliveDark : G.line,
        ...G_SHADOW,
        shadowOpacity: main ? 0.2 : 0.08,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed || dim ? 0.6 : 1,
      })}
    >
      {busy ? <ActivityIndicator color={main ? '#fff' : INK} /> : children}
    </Pressable>
  );
}
const pillText = (text: string, main?: boolean) => (
  <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: 'DMSans_700Bold', fontSize: 14, color: main ? '#fff' : INK }}>
    {text}
  </Text>
);
function Stepper({ n, onChange, min, max }: { n: number; onChange: (n: number) => void; min: number; max: number }) {
  const btn = (icon: 'remove' | 'add', d: number) => (
    <Pressable
      onPress={() => onChange(Math.min(max, Math.max(min, n + d)))}
      onLongPress={() => onChange(Math.min(max, Math.max(min, n + d * 10)))}
      hitSlop={6}
      style={{
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: G.white,
        borderWidth: 1,
        borderColor: G.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={20} color={INK} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {btn('remove', -1)}
      <Text
        maxFontSizeMultiplier={1.1}
        style={{ minWidth: 30, textAlign: 'center', fontFamily: 'DMSans_700Bold', fontSize: 18, color: INK }}
      >
        {n}
      </Text>
      {btn('add', 1)}
    </View>
  );
}
const row = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 10,
  padding: 10,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: G.line,
  backgroundColor: G.white,
} as const;

// Çiftçi pazarı: başka çiftliklerin ilanları, gezgin tüccar ve kendi tezgâhın. Depodan açılır.
export function FarmMarket({ open, onClose, farm, who }: { open: boolean; onClose: () => void; farm: Farm; who: Who }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'hepsi' | 'tezgah' | 'alet' | 'tuccar' | 'ciftlik'>('hepsi');
  const [tab, setTab] = useState<'al' | 'sat'>('al');
  const [list, setList] = useState<Listing[] | null>(null);
  const [mine, setMine] = useState<Listing[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [sell, setSell] = useState<{ key: string; n: number; unit: number } | null>(null);
  const [buy, setBuy] = useState<{ key: string; n: number } | null>(null);
  const [tool, setTool] = useState<{ key: ToolId; n: number } | null>(null);
  const neighbors = useNeighbors(who.coupleId, open);

  async function refresh() {
    setError('');
    try {
      const s = await settleMine(who);
      setMine(s.open);
      if (s.sold || s.back)
        setMsg(
          [
            s.sold ? `${s.sold} ilanın satıldı: +${s.coins} altın 🧺` : '',
            s.back ? `${s.back} ilanın süresi doldu, ürünler depoya döndü` : '',
          ]
            .filter(Boolean)
            .join(' · '),
        );
      setList(await loadMarket(who.coupleId));
    } catch {
      setList((l) => l ?? []);
      setError('Pazar yüklenemedi; bağlantıyı kontrol edip tekrar dene.');
    }
  }
  useEffect(() => {
    if (!open) return;
    setMsg('');
    setSell(null);
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function run(id: string, fn: () => Promise<string | null>, ok: string) {
    if (busy) return;
    setBusy(id);
    setError('');
    setMsg('');
    try {
      const r = await fn();
      if (r) setError(r);
      else {
        setMsg(ok);
        setSell(null);
      }
    } catch {
      setError('Olmadı; bağlantıyı kontrol edip tekrar dene.');
    }
    await refresh();
    setBusy(null);
  }
  const act = async (a: Parameters<typeof farmAction>[4]) => {
    const r = await farmAction(who.coupleId, who.uid, who.name, who.partnerName, a);
    return typeof r === 'string' ? r : null;
  };

  const level = levelOf(xpOf(farm)).level;
  const goods = STALL_GOODS.filter((g) => g.lvl <= level);
  const nextGood = STALL_GOODS.find((g) => g.lvl > level);
  const today = dayKey();
  const got = farm.trader?.day === today ? farm.trader.got : [];
  const offers = traderOffers(today, level);
  const stock = Object.entries(farm.stock).filter(([k, n]) => n > 0 && PRICE[k]);
  const PAD = 16;
  const GAP = 8;
  const cell4 = Math.floor((Math.min(width, 520) - PAD * 2 - GAP * 3) / 4);
  const cell3 = Math.floor((Math.min(width, 520) - PAD * 2 - GAP * 2) / 3);
  const tabBtn = (id: 'al' | 'sat', text: string) => (
    <Pressable
      onPress={() => setTab(id)}
      accessibilityRole="tab"
      accessibilityState={{ selected: tab === id }}
      style={{
        flex: 1,
        minHeight: 42,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tab === id ? G.olive : G.white,
        borderWidth: 1,
        borderColor: tab === id ? G.oliveDark : G.line,
      }}
    >
      <Text maxFontSizeMultiplier={1.15} style={{ color: tab === id ? '#FCF8EA' : INK, fontFamily: 'DMSans_600SemiBold', fontSize: 15 }}>
        {text}
      </Text>
    </Pressable>
  );
  // Arama: ürün adında geçenler kalır (Türkçe büyük/küçük harf duyarsız).
  const qq = q.trim().toLocaleLowerCase('tr-TR');
  const hit = (name: string) => !qq || name.toLocaleLowerCase('tr-TR').includes(qq);
  const show = (c: typeof cat) => cat === 'hepsi' || cat === c;
  const catBtn = (id: typeof cat, text: string) => (
    <Pressable
      key={id}
      onPress={() => setCat(id)}
      hitSlop={{ top: 6, bottom: 6 }}
      accessibilityRole="button"
      accessibilityState={{ selected: cat === id }}
      style={{
        height: 34,
        paddingHorizontal: 13,
        borderRadius: 17,
        justifyContent: 'center',
        backgroundColor: cat === id ? G.olive : 'transparent',
        borderWidth: 1,
        borderColor: cat === id ? G.oliveDark : G.line,
      }}
    >
      <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: 'DMSans_600SemiBold', fontSize: 13, color: cat === id ? '#FCF8EA' : MUTED }}>
        {text}
      </Text>
    </Pressable>
  );
  // Raftaki ürün: görsel kasanın ya da sepetin içinde durur, altında fiyat/adet hapı ve adı. Seçiliyken ince altın çerçeve ve ışık.
  const tile = (k: string, w: number, on: boolean, below: ReactNode, onPress: () => void, name?: string, idx = 0) => {
    const iw = Math.min(62, w - 10);
    return (
      <Pressable
        key={k}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={name ?? PRODUCT_NAME[k] ?? k}
        accessibilityState={{ selected: on }}
        style={({ pressed }) => ({ width: w, alignItems: 'center', transform: [{ scale: pressed ? 0.96 : on ? 1.04 : 1 }] })}
      >
        <View
          style={{
            alignItems: 'center',
            borderRadius: 14,
            paddingHorizontal: 3,
            paddingTop: 3,
            borderWidth: 1.5,
            borderColor: on ? G.gold : 'transparent',
            backgroundColor: on ? '#FFF7DC' : 'transparent',
            shadowColor: '#C9A24B',
            shadowOpacity: on ? 0.5 : 0,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 0 },
          }}
        >
          <View style={{ zIndex: 1, marginBottom: -17 }}>
            <Icon k={k} size={iw} />
          </View>
          <Crate w={Math.min(70, w - 8)} basket={idx % 3 === 2} />
        </View>
        <View style={{ marginTop: -5, alignItems: 'center', gap: 2 }}>{below}</View>
        <Text
          maxFontSizeMultiplier={1.0}
          numberOfLines={1}
          style={{ fontFamily: on ? 'DMSans_700Bold' : 'DMSans_500Medium', fontSize: 12.5, color: INK, marginTop: 3, maxWidth: w }}
        >
          {name ?? PRODUCT_NAME[k] ?? k}
        </Text>
      </Pressable>
    );
  };
  // Ürünler raflara dörder dörder dizilir; her sıranın altında ahşap raf durur.
  const shelves = (cells: ReactNode[], per: number) => {
    const rows: ReactNode[][] = [];
    for (let k = 0; k < cells.length; k += per) rows.push(cells.slice(k, k + per));
    return rows.map((r, k) => (
      <View key={k}>
        <View style={{ flexDirection: 'row', gap: GAP, alignItems: 'flex-end' }}>{r}</View>
        <Shelf style={{ marginTop: -39, marginBottom: 31, zIndex: -1 }} />
      </View>
    ));
  };

  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: CREAM }} edges={['top']}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: PAD, paddingTop: 12, paddingBottom: 10 }}>
          {ART.pazar && <Image source={ART.pazar.src} style={{ width: 56, height: 52 }} resizeMode="contain" />}
          <View style={{ flex: 1 }}>
            <GText size={22}>Çiftçi Pazarı</GText>
            {!!farm.name && (
              <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ fontFamily: 'DMSans_500Medium', fontSize: 12.5, color: MUTED }}>
                {farm.name}
              </Text>
            )}
          </View>
          <StatPill art="coin" text={farm.coins.toLocaleString('tr-TR')} size={14} />
          <SoftClose onPress={onClose} />
        </View>
        <View style={{ height: 1, backgroundColor: G.linen }} />
        <ScrollView
          style={{ flex: 1, backgroundColor: CREAM }}
          contentContainerStyle={{ padding: PAD, gap: 10, paddingBottom: 28 }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {tabBtn('al', 'Satın al')}
            {tabBtn('sat', `Tezgâhım ${mine.length}/${MARKET_MAX}`)}
          </View>
          {!!msg && (
            <Text maxFontSizeMultiplier={1.2} style={{ color: '#3E7F22', fontFamily: 'DMSans_700Bold', fontSize: 13 }}>
              {msg}
            </Text>
          )}
          {!!error && (
            <Text maxFontSizeMultiplier={1.2} style={{ color: '#B93A55', fontFamily: 'DMSans_700Bold', fontSize: 13 }}>
              {error}
            </Text>
          )}

          {tab === 'al' && (
            <>
              <View
                style={{
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: G.white,
                  borderWidth: 1,
                  borderColor: G.line,
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 14,
                  gap: 8,
                }}
              >
                <Ionicons name="search" size={17} color="#A8926E" />
                <TextInput
                  value={q}
                  onChangeText={setQ}
                  placeholder="Ürün ara…"
                  placeholderTextColor="#A8926E"
                  returnKeyType="search"
                  autoCorrect={false}
                  maxFontSizeMultiplier={1.1}
                  style={{ flex: 1, fontFamily: 'DMSans_500Medium', fontSize: 15, color: INK, paddingVertical: 0 }}
                />
                {!!q && (
                  <Pressable onPress={() => setQ('')} hitSlop={12} accessibilityLabel="Aramayı temizle">
                    <Ionicons name="close-circle" size={18} color="#A8926E" />
                  </Pressable>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {catBtn('hepsi', 'Hepsi')}
                {catBtn('tezgah', 'Tezgâh')}
                {catBtn('alet', 'Aletler')}
                {catBtn('tuccar', 'Tüccar')}
                {catBtn('ciftlik', 'Çiftlikler')}
              </ScrollView>
            </>
          )}

          {tab === 'al' ? (
            <>
              {show('tezgah') && <Heading title="Tezgâh" sub="her zaman açık · 2 kat fiyat" />}
              {show('tezgah') &&
                shelves(
                  goods
                    .filter((g) => hit(PRODUCT_NAME[g.key] ?? g.key))
                    .map((g, k) =>
                      tile(
                        g.key,
                        cell4,
                        buy?.key === g.key,
                        <StatPill art="coin" text={stallPrice(g.key)} size={12.5} />,
                        () => {
                          setTool(null);
                          setBuy(buy?.key === g.key ? null : { key: g.key, n: 1 });
                        },
                        undefined,
                        k,
                      ),
                    ),
                  4,
                )}
              {show('tezgah') && !buy && (
                <Note>
                  Ürüne dokun, adedi seç (artıya basılı tutunca onar onar artar).
                  {nextGood ? ` Sıradaki ürün ${nextGood.lvl}. seviyede açılır.` : ''}
                </Note>
              )}

              {show('alet') && <Heading title="Aletler" sub="yabani araziyi temizlemek için" />}
              {show('alet') &&
                shelves(
                  TOOLS_ON.filter((k) => hit(TOOLS[k].name)).map((k, n) =>
                    tile(
                      k,
                      cell4,
                      tool?.key === k,
                      <StatPill art="coin" text={TOOLS[k].cost} size={12.5} />,
                      () => {
                        setBuy(null);
                        setTool(tool?.key === k ? null : { key: k, n: 1 });
                      },
                      `${TOOLS[k].name} · ${toolsOf(farm)[k]}`,
                      n,
                    ),
                  ),
                  4,
                )}

              {show('tuccar') && <Heading title="Gezgin tüccar" sub="bugünün teklifleri" />}
              <View style={{ flexDirection: 'row', gap: GAP, display: show('tuccar') ? 'flex' : 'none' }}>
                {offers
                  .filter((o) => hit(PRODUCT_NAME[o.key] ?? o.key))
                  .map((o) => {
                    const done = got.includes(o.id);
                    return (
                      <View
                        key={o.id}
                        style={{
                          width: cell3,
                          padding: 8,
                          borderRadius: 16,
                          borderWidth: 1,
                          borderColor: G.line,
                          backgroundColor: done ? '#F1E8D4' : G.white,
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <View style={{ opacity: done ? 0.45 : 1 }}>
                          <Icon k={o.key} size={54} />
                        </View>
                        <Text
                          maxFontSizeMultiplier={1.0}
                          numberOfLines={1}
                          style={{ fontFamily: 'DMSans_700Bold', fontSize: 13, color: INK }}
                        >
                          {label(o.key, o.n)}
                        </Text>
                        {done ? (
                          <Text
                            maxFontSizeMultiplier={1.0}
                            style={{ fontFamily: 'DMSans_500Medium', fontSize: 12, color: MUTED, lineHeight: 40 }}
                          >
                            Bugün alındı
                          </Text>
                        ) : (
                          <Pill
                            busy={busy === o.id}
                            dim={farm.coins < o.cost}
                            onPress={() =>
                              run(
                                o.id,
                                () => act({ a: 'trader', i: 0, key: o.key, n: o.n, cost: o.cost, offer: o.id, day: today }),
                                `${label(o.key, o.n)} depona eklendi.`,
                              )
                            }
                          >
                            <Coins n={o.cost} size={14} />
                          </Pill>
                        )}
                      </View>
                    );
                  })}
              </View>

              {show('ciftlik') && <Heading title="Diğer çiftliklerden" />}
              {!show('ciftlik') ? null : list === null ? (
                <Note>Pazar yükleniyor…</Note>
              ) : list.length ? (
                list
                  .filter((l) => hit(PRODUCT_NAME[l.key] ?? l.key))
                  .map((l) => (
                    <View key={l.id} style={row}>
                      <Icon k={l.key} size={44} />
                      <View style={{ flex: 1 }}>
                        <Text
                          maxFontSizeMultiplier={1.1}
                          numberOfLines={1}
                          style={{ fontFamily: 'DMSans_700Bold', fontSize: 15, color: INK }}
                        >
                          {label(l.key, l.n)}
                        </Text>
                        <Text
                          maxFontSizeMultiplier={1.1}
                          numberOfLines={1}
                          style={{ fontFamily: 'DMSans_500Medium', fontSize: 12, color: MUTED }}
                        >
                          {`${l.farm} · seviye ${l.lvl}`}
                        </Text>
                      </View>
                      <Pill
                        busy={busy === l.id}
                        dim={farm.coins < l.price}
                        onPress={() => run(l.id, () => buyListing(who, l), `${label(l.key, l.n)} depona eklendi.`)}
                      >
                        <Coins n={l.price} size={14} />
                      </Pill>
                    </View>
                  ))
              ) : (
                <Note>Şu an başka çiftlikten ilan yok. İlk ilanı sen koy: “Tezgâhım” sekmesinden.</Note>
              )}

              {show('ciftlik') && <Heading title="Komşu çiftlikler" sub="Bir çiftliğe dokun, gez" />}
              {!show('ciftlik') ? null : neighbors === null ? (
                <Note>Komşular yükleniyor…</Note>
              ) : neighbors.length ? (
                neighbors.map((n) => (
                  <Pressable
                    key={n.id}
                    onPress={() => {
                      onClose();
                      router.push(`/visit/${n.id}`);
                    }}
                    style={row}
                  >
                    <Icon k="barn" size={44} />
                    <View style={{ flex: 1 }}>
                      <Text
                        maxFontSizeMultiplier={1.1}
                        numberOfLines={1}
                        style={{ fontFamily: 'DMSans_700Bold', fontSize: 15, color: INK }}
                      >
                        {n.name}
                      </Text>
                      <Text
                        maxFontSizeMultiplier={1.1}
                        numberOfLines={1}
                        style={{ fontFamily: 'DMSans_500Medium', fontSize: 12, color: MUTED }}
                      >
                        {`seviye ${n.lvl}${n.dog ? ` · köpeği ${n.dog}` : ''}`}
                      </Text>
                    </View>
                    <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: 'DMSans_700Bold', fontSize: 13, color: '#4E8E2A' }}>
                      Ziyaret et
                    </Text>
                  </Pressable>
                ))
              ) : (
                <Note>Henüz ziyarete açık başka çiftlik yok.</Note>
              )}
            </>
          ) : !farm.name ? (
            <>
              <Note>
                Pazarda gerçek adınız görünmez; ilanlarınız çiftlik adıyla çıkar. Önce çiftliğinize bir ad verin (sonra değiştirilebilir).
              </Note>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Papatya Çiftliği"
                placeholderTextColor="#B9A27E"
                maxLength={22}
                style={{
                  minHeight: 48,
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: LINE,
                  backgroundColor: '#fff',
                  paddingHorizontal: 14,
                  fontFamily: 'DMSans_500Medium',
                  fontSize: 16,
                  color: INK,
                }}
              />
              <Pill
                main
                busy={busy === 'name'}
                onPress={() => run('name', () => act({ a: 'rename', i: 0, name }), 'Çiftlik adı kaydedildi.')}
              >
                {pillText('Adı kaydet', true)}
              </Pill>
            </>
          ) : (
            <>
              <Heading title="İlanlarım" sub={`${MARKET_HOURS} saat açık kalır`} />
              {mine.length === 0 && <Note>Henüz ilanın yok. Aşağıdan bir ürün seçip tezgâha koy; satılmazsa depoya döner.</Note>}
              {mine.map((l) => (
                <View key={l.id} style={row}>
                  <Icon k={l.key} size={44} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ fontFamily: 'DMSans_700Bold', fontSize: 15, color: INK }}>
                      {label(l.key, l.n)}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Coins n={l.price} size={12} />
                      <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: 'DMSans_500Medium', fontSize: 12, color: MUTED }}>
                        · {Math.max(1, Math.round((l.expMs - Date.now()) / 3600000))} saat kaldı
                      </Text>
                    </View>
                  </View>
                  <Pill busy={busy === l.id} onPress={() => run(l.id, () => takeBack(who, l.id), 'İlan geri çekildi, ürün depoda.')}>
                    {pillText('Geri çek')}
                  </Pill>
                </View>
              ))}

              {mine.length >= MARKET_MAX ? (
                <Note>Tezgâh dolu. Yeni ilan için birinin satılmasını bekle ya da birini geri çek.</Note>
              ) : stock.length ? (
                <>
                  <Heading title="Depodan ilana koy" />
                  {shelves(
                    stock.map(([k, n], idx) =>
                      tile(
                        k,
                        cell4,
                        sell?.key === k,
                        <StatPill text={`×${n}`} size={12.5} />,
                        () => setSell(sell?.key === k ? null : { key: k, n: Math.min(n, 5), unit: PRICE[k] }),
                        undefined,
                        idx,
                      ),
                    ),
                    4,
                  )}
                </>
              ) : (
                <Note>Depo boş. Hasat edip ya da atölyede bir şeyler yapıp gel.</Note>
              )}
            </>
          )}
        </ScrollView>
        {/* Satın alma ve satış paneli: ekranın altında sabit durur, liste arkasında kayar. */}
        <View
          style={{
            display: (tab === 'al' && (buy || tool)) || (tab === 'sat' && sell) ? 'flex' : 'none',
            borderTopWidth: 1,
            borderTopColor: G.goldLine,
            backgroundColor: G.white,
            paddingHorizontal: 12,
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, 12),
            ...G_SHADOW,
            shadowOffset: { width: 0, height: -3 },
          }}
        >
          {tab === 'al' && buy && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon k={buy.key} size={44} />
              <View style={{ flex: 1 }}>
                <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ fontFamily: 'DMSans_700Bold', fontSize: 15, color: INK }}>
                  {PRODUCT_NAME[buy.key] ?? buy.key}
                </Text>
                <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: 'DMSans_500Medium', fontSize: 12, color: MUTED }}>
                  depoda {farm.stock[buy.key] ?? 0}
                </Text>
              </View>
              <Stepper n={buy.n} min={1} max={STALL_MAX} onChange={(n) => setBuy({ key: buy.key, n })} />
              <Pill
                main
                busy={busy === 'stall'}
                dim={farm.coins < stallPrice(buy.key, buy.n)}
                onPress={() =>
                  run('stall', () => act({ a: 'stall', i: 0, key: buy.key, n: buy.n }), `${label(buy.key, buy.n)} depona eklendi.`)
                }
              >
                <Coins n={`Al · ${stallPrice(buy.key, buy.n)}`} size={14} color="#fff" />
              </Pill>
            </View>
          )}
          {tab === 'al' && tool && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon k={tool.key} size={44} />
              <View style={{ flex: 1 }}>
                <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ fontFamily: 'DMSans_700Bold', fontSize: 15, color: INK }}>
                  {TOOLS[tool.key].name}
                </Text>
                <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: 'DMSans_500Medium', fontSize: 12, color: MUTED }}>
                  {tool.key === 'balta' ? 'yabani ağaç ve çalıları keser' : 'kaya ve taşları kırar'}
                </Text>
              </View>
              <Stepper n={tool.n} min={1} max={TOOL_MAX} onChange={(n) => setTool({ key: tool.key, n })} />
              <Pill
                main
                busy={busy === 'tool'}
                dim={farm.coins < TOOLS[tool.key].cost * tool.n}
                onPress={() =>
                  run(
                    'tool',
                    () => act({ a: 'tool', i: 0, key: tool.key, n: tool.n }),
                    `${tool.n} ${TOOLS[tool.key].name.toLocaleLowerCase('tr-TR')} alındı.`,
                  )
                }
              >
                <Coins n={`Al · ${TOOLS[tool.key].cost * tool.n}`} size={14} color="#fff" />
              </Pill>
            </View>
          )}
          {tab === 'sat' &&
            sell &&
            (() => {
              const [lo, hi] = unitRange(sell.key);
              const have = Math.min(farm.stock[sell.key] ?? 0, MARKET_MAX_QTY);
              const step = Math.max(1, Math.round(PRICE[sell.key] / 10));
              const line = (text: string, ctl: ReactNode) => (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text maxFontSizeMultiplier={1.15} style={{ flex: 1, fontSize: 14, color: INK, fontFamily: 'DMSans_700Bold' }}>
                    {text}
                  </Text>
                  {ctl}
                </View>
              );
              return (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Icon k={sell.key} size={44} />
                    <View style={{ flex: 1 }}>
                      <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: 'DMSans_700Bold', fontSize: 15, color: INK }}>
                        {PRODUCT_NAME[sell.key]}
                      </Text>
                      <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: 'DMSans_500Medium', fontSize: 12, color: MUTED }}>
                        depoda {farm.stock[sell.key] ?? 0} · sistem fiyatı {PRICE[sell.key]}
                      </Text>
                    </View>
                  </View>
                  {line('Adet', <Stepper n={sell.n} min={1} max={have} onChange={(n) => setSell({ ...sell, n })} />)}
                  {line(
                    `Tanesi (${lo}-${hi})`,
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Pressable
                        onPress={() => setSell({ ...sell, unit: Math.max(lo, sell.unit - step) })}
                        hitSlop={6}
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 17,
                          backgroundColor: SAND,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="remove" size={20} color={INK} />
                      </Pressable>
                      <Text
                        maxFontSizeMultiplier={1.1}
                        style={{ minWidth: 30, textAlign: 'center', fontFamily: 'DMSans_700Bold', fontSize: 18, color: INK }}
                      >
                        {sell.unit}
                      </Text>
                      <Pressable
                        onPress={() => setSell({ ...sell, unit: Math.min(hi, sell.unit + step) })}
                        hitSlop={6}
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 17,
                          backgroundColor: SAND,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="add" size={20} color={INK} />
                      </Pressable>
                    </View>,
                  )}
                  <Pill
                    main
                    busy={busy === 'new'}
                    onPress={() => run('new', () => createListing(who, sell.key, sell.n, sell.unit), 'İlan tezgâhta.')}
                  >
                    <Coins n={`İlana koy · ${sell.n * sell.unit}`} size={14} color="#fff" />
                  </Pill>
                </View>
              );
            })()}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
