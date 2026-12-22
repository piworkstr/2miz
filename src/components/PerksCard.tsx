/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useL } from '../lib/i18n';
import { cardOf, usePartners, usePerks } from '../lib/perks';
import { useSession } from '../lib/session';
import { useTheme } from '../lib/useTheme';
import { Tile } from './home/Tile';
import { Card, Muted, T } from './ui';

// Ana ekranda Avantajlar: anlaşmalı mekan varsa görünür. Mekanlar web panelinden yönetilir.
export function PerksCard({ compact }: { compact?: boolean } = {}) {
  const t = useTheme();
  const l = useL();
  const { couple } = useSession();
  const partners = usePartners();
  const perks = usePerks(couple?.id);
  const active = (partners ?? []).filter((p) => p.active);
  if (!couple || !active.length) return null;

  // En yakın ödül: hazır olan ya da en az damgası kalan kart.
  const cards = active
    .filter((p) => p.type === 'stamp')
    .map((p) => ({ p, c: cardOf(p, perks ?? []) }))
    .filter((x) => x.c.used)
    .sort((a, b) => a.c.goal - a.c.filled - (b.c.goal - b.c.filled));
  const top = cards[0];
  const left = top ? top.c.goal - top.c.filled : 0;
  const places = active.length === 1 ? 'place' : 'places';
  const line = top
    ? top.c.reward
      ? l(`${top.p.name}: ödülünüz hazır 🎁`, `${top.p.name}: your reward is ready 🎁`)
      : l(`${top.p.name}: ${left} damga kaldı`, `${top.p.name}: ${left} ${left === 1 ? 'stamp' : 'stamps'} to go`)
    : l(`${active.length} mekanda ikinize özel hediye ve indirim`, `Gifts and discounts just for you two at ${active.length} ${places}`);

  if (compact)
    return (
      <Tile
        icon="pricetags"
        color="#E07A45"
        title={l('Fırsatlar', 'Perks')}
        line={
          top
            ? top.c.reward
              ? l('Ödülünüz hazır 🎁', 'Your reward is ready 🎁')
              : l(`${top.p.name}: ${left} damga kaldı`, `${top.p.name}: ${left} ${left === 1 ? 'stamp' : 'stamps'} to go`)
            : l(`${active.length} mekanda size özel`, `Just for you at ${active.length} ${places}`)
        }
        hot={!!top?.c.reward}
        onPress={() => router.push('/perks')}
      />
    );

  return (
    <Pressable onPress={() => router.push('/perks')} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: t.colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="pricetags" size={22} color={t.colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T style={{ fontSize: 16, fontWeight: '600', fontFamily: t.fonts.button }}>{l('Avantajlar', 'Perks')}</T>
          <Muted>{line}</Muted>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.colors.muted} />
      </Card>
    </Pressable>
  );
}
