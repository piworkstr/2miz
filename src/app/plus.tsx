/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, Muted, Screen, T } from '../components/ui';
import { trDate } from '../lib/date';
import { FREE, PLUS, PRICES, usePlus, type PlusReason } from '../lib/plus';
import { notifyPartner } from '../lib/push';
import { useSession } from '../lib/session';
import { tx } from '../lib/theme';
import { useTheme } from '../lib/useTheme';

// bir iz Plus ekranı. Biz ekranındaki karttan açılınca tam teklif (karşılaştırma + deneme çizelgesi),
// bir sınıra gelince (`from`) kısa teklif: ne bitti, Plus ne açar, partnerden isteme ve "yarın" çıkışı.
const LIMITS: Partial<Record<PlusReason, { title: string; sub: string }>> = {
  wheel: { title: 'Bir tur daha?', sub: 'Bugünkü ücretsiz çark hakkınız bitti. Yenisi yarın açılır, Plus ile hemen.' },
  game: { title: 'Bir oyun daha?', sub: 'Bugünkü ücretsiz oyununuzu oynadınız. Yenisi yarın açılır, Plus ile hemen.' },
  date: { title: 'Başka bir plan?', sub: 'Bugünkü ücretsiz date planınızı aldınız. Yenisi yarın açılır, Plus ile hemen.' },
  chest: { title: 'Plus sandığı', sub: 'Çiftlikte her gün altın, tecrübe ve ürün dolu bir sandık. Plus ile açılır.' },
  trip: { title: 'Yeni bir tatil mi?', sub: `Ücretsizde ${FREE.trips} seyahat albümü açılır. Plus ile her tatilin kendi albümü olur.` },
  tripPhotos: {
    title: 'Bu albüm doldu',
    sub: `Ücretsizde her seyahate ${FREE.tripPhotos} fotoğraf sığar. Plus ile ${PLUS.tripPhotos} fotoğraf.`,
  },
};

// Karşılaştırma tablosu: [satır, ücretsiz, Plus]. '✓' işaret olarak çizilir.
const ROWS: [string, string, string][] = [
  ['Günlük görev, albüm, sohbet', '✓', '✓'],
  ['Canlı oyunlar', `Günde ${FREE.gamesPerDay}`, 'Sınırsız'],
  ['Bonus görev çarkı', `Günde ${FREE.spinsPerDay}`, 'Sınırsız'],
  ['Date planı', `Günde ${FREE.datePlansPerDay}`, 'Sınırsız'],
  ['Seyahat albümü', `${FREE.trips} albüm`, 'Sınırsız'],
  ['Çiftlik Plus sandığı', '—', 'Her gün'],
  ['Baskı albüm', '—', '%15 indirim'],
];

const SHORT = ['Oyun, çark ve date planı sınırsız', 'Çiftlikte her gün Plus sandığı', 'Biriniz öder, ikinizde de açılır'];

