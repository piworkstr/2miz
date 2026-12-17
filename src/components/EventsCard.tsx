/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { doc, updateDoc } from 'firebase/firestore';
import { useUpcomingDates } from '../lib/dates';
import { citySlug, loadCityEvents, loadIndex, type EventIndex } from '../lib/events';
import { db } from '../lib/firebase';
import { useL } from '../lib/i18n';
import { useSession } from '../lib/session';
import { useTheme } from '../lib/useTheme';
import { Tile } from './home/Tile';
import { Card, Muted, T } from './ui';

// Ana ekranda "Şehrinizde bu ay": herhangi bir ilde etkinlik varsa görünür. Tek okuma (dizin), canlı dinleme yok.
export function EventsCard({ compact }: { compact?: boolean } = {}) {
  const t = useTheme();
  const l = useL();
  const { couple } = useSession();
  const [index, setIndex] = useState<EventIndex | null>(null);
  useEffect(() => {
    if (!couple?.id) return;
    loadIndex()
      .then(setIndex)
      .catch(() => setIndex({}));
  }, [couple?.id]);
  // Tür bilgisi eklenmeden önce etkinlikten planlanmış date'lere türü bir kez sonradan yazar (takvimde doğru simge çıksın).
  const dates = useUpcomingDates(couple?.id);
  const missing = dates
    .filter((d) => d.what && !d.cat)
    .map((d) => d.id)
    .join(',');
  useEffect(() => {
    if (!couple?.id || !couple.city || !missing) return;
    loadCityEvents(couple.city)
      .then((items) => {
        for (const d of dates) {
          if (d.cat || !d.what) continue;
          const e = items.find((x) => x.day === d.id && d.what!.startsWith(x.title));
          if (e) updateDoc(doc(db, 'couples', couple.id, 'dates', d.id), { cat: e.cat }).catch(() => {});
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [couple?.id, couple?.city, missing]);
  const cities = index?.cities ?? {};
  const total = (c?: { n?: number; auto?: number }) => (c?.n ?? 0) + (c?.auto ?? 0);
  const films = index?.films ?? 0;
  const any = films > 0 || Object.values(cities).some((c) => total(c) > 0);
  if (!couple || !any) return null;

  const mine = couple.city ? total(cities[citySlug(couple.city)]) : 0;
  const line = !couple.city
    ? l(
        'Şehrinizi seçin; konser, tiyatro ve gösterileri birlikte date planlayın',
        'Choose your city and plan dates around concerts, plays and shows',
      )
    : mine
      ? l(`${couple.city}: ${mine} etkinlik · birini seçip date planlayın`, `${couple.city}: ${mine} events · pick one and plan a date`)
      : films
        ? l(`Vizyonda ${films} film · birini seçip sinema date'i planlayın`, `${films} films in theaters · pick one for a movie date`)
        : l(
            `${couple.city} için liste hazırlanıyor · başka bir ile de bakabilirsiniz`,
            `The ${couple.city} list is on its way · try another city meanwhile`,
          );

  if (compact)
    return (
      <Tile
        icon="ticket"
        color={t.colors.primary}
        title={l('Etkinlikler', 'Events')}
        line={
          !couple.city
            ? l('Şehrinizi seçin', 'Choose your city')
            : mine
              ? l(`${couple.city}: ${mine} etkinlik`, `${couple.city}: ${mine} events`)
              : films
                ? l(`Vizyonda ${films} film`, `${films} films in theaters`)
                : l('Liste hazırlanıyor', 'List coming soon')
        }
        onPress={() => router.push('/events')}
      />
    );

  return (
    <Pressable onPress={() => router.push('/events')} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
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
          <Ionicons name="ticket" size={22} color={t.colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T style={{ fontSize: 16, fontWeight: '600', fontFamily: t.fonts.button }}>{l('Şehrinizde bu ay', 'This month in your city')}</T>
          <Muted>{line}</Muted>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.colors.muted} />
      </Card>
    </Pressable>
  );
}
