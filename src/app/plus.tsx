/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, Muted, Screen, T } from '../components/ui';
import { enDate, trDate } from '../lib/date';
import { useL } from '../lib/i18n';
import { FREE, PLUS, PRICES, usePlus, type PlusReason } from '../lib/plus';
import { notifyPartner } from '../lib/push';
import { useSession } from '../lib/session';
import { tx } from '../lib/theme';
import { useTheme } from '../lib/useTheme';

// bir iz Plus ekranı. Biz ekranındaki karttan açılınca tam teklif (karşılaştırma + deneme çizelgesi),
// bir sınıra gelince (`from`) kısa teklif: ne bitti, Plus ne açar, partnerden isteme ve "yarın" çıkışı.
type L = (tr: string, en: string) => string;
const limits = (l: L): Partial<Record<PlusReason, { title: string; sub: string }>> => ({
  wheel: {
    title: l('Bir tur daha?', 'One more spin?'),
    sub: l(
      'Bugünkü ücretsiz çark hakkınız bitti. Yenisi yarın açılır, Plus ile hemen.',
      "You've used today's free spin. A new one opens tomorrow, or right now with Plus.",
    ),
  },
  game: {
    title: l('Bir oyun daha?', 'One more game?'),
    sub: l(
      'Bugünkü ücretsiz oyununuzu oynadınız. Yenisi yarın açılır, Plus ile hemen.',
      "You've played today's free game. A new one opens tomorrow, or right now with Plus.",
    ),
  },
  date: {
    title: l('Başka bir plan?', 'Another plan?'),
    sub: l(
      'Bugünkü ücretsiz date planınızı aldınız. Yenisi yarın açılır, Plus ile hemen.',
      "You've had today's free date plan. A new one opens tomorrow, or right now with Plus.",
    ),
  },
  chest: {
    title: l('Plus sandığı', 'Plus chest'),
    sub: l(
      'Çiftlikte her gün altın, tecrübe ve ürün dolu bir sandık. Plus ile açılır.',
      'A chest full of gold, XP and goods on the farm every day. Opens with Plus.',
    ),
  },
  trip: {
    title: l('Yeni bir tatil mi?', 'A new trip?'),
    sub: l(
      `Ücretsizde ${FREE.trips} seyahat albümü açılır. Plus ile her tatilin kendi albümü olur.`,
      `The free plan includes ${FREE.trips} travel album. With Plus, every trip gets its own album.`,
    ),
  },
  tripPhotos: {
    title: l('Bu albüm doldu', 'This album is full'),
    sub: l(
      `Ücretsizde her seyahate ${FREE.tripPhotos} fotoğraf sığar. Plus ile ${PLUS.tripPhotos} fotoğraf.`,
      `The free plan fits ${FREE.tripPhotos} photos per trip. With Plus, ${PLUS.tripPhotos} photos.`,
    ),
  },
});

// Karşılaştırma tablosu: [kimlik, satır, ücretsiz, Plus]. '✓' işaret olarak çizilir.
const rows = (l: L): [string, string, string, string][] => [
  ['daily', l('Günlük görev, albüm, sohbet', 'Daily task, album, chat'), '✓', '✓'],
  ['games', l('Canlı oyunlar', 'Live games'), l(`Günde ${FREE.gamesPerDay}`, `${FREE.gamesPerDay} a day`), l('Sınırsız', 'Unlimited')],
  [
    'wheel',
    l('Bonus görev çarkı', 'Bonus task wheel'),
    l(`Günde ${FREE.spinsPerDay}`, `${FREE.spinsPerDay} a day`),
    l('Sınırsız', 'Unlimited'),
  ],
  ['date', l('Date planı', 'Date plans'), l(`Günde ${FREE.datePlansPerDay}`, `${FREE.datePlansPerDay} a day`), l('Sınırsız', 'Unlimited')],
  ['trips', l('Seyahat albümü', 'Travel albums'), l(`${FREE.trips} albüm`, `${FREE.trips} album`), l('Sınırsız', 'Unlimited')],
  ['chest', l('Çiftlik Plus sandığı', 'Farm Plus chest'), '—', l('Her gün', 'Every day')],
  ['print', l('Baskı albüm', 'Printed album'), '—', l('%15 indirim', '15% off')],
];

const short = (l: L) => [
  l('Oyun, çark ve date planı sınırsız', 'Unlimited games, spins and date plans'),
  l('Çiftlikte her gün Plus sandığı', 'A Plus chest on the farm every day'),
  l('Biriniz öder, ikinizde de açılır', 'One of you pays, it opens for both'),
];

