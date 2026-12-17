/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { doc, updateDoc } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, Card, Loading, Muted, Screen, T, Title } from '../components/ui';
import { addEvent } from '../lib/calendar';
import { planDateFor, unplanDateFor, useUpcomingDates } from '../lib/dates';
import { CITIES, EVENT_CATS, filmWhat, loadCityEvents, loadFilms, safeUrl, type CityEvent, type EventCat, type Film } from '../lib/events';
import { dayKey, enDate, trMonth } from '../lib/date';
import { db } from '../lib/firebase';
import { useL, useLang, type Lang } from '../lib/i18n';
import { useSession } from '../lib/session';
import { tx } from '../lib/theme';
import { usageFields } from '../lib/usage';
import { useTheme } from '../lib/useTheme';

const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const dayLabel = (key: string, lang: Lang = 'tr') => {
  const [y, m, d] = key.split('-').map(Number);
  if (lang === 'en') return enDate(new Date(y, m - 1, d), { weekday: 'long' });
  return `${d} ${trMonth(m - 1)} ${DAYS[new Date(y, m - 1, d).getDay()]}`;
};
// Film gün seçimindeki kısa etiket: "12 Aralık Cum" / "Fri, Dec 12"
const dayChip = (key: string, lang: Lang) => {
  const [y, m, d] = key.split('-').map(Number);
  if (lang === 'en') return enDate(new Date(y, m - 1, d), { month: 'short', weekday: 'short' });
  const full = dayLabel(key);
  return full.split(' ').slice(0, 2).join(' ') + ' ' + full.split(' ')[2].slice(0, 3);
};

