/** @jsxImportSource ../../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { PAPER, PAPER_INK, PAPER_MUTED, SceneScreen, WOOD } from '../../components/SceneScreen';
import { Loading, Muted } from '../../components/ui';
import { cardOf, CATS, codeOf, usePartners, usePerks, type Partner, type Perk } from '../../lib/perks';
import { useL } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { useTheme } from '../../lib/useTheme';

// Avantajlar: anlaşmalı mekanların listesi. Damga kartlarında ilerleme, indirimlerde "Kod" etiketi görünür.
export default function Perks() {
  const l = useL();
  const { couple, profile } = useSession();
  const partners = usePartners();
  const perks = usePerks(couple?.id);
  if (!couple || partners === null || perks === null) return <Loading />;
  // Kişiye uygun teklifler üstte; cinsiyet belirtilmemişse sıra değişmez.
  const mine = (p: Partner) => !!profile?.gender && p.audience === profile.gender;
  const active = partners.filter((p) => p.active).sort((a, b) => Number(mine(b)) - Number(mine(a)));
  const cities = [...new Set(active.map((p) => p.city))];

  return (
    <SceneScreen
      scene="avantaj"
      title={l('Avantajlar', 'Perks')}
      onLeft={() => router.back()}
      sub={
        active.length
          ? l(`${cities.join(', ')} · ikinize özel hediye ve indirimler`, `${cities.join(', ')} · gifts and discounts just for you two`)
          : l(
              'İlk mekanlar ekleniyor. Çok yakında burada ikinize özel hediye ve indirimler olacak.',
              'The first places are on their way. Gifts and discounts just for you two will be here very soon.',
            )
      }
    >
      {active.map((p) => (
        <Row key={p.id} p={p} perks={perks} forMe={mine(p)} />
      ))}
      {active.length > 0 && (
        <Muted style={{ textAlign: 'center', fontSize: 13 }}>
          {l(
            'Kart ikinizin; damgayı hanginiz alırsa alsın aynı karta işlenir. Yakında yeni mekânlar eklenecek.',
            'The card belongs to both of you; whoever gets the stamp, it goes on the same card. More places are coming soon.',
          )}
        </Muted>
      )}
    </SceneScreen>
  );
}

function Row({ p, perks, forMe }: { p: Partner; perks: Perk[]; forMe: boolean }) {
  const t = useTheme();
  const l = useL();
  const cat = CATS[p.cat] ?? CATS.diger;
  const card = p.type === 'stamp' ? cardOf(p, perks) : null;
  const code = p.type === 'code' ? codeOf(p, perks) : null;
  return (
    <Pressable onPress={() => router.push(`/perks/${p.id}`)} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
      {/* krem kâğıt kart: gerçek bir sadakat kartı gibi */}
      <View style={{ backgroundColor: PAPER, borderRadius: 22, padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: cat.soft, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name={cat.icon} size={24} color={cat.color} />
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 17, fontWeight: '700', color: PAPER_INK }}>
              {p.name}
            </Text>
            {!!p.area && <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, color: PAPER_MUTED }}>{`${p.area} · ${p.city}`}</Text>}
          </View>
          {forMe && (
            <View style={{ backgroundColor: t.colors.primary, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text maxFontSizeMultiplier={1.1} style={{ fontSize: 11, fontWeight: '700', color: t.colors.onPrimary }}>
                {l('Senin için', 'For you')}
              </Text>
            </View>
          )}
          {code && (
            <View
              style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 10, backgroundColor: code.live ? '#E3F4EC' : cat.soft }}
            >
              <Text maxFontSizeMultiplier={1.1} style={{ fontSize: 12, fontWeight: '700', color: code.live ? '#2E8B6A' : cat.color }}>
                {code.live ? l('Kod açık', 'Code active') : code.canGet ? l('Kod', 'Code') : l('Kullanıldı', 'Used')}
              </Text>
            </View>
          )}
        </View>
        <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: t.fonts.note, fontSize: 24, lineHeight: 28, color: '#784A2C' }}>
          {p.offer}
        </Text>
        {card && (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {Array.from({ length: card.goal }, (_, i) => {
                const full = i < card.filled;
                const last = i === card.goal - 1;
                return (
                  <View
                    key={i}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: full ? WOOD : '#FAF0E2',
                      borderWidth: 1.5,
                      borderColor: full ? WOOD : '#D8C4AE',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name={last ? 'gift' : cat.icon} size={21} color={full ? PAPER : '#D6BEA8'} />
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 13, fontWeight: '700', color: PAPER_INK }}>
                {card.reward
                  ? l('Ödül hazır 🎁', 'Reward ready 🎁')
                  : l(`${card.filled} / ${card.goal} damga`, `${card.filled} / ${card.goal} stamps`)}
              </Text>
              <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: '#EADBC8', overflow: 'hidden' }}>
                <View
                  style={{ width: `${Math.min(100, (card.filled / card.goal) * 100)}%`, height: 6, backgroundColor: t.colors.primary }}
                />
              </View>
            </View>
          </>
        )}
        <View style={{ backgroundColor: PAPER_INK, borderRadius: 16, paddingVertical: 10, alignItems: 'center' }}>
          <Text maxFontSizeMultiplier={1.2} style={{ color: PAPER, fontWeight: '700', fontSize: 14 }}>
            {card ? (card.reward ? l('Ödülü al', 'Claim reward') : l('Damga al', 'Get a stamp')) : l('Ayrıntılar', 'Details')}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