export default function PlusScreen() {
  const t = useTheme();
  const l = useL();
  const { from } = useLocalSearchParams<{ from?: PlusReason }>();
  const { user, couple, partnerName, partnerId, profile } = useSession();
  const plus = usePlus();
  const [plan, setPlan] = useState<'yearly' | 'monthly'>('yearly');
  const [asked, setAsked] = useState(false);
  const limit = from ? limits(l)[from] : undefined;
  const c = t.colors;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // by 'hediye': bir iz'in yönetim panelinden verdiği ücretsiz Plus
  const payer =
    plus.by === 'hediye'
      ? l('bir iz’in hediyesi', 'Gifted by bir iz,')
      : plus.by === user?.uid
        ? l('Senin', 'Your')
        : l(`${partnerName}’in`, `${partnerName}’s`);
  const until = plus.until ? (t.lang === 'en' ? enDate : trDate)(new Date(plus.until), { year: true }) : '';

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
            {l(
              `${payer} Plus’ı ikinizde de açık${until ? ` · ${until} tarihine kadar` : ''}.`,
              `${payer} Plus is on for both of you${until ? ` · until ${until}` : ''}.`,
            )}
          </T>
        </Card>
      )}
      {plus.beta && (
        <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: c.successSoft, borderColor: c.successSoft }}>
          <Ionicons name="sparkles-outline" size={22} color={c.success} />
          <T style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
            {l(
              'Şu an Plus’ın her şeyi ikinize de açık ve ücretsiz. İleride bir değişiklik olursa önceden haber veririz.',
              'Right now everything in Plus is open to both of you, free. If that ever changes, we’ll let you know in advance.',
            )}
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
          {tx(t, plan === 'yearly' ? l('7 gün ücretsiz dene', 'Try 7 days free') : l('Abone ol', 'Subscribe'))} ·{' '}
          {l('yakında', 'coming soon')}
        </Text>
      </Pressable>
      <Muted style={{ fontSize: 12, textAlign: 'center' }}>
        {plan === 'yearly'
          ? l(
              `Deneme bitince ${yearly.price}${yearly.per}. İstediğiniz an iptal edin.`,
              `${yearly.price}/year after the trial. Cancel anytime.`,
            )
          : l(
              `${monthly.price}${monthly.per}, her ay yenilenir. İstediğiniz an iptal edin.`,
              `${monthly.price}/month, renews monthly. Cancel anytime.`,
            )}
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
    <Pressable onPress={close} hitSlop={12} accessibilityLabel={l('Kapat', 'Close')} style={{ alignSelf: 'flex-end' }}>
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
          {short(l).map((s) => (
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
            <T style={{ fontWeight: '600' }}>
              {asked ? l(`${partnerName}’e haber verildi`, `${partnerName} has been told`) : l('Partnerimden iste', 'Ask my partner')}
            </T>
          </Pressable>
        )}
        <Pressable
          onPress={() => router.replace({ pathname: '/plus', params: { from: 'card' } })}
          hitSlop={8}
          style={{ alignSelf: 'center' }}
        >
          <T style={{ color: c.primary, fontWeight: '600', fontSize: 14 }}>{l('Plus’ta başka neler var?', 'What else is in Plus?')}</T>
        </Pressable>
        <Pressable onPress={close} hitSlop={10} accessibilityRole="button" style={{ alignSelf: 'center', paddingVertical: 6 }}>
          <Muted style={{ fontWeight: '600' }}>
            {from === 'trip' || from === 'tripPhotos' || from === 'chest'
              ? l('Şimdi değil', 'Not now')
              : l('Yarın devam ederim', 'I’ll continue tomorrow')}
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
        ? head('bir iz Plus', l('Şu an hepsi ikinize de açık.', 'Right now it’s all open to both of you.'))
        : head(
            l('İkiniz için tek abonelik', 'One subscription for both of you'),
            l('Biriniz öder, ikinizde de açılır.', 'One of you pays, it opens for both.'),
          )}
      {status}

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14, minHeight: 40 }}>
          <View style={{ flex: 1 }} />
          <Muted style={{ width: 70, textAlign: 'center', fontSize: 12, fontWeight: '600' }}>{l('Ücretsiz', 'Free')}</Muted>
          <View style={{ width: 92, alignSelf: 'stretch', justifyContent: 'center', backgroundColor: c.primarySoft }}>
            <Text maxFontSizeMultiplier={1.2} style={{ color: c.onPrimarySoft, fontWeight: '800', fontSize: 14, textAlign: 'center' }}>
              Plus
            </Text>
          </View>
        </View>
        {rows(l)
          .filter(([id]) => !plus.beta || id !== 'print')
          .map(([id, name, free, paid]) => (
            <View key={id} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14, minHeight: 44 }}>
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
            <T style={{ fontWeight: '700' }}>{l('7 günlük deneme nasıl işler?', 'How does the 7-day trial work?')}</T>
            {(
              [
                [
                  l('Bugün', 'Today'),
                  l('Her şey ikinizde de açılır. Ücret alınmaz.', 'Everything opens for both of you. No charge.'),
                  c.primary,
                ],
                [l('5. gün', 'Day 5'), l('Deneme bitmeden hatırlatma göndeririz.', 'We send a reminder before the trial ends.'), '#D69E2E'],
                [
                  l('7. gün', 'Day 7'),
                  l(
                    'Yıllık plan başlar. Önce iptal ederseniz ücret yok.',
                    'The yearly plan starts. Cancel before then and you pay nothing.',
                  ),
                  c.success,
                ],
              ] as [string, string, string][]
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
                    <T style={{ fontWeight: '700' }}>{k === 'yearly' ? l(p.label, 'Yearly') : l(p.label, 'Monthly')}</T>
                    <Muted style={{ fontSize: 12 }}>
                      {'note' in p ? l(p.note, 'About 42 TL a month · 7 days free') : l('Her ay yenilenir', 'Renews monthly')}
                    </Muted>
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
                        {l('%48 daha uygun', '48% cheaper')}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          {buy}
          <Muted style={{ fontSize: 11, textAlign: 'center', lineHeight: 16 }}>
            {l(
              'Abonelik çiftinize açılır; partnerin ayrıca ödemez. İptal etmezsen dönem sonunda yenilenir. İptal ve yönetim App Store hesap ayarlarından yapılır.',
              'The subscription opens for your couple; your partner doesn’t pay separately. It renews at the end of each period unless you cancel. Cancel and manage it in your App Store account settings.',
            )}
          </Muted>
        </>
      )}
      {!couple && <Muted>{l('Plus, eşleştikten sonra ikinize birden açılır.', 'Plus opens for both of you once you’re paired.')}</Muted>}
    </Screen>
  );
}