// Şehrinizde bu ay: seçilen ildeki etkinlikler. Biri seçilip tek dokunuşla date olarak planlanır ya da ortak takvime eklenir;
// bilet sayfası dışarıda açılır.
export default function Events() {
  const t = useTheme();
  const l = useL();
  const { lang } = useLang();
  const catLabel = (c: { label: string; en: string }) => (lang === 'en' ? c.en : c.label);
  const { user, couple, profile, partnerId } = useSession();
  const [items, setItems] = useState<CityEvent[] | null>(null);
  const [cat, setCat] = useState<EventCat | 'hepsi'>('hepsi');
  const [pick, setPick] = useState(false);
  const [films, setFilms] = useState<Film[]>([]);
  const [filmPick, setFilmPick] = useState<string | null>(null); // gün seçimi açık olan film
  useEffect(() => {
    loadFilms()
      .then(setFilms)
      .catch(() => {});
  }, []);
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [dated, setDated] = useState<Record<string, boolean>>({});
  // Daha önce date olarak planlananlar ekrana yeniden girince de işaretli gelsin (ana ekranla aynı dinleme).
  const dates = useUpcomingDates(couple?.id);
  const isDated = (e: CityEvent) => !!dated[e.id] || dates.some((d) => d.id === e.day && !!d.what?.startsWith(e.title));
  const city = couple?.city;

  useEffect(() => {
    if (!city) return;
    setItems(null);
    loadCityEvents(city)
      .then(setItems)
      .catch(() => setItems([]));
  }, [city]);

  // Tür bilgisi eklenmeden önce planlanmış date'lere türü sonradan yaz (takvimde simge çıksın).
  useEffect(() => {
    if (!couple?.id || !items) return;
    for (const d of dates) {
      if (d.cat || !d.what) continue;
      const e = items.find((x) => x.day === d.id && d.what!.startsWith(x.title));
      if (e) updateDoc(doc(db, 'couples', couple.id, 'dates', d.id), { cat: e.cat }).catch(() => {});
    }
  }, [dates, items, couple?.id]);

  // Yanlışlıkla basıldıysa geri al.
  const undate = (e: CityEvent) => {
    const d = dates.find((x) => x.id === e.day && !!x.what?.startsWith(e.title));
    setDated((m) => ({ ...m, [e.id]: false }));
    if (d) unplanDateFor(couple!.id, d).catch(() => {});
  };

  const cats = useMemo(
    () => [...new Set([...(items ?? []).map((e) => e.cat), ...(films.length ? (['sinema'] as EventCat[]) : [])])],
    [items, films.length],
  );
  const shown = (items ?? []).filter((e) => cat === 'hepsi' || e.cat === cat);
  const days = [...new Set(shown.map((e) => e.day))];

  if (!user || !couple) return <Loading />;

  const choose = (name: string) => {
    setPick(false);
    setCat('hepsi');
    updateDoc(doc(db, 'couples', couple.id), { city: name, ...usageFields(['etkinlik']) }).catch(() => {});
  };
  const plan = async (e: CityEvent) => {
    if (added[e.id]) return;
    setAdded((m) => ({ ...m, [e.id]: true }));
    try {
      await addEvent(
        couple.id,
        { day: e.day, ...(e.time ? { time: e.time } : {}), title: e.title, owner: 'both', by: user.uid },
        { to: partnerId, fromName: profile?.name ?? '' },
      );
    } catch {
      setAdded((m) => ({ ...m, [e.id]: false }));
    }
  };

  // Date olarak planla: o güne date önerisi açılır (partner onaylar), etkinliğin adı date'in üstünde görünür.
  const date = async (e: CityEvent) => {
    if (isDated(e)) return;
    setDated((m) => ({ ...m, [e.id]: true }));
    try {
      await planDateFor(couple.id, e.day, user.uid, [e.title, e.time, e.venue].filter(Boolean).join(' · '), e.cat);
    } catch {
      setDated((m) => ({ ...m, [e.id]: false }));
    }
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Ionicons name="chevron-back" size={22} color={t.colors.text} />
        <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.text, fontSize: 15, fontFamily: t.fonts.body }}>
          {tx(t, l('Bugün', 'Today'))}
        </Text>
      </Pressable>
      <Title>{l('Şehrinizde bu ay', 'This month in your city')}</Title>

      <Pressable onPress={() => setPick(true)} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="location" size={20} color={t.colors.primary} />
          <T style={{ flex: 1, fontSize: 16, fontWeight: '600', fontFamily: t.fonts.button }}>
            {city ?? l('Şehrinizi seçin', 'Choose your city')}
          </T>
          <Muted>{city ? l('Değiştir', 'Change') : l('Seç', 'Choose')}</Muted>
        </Card>
      </Pressable>

      {!city ? (
        <Muted>
          {l(
            'İkiniz için tek bir il seçilir. Konser, tiyatro ve gösterileri görür, beğendiğinizi ortak takvime eklersiniz.',
            'You pick one city for the two of you. See concerts, plays and shows, and add the ones you like to your shared calendar.',
          )}
        </Muted>
      ) : items === null ? (
        <Muted>{l('Etkinlikler yükleniyor…', 'Loading events…')}</Muted>
      ) : !items.length ? (
        <Muted>
          {l(
            `${city} için liste henüz hazır değil. Yakında eklenecek; bu arada başka bir ile bakabilirsiniz.`,
            `The list for ${city} isn't ready yet. It's coming soon; meanwhile you can look at another city.`,
          )}
        </Muted>
      ) : (
        <>
          {cats.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0, flexShrink: 0 }}
              contentContainerStyle={{ gap: 8, alignItems: 'center' }}
            >
              {(['hepsi', ...cats] as const).map((c) => {
                const on = cat === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setCat(c)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      alignSelf: 'flex-start',
                      borderRadius: t.radius.pill,
                      backgroundColor: on ? t.colors.primary : t.colors.primarySoft,
                    }}
                  >
                    <Text
                      maxFontSizeMultiplier={1.25}
                      style={{ color: on ? '#fff' : t.colors.primary, fontSize: 13, fontWeight: '600', fontFamily: t.fonts.button }}
                    >
                      {c === 'hepsi' ? l('Hepsi', 'All') : catLabel(EVENT_CATS[c] ?? EVENT_CATS.diger)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {days.map((d) => (
            <View key={d} style={{ gap: 8 }}>
              <Muted style={{ fontWeight: '600' }}>{dayLabel(d, lang)}</Muted>
              {shown
                .filter((e) => e.day === d)
                .map((e) => {
                  const url = safeUrl(e.url);
                  const c = EVENT_CATS[e.cat] ?? EVENT_CATS.diger;
                  return (
                    <Card key={e.id} style={{ gap: 8 }}>
                      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                        <MaterialCommunityIcons
                          name={c.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                          size={22}
                          color={t.colors.primary}
                          style={{ marginTop: 1 }}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <T style={{ fontSize: 16, fontWeight: '600', fontFamily: t.fonts.button }}>{e.title}</T>
                          <Muted>{[catLabel(c), e.time, e.venue].filter(Boolean).join(' · ')}</Muted>
                          {!!e.price && <Muted>{e.price}</Muted>}
                        </View>
                      </View>
                      {!!e.deal && (
                        <View
                          style={{ backgroundColor: t.colors.primarySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}
                        >
                          <Text
                            maxFontSizeMultiplier={1.25}
                            style={{ color: t.colors.primary, fontSize: 13, fontWeight: '600', fontFamily: t.fonts.button }}
                          >
                            {`${l("bir iz'e özel", 'bir iz exclusive')}: ${e.deal}`}
                          </Text>
                        </View>
                      )}
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <Button
                          style={{ flex: 1 }}
                          variant={isDated(e) ? 'secondary' : 'primary'}
                          label={isDated(e) ? l('Planlandı ✓', 'Planned ✓') : l('Date planla', 'Plan a date')}
                          onPress={() => date(e)}
                        />
                        {!!url && (
                          <Button
                            style={{ flex: 1 }}
                            variant="secondary"
                            label={l('Bilet sayfası', 'Tickets')}
                            onPress={() => Linking.openURL(url).catch(() => {})}
                          />
                        )}
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 22 }}>
                        {isDated(e) && (
                          <Pressable onPress={() => undate(e)} hitSlop={8} style={{ paddingVertical: 2 }}>
                            <Muted style={{ fontSize: 13, textDecorationLine: 'underline' }}>{l("Date'i iptal et", 'Cancel date')}</Muted>
                          </Pressable>
                        )}
                        <Pressable onPress={() => plan(e)} hitSlop={8} style={{ paddingVertical: 2 }}>
                          <Muted style={{ fontSize: 13 }}>
                            {added[e.id]
                              ? l('Takvime eklendi ✓', 'Added to calendar ✓')
                              : l('Yalnızca takvime ekle', 'Just add to calendar')}
                          </Muted>
                        </Pressable>
                      </View>
                    </Card>
                  );
                })}
            </View>
          ))}
          <Muted style={{ fontSize: 12 }}>
            {l(
              'Tarih, saat ve fiyatlar değişebilir; bilet almadan önce satış sayfasından doğrulayın. Bilet satışı bir iz üzerinden yapılmaz.',
              "Dates, times and prices may change; check the ticket page before you buy. bir iz doesn't sell tickets.",
            )}
          </Muted>
        </>
      )}

      {films.length > 0 && (cat === 'hepsi' || cat === 'sinema') && (
        <View style={{ gap: 8 }}>
          <Muted style={{ fontWeight: '600' }}>{l('Vizyondaki filmler', 'Now showing')}</Muted>
          {films.map((f) => {
            const today = dayKey();
            const soon = !!f.since && f.since > today;
            const planned = dates.find((d) => d.what === filmWhat(f));
            // Gün seçenekleri: bugünden (ya da vizyon gününden) başlayarak 10 gün.
            const start = soon ? new Date(`${f.since}T12:00:00`) : new Date();
            const days = Array.from({ length: 10 }, (_, i) => dayKey(new Date(start.getTime() + i * 86400000)));
            return (
              <Card key={f.id} style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                  <MaterialCommunityIcons name="filmstrip" size={22} color={t.colors.primary} style={{ marginTop: 1 }} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <T style={{ fontSize: 16, fontWeight: '600', fontFamily: t.fonts.button }}>{f.title}</T>
                    <Muted>
                      {[
                        f.genre,
                        soon
                          ? l(`${dayLabel(f.since!)} günü vizyona giriyor`, `Opens ${dayLabel(f.since!, 'en')}`)
                          : l('Vizyonda', 'In theaters'),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Muted>
                  </View>
                </View>
                {planned ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Muted
                      style={{ color: t.colors.primary, fontWeight: '600' }}
                    >{`${l('Date planlandı ✓', 'Date planned ✓')} · ${dayLabel(planned.id, lang)}`}</Muted>
                    <Pressable onPress={() => unplanDateFor(couple.id, planned).catch(() => {})} hitSlop={8}>
                      <Muted style={{ fontSize: 13, textDecorationLine: 'underline' }}>{l('İptal et', 'Cancel')}</Muted>
                    </Pressable>
                  </View>
                ) : filmPick === f.id ? (
                  <View style={{ gap: 6 }}>
                    <Muted style={{ fontSize: 13 }}>{l('Hangi gün gidiyorsunuz?', 'Which day are you going?')}</Muted>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={{ flexGrow: 0 }}
                      contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                    >
                      {days.map((d) => (
                        <Pressable
                          key={d}
                          onPress={() => {
                            setFilmPick(null);
                            planDateFor(couple.id, d, user.uid, filmWhat(f), 'sinema').catch(() => {});
                          }}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: t.radius.pill,
                            backgroundColor: t.colors.primarySoft,
                          }}
                        >
                          <Text
                            maxFontSizeMultiplier={1.25}
                            style={{ color: t.colors.primary, fontSize: 13, fontWeight: '600', fontFamily: t.fonts.button }}
                          >
                            {dayChip(d, lang)}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                ) : (
                  <Button label={l("Sinema date'i planla", 'Plan a movie date')} onPress={() => setFilmPick(f.id)} />
                )}
              </Card>
            );
          })}
          <Muted style={{ fontSize: 12 }}>
            {l('Seans ve salon bilgisi için sinemanızın programına bakın.', "Check your cinema's schedule for showtimes and screens.")}
          </Muted>
        </View>
      )}

      <Modal visible={pick} animationType="slide" transparent onRequestClose={() => setPick(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={() => setPick(false)} />
        <View
          style={{ maxHeight: '70%', backgroundColor: t.colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 8 }}
        >
          <T style={{ fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button }}>{l('İl seçin', 'Choose a city')}</T>
          <ScrollView>
            {CITIES.map((name) => (
              <Pressable
                key={name}
                onPress={() => choose(name)}
                style={{ paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <T style={{ fontSize: 16 }}>{name}</T>
                {name === city && <Ionicons name="checkmark" size={20} color={t.colors.primary} />}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </Screen>
  );
}