export default function PlusScreen() {
  const t = useTheme();
  const { from } = useLocalSearchParams<{ from?: PlusReason }>();
  const { user, couple, partnerName, partnerId, profile } = useSession();
  const plus = usePlus();
  const [plan, setPlan] = useState<'yearly' | 'monthly'>('yearly');
  const [asked, setAsked] = useState(false);
  const limit = from ? LIMITS[from] : undefined;
  const c = t.colors;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // by 'hediye': bir iz'in yönetim panelinden verdiği ücretsiz Plus
  const payer = plus.by === 'hediye' ? 'bir iz’in hediyesi' : plus.by === user?.uid ? 'Senin' : `${partnerName}’in`;
  const until = plus.until ? trDate(new Date(plus.until), { year: true }) : '';

  const ask = () => {
    if (!partnerId || asked) return;
    setAsked(true);
    const me = profile?.name?.trim() || 'Partnerin';
    notifyPartner(partnerId, 'bir iz Plus', `${me} Plus’ı birlikte denemek istiyor. Biriniz açınca ikinizde de açılır.`, {
      url: '/plus',
      type: 'game',
    }).catch(() => {});
  };

  const mark = (color: string) => (
    <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name="checkmark" size={14} color="#fff" />
    </View>
  );
  const cell = (v: string, on: boolean) =>
    v === '✓' ? (
      mark(on ? c.primary : c.muted)
    ) : (
      <Text
        maxFontSizeMultiplier={1.2}
        style={{ color: on ? c.primary : c.muted, fontSize: 12.5, fontWeight: on ? '700' : '400', textAlign: 'center' }}
      >
        {v}
      </Text>
    );

  const yearly = PRICES.yearly;
  const monthly = PRICES.monthly;

  const status = (
    <>
      {plus.paid && (
        <Card accent style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Ionicons name="gift-outline" size={22} color={c.primary} />
          <T style={{ flex: 1 }}>
            {payer} Plus’ı ikinizde de açık{until ? ` · ${until} tarihine kadar` : ''}.
          </T>
        </Card>
      )}
      {plus.beta && (
        <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: c.successSoft, borderColor: c.successSoft }}>
          <Ionicons name="sparkles-outline" size={22} color={c.success} />
          <T style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
            Şu an Plus’ın her şeyi ikinize de açık ve ücretsiz. İleride bir değişiklik olursa önceden haber veririz.
          </T>
        </Card>
      )}
    </>
  );

  // Ücretsiz dönemde (satış yokken) fiyat, deneme ve satın alma düğmesi hiç gösterilmez: mağazada satılmayan şey vitrine konmaz.
  const buy = !plus.paid && !plus.beta && (
    <>
      <Pressable
        disabled
        accessibilityRole="button"
        style={{
          minHeight: 54,
          borderRadius: t.radius.button,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: c.primary,
          opacity: 0.45,
        }}
      >
        <Text maxFontSizeMultiplier={1.25} style={{ color: c.onPrimary, fontSize: 16, fontWeight: '700', fontFamily: t.fonts.button }}>
          {tx(t, plan === 'yearly' ? '7 gün ücretsiz dene' : 'Abone ol')} · yakında
        </Text>
      </Pressable>
      <Muted style={{ fontSize: 12, textAlign: 'center' }}>
        {plan === 'yearly'
          ? `Deneme bitince ${yearly.price}${yearly.per}. İstediğiniz an iptal edin.`
          : `${monthly.price}${monthly.per}, her ay yenilenir. İstediğiniz an iptal edin.`}
      </Muted>
    </>
  );

  const head = (title: string, sub: string) => (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Text
        maxFontSizeMultiplier={1.25}
        style={{ color: c.text, fontSize: 30, lineHeight: 36, textAlign: 'center', fontFamily: t.fonts.display, fontWeight: '700' }}
      >
        {tx(t, title)}
      </Text>
      <Muted style={{ textAlign: 'center' }}>{sub}</Muted>
    </View>
  );

  const x = (
    <Pressable onPress={close} hitSlop={12} accessibilityLabel="Kapat" style={{ alignSelf: 'flex-end' }}>
      <Ionicons name="close" size={28} color={c.text} />
    </Pressable>
  );

  // ---- Sınır anı: kısa teklif ----
  if (limit && !plus.paid && !plus.beta) {
    return (
      <Screen>
        {x}
        {head(limit.title, limit.sub)}
        {status}
        <Card style={{ gap: 14 }}>
          {SHORT.map((s) => (
            <View key={s} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              {mark(c.success)}
              <T style={{ flex: 1, fontSize: 15, fontWeight: '600' }}>{s}</T>
            </View>
          ))}
        </Card>
        {buy}
        {!!partnerId && (
          <Pressable
            onPress={ask}
            disabled={asked}
            accessibilityRole="button"
            style={{
              minHeight: 48,
              borderRadius: t.radius.button,
              borderWidth: 1,
              borderColor: c.border,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: asked ? 0.6 : 1,
            }}
          >
            <T style={{ fontWeight: '600' }}>{asked ? `${partnerName}’e haber verildi` : 'Partnerimden iste'}</T>
          </Pressable>
        )}
        <Pressable
          onPress={() => router.replace({ pathname: '/plus', params: { from: 'card' } })}
          hitSlop={8}
          style={{ alignSelf: 'center' }}
        >
          <T style={{ color: c.primary, fontWeight: '600', fontSize: 14 }}>Plus’ta başka neler var?</T>
        </Pressable>
        <Pressable onPress={close} hitSlop={10} accessibilityRole="button" style={{ alignSelf: 'center', paddingVertical: 6 }}>
          <Muted style={{ fontWeight: '600' }}>
            {from === 'trip' || from === 'tripPhotos' || from === 'chest' ? 'Şimdi değil' : 'Yarın devam ederim'}
          </Muted>
        </Pressable>
      </Screen>
    );
  }

  // ---- Tam teklif ----
  return (
    <Screen>
      {x}
      {plus.beta
        ? head('bir iz Plus', 'Şu an hepsi ikinize de açık.')
        : head('İkiniz için tek abonelik', 'Biriniz öder, ikinizde de açılır.')}
      {status}

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14, minHeight: 40 }}>
          <View style={{ flex: 1 }} />
          <Muted style={{ width: 70, textAlign: 'center', fontSize: 12, fontWeight: '600' }}>Ücretsiz</Muted>
          <View style={{ width: 92, alignSelf: 'stretch', justifyContent: 'center', backgroundColor: c.primarySoft }}>
            <Text maxFontSizeMultiplier={1.2} style={{ color: c.onPrimarySoft, fontWeight: '800', fontSize: 14, textAlign: 'center' }}>
              Plus
            </Text>
          </View>
        </View>
        {ROWS.filter(([name]) => !plus.beta || name !== 'Baskı albüm').map(([name, free, paid]) => (
          <View key={name} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14, minHeight: 44 }}>
            <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center', borderTopWidth: 1, borderTopColor: c.border }}>
              <T style={{ fontSize: 13.5, fontWeight: '600' }}>{name}</T>
            </View>
            <View
              style={{
                width: 70,
                alignSelf: 'stretch',
                alignItems: 'center',
                justifyContent: 'center',
                borderTopWidth: 1,
                borderTopColor: c.border,
              }}
            >
              {cell(free, false)}
            </View>
            <View
              style={{ width: 92, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft }}
            >
              {cell(paid, true)}
            </View>
          </View>
        ))}
      </Card>

      {!plus.paid && !plus.beta && (
        <>
          <View style={{ gap: 10 }}>
            <T style={{ fontWeight: '700' }}>7 günlük deneme nasıl işler?</T>
            {(
              [
                ['Bugün', 'Her şey ikinizde de açılır. Ücret alınmaz.', c.primary],
                ['5. gün', 'Deneme bitmeden hatırlatma göndeririz.', '#D69E2E'],
                ['7. gün', 'Yıllık plan başlar. Önce iptal ederseniz ücret yok.', c.success],
              ] as const
            ).map(([day, text, color], i) => (
              <View key={day} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ alignItems: 'center', width: 16 }}>
                  <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color, marginTop: 3 }} />
                  {i < 2 && <View style={{ flex: 1, width: 2, backgroundColor: c.border, marginTop: 3 }} />}
                </View>
                <View style={{ flex: 1, paddingBottom: i < 2 ? 6 : 0 }}>
                  <T style={{ fontWeight: '700', fontSize: 14 }}>{day}</T>
                  <Muted style={{ fontSize: 13 }}>{text}</Muted>
                </View>
              </View>
            ))}
          </View>

          <View style={{ gap: 10, marginTop: 6 }}>
            {(['yearly', 'monthly'] as const).map((k) => {
              const p = PRICES[k];
              const on = plan === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setPlan(k)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    padding: 14,
                    borderRadius: t.radius.card,
                    borderWidth: on ? 2 : 1,
                    borderColor: on ? c.primary : c.border,
                    backgroundColor: c.card,
                  }}
                >
                  <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? c.primary : c.muted} />
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '700' }}>{p.label}</T>
                    <Muted style={{ fontSize: 12 }}>{'note' in p ? p.note : 'Her ay yenilenir'}</Muted>
                  </View>
                  <T style={{ fontWeight: '700' }}>{p.price}</T>
                  {k === 'yearly' && (
                    <View
                      style={{
                        position: 'absolute',
                        right: 14,
                        top: -10,
                        backgroundColor: c.primary,
                        borderRadius: 10,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                      }}
                    >
                      <Text maxFontSizeMultiplier={1.2} style={{ color: c.onPrimary, fontSize: 11, fontWeight: '700' }}>
                        %48 daha uygun
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          {buy}
          <Muted style={{ fontSize: 11, textAlign: 'center', lineHeight: 16 }}>
            Abonelik çiftinize açılır; partnerin ayrıca ödemez. İptal etmezsen dönem sonunda yenilenir. İptal ve yönetim App Store hesap
            ayarlarından yapılır.
          </Muted>
        </>
      )}
      {!couple && <Muted>Plus, eşleştikten sonra ikinize birden açılır.</Muted>}
    </Screen>
  );
}
