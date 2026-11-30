import Ionicons from '@expo/vector-icons/Ionicons';
import { doc, updateDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { db } from '../../lib/firebase';
import { useL } from '../../lib/i18n';
import { tx } from '../../lib/theme';
import { useTheme } from '../../lib/useTheme';

// Ana sayfada sırası değiştirilebilen ve gizlenebilen bölümler. Günün görevi, bonus ve date bildirimi
// her zaman en üstte kalır: uygulamanın asıl işi onlar.
export const HOME_CARDS = ['special', 'week', 'garden', 'dream', 'perks', 'events', 'archive', 'memory', 'info'] as const;
export type HomeCardId = (typeof HOME_CARDS)[number];
export type HomePrefs = { order?: string[]; hidden?: string[] };

const LABEL: Record<HomeCardId, { tr: string; en: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  special: { tr: 'Özel günler', en: 'Special days', icon: 'gift-outline' },
  week: { tr: 'Haftanız', en: 'Your week', icon: 'calendar-outline' },
  garden: { tr: 'Çiftlik', en: 'Farm', icon: 'leaf-outline' },
  dream: { tr: 'Hayal panosu', en: 'Dream board', icon: 'sparkles-outline' },
  perks: { tr: 'Fırsatlar', en: 'Perks', icon: 'pricetag-outline' },
  events: { tr: 'Etkinlikler', en: 'Events', icon: 'ticket-outline' },
  archive: { tr: 'Görev arşivi ve favoriler', en: 'Task archive and favorites', icon: 'time-outline' },
  memory: { tr: 'Anı köşesi', en: 'Memory corner', icon: 'images-outline' },
  info: { tr: 'Çift bilgileri', en: 'Couple info', icon: 'heart-outline' },
};

// Kayıtlı tercihten geçerli sırayı çıkarır: bilinmeyen adlar atılır, sonradan eklenen bölümler varsayılan yerine girer.
export function homeOrder(p?: HomePrefs | null): HomeCardId[] {
  const known = (p?.order ?? []).filter((x): x is HomeCardId => (HOME_CARDS as readonly string[]).includes(x));
  const out = [...new Set(known)];
  HOME_CARDS.forEach((id, i) => {
    if (out.includes(id)) return;
    const prev = HOME_CARDS.slice(0, i)
      .reverse()
      .find((x) => out.includes(x));
    out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, id);
  });
  return out;
}
export const homeHidden = (p?: HomePrefs | null) => new Set((p?.hidden ?? []).filter((x) => (HOME_CARDS as readonly string[]).includes(x)));

export function HomeEdit({ uid, prefs }: { uid: string; prefs?: HomePrefs | null }) {
  const t = useTheme();
  const l = useL();
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState<HomeCardId[]>([]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const start = () => {
    setOrder(homeOrder(prefs));
    setHidden(homeHidden(prefs));
    setOpen(true);
  };
  // Her değişiklik hemen kaydedilir; pencere kapanınca ana sayfa zaten yeni haliyle durur.
  const save = (o: HomeCardId[], h: Set<string>) => {
    setOrder(o);
    setHidden(h);
    updateDoc(doc(db, 'users', uid), { homeCards: { order: o, hidden: [...h] } }).catch(() => {});
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const o = [...order];
    [o[i], o[j]] = [o[j], o[i]];
    save(o, hidden);
  };
  const toggle = (id: HomeCardId) => {
    const h = new Set(hidden);
    if (h.has(id)) h.delete(id);
    else h.add(id);
    save(order, h);
  };
  const arrow = (on: boolean) => ({
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.colors.bg,
    opacity: on ? 1 : 0.3,
  });

  return (
    <>
      <Pressable
        onPress={start}
        accessibilityRole="button"
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 }}
      >
        <Ionicons name="options-outline" size={16} color={t.colors.muted} />
        <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.muted, fontWeight: '600', fontFamily: t.fonts.button }}>
          {tx(t, l('Ana sayfayı düzenle', 'Edit home page'))}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
          <Pressable
            style={{
              backgroundColor: t.colors.card,
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              paddingTop: 18,
              paddingBottom: 34,
              maxHeight: '86%',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 10 }}>
              <Text maxFontSizeMultiplier={1.25} style={{ flex: 1, fontSize: 19, fontWeight: '700', color: t.colors.text }}>
                {l('Ana sayfayı düzenle', 'Edit home page')}
              </Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityRole="button">
                <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 16, fontWeight: '600', color: t.colors.primary }}>
                  {l('Bitti', 'Done')}
                </Text>
              </Pressable>
            </View>
            <Text
              maxFontSizeMultiplier={1.25}
              style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10, fontSize: 14, lineHeight: 20, color: t.colors.muted }}
            >
              {l(
                'Göz simgesiyle gizle, oklarla sırala. Günün görevi her zaman en üstte kalır. Bu ayar yalnızca senin telefonunu değiştirir.',
                "Hide with the eye, reorder with the arrows. Today's task always stays on top. This only changes your phone.",
              )}
            </Text>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}>
              {order.map((id, i) => {
                const off = hidden.has(id);
                const it = LABEL[id];
                return (
                  <View
                    key={id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      paddingVertical: 8,
                      paddingHorizontal: 10,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: t.colors.border,
                      backgroundColor: t.colors.card,
                    }}
                  >
                    <Ionicons name={it.icon} size={20} color={off ? t.colors.muted : t.colors.primary} />
                    <Text
                      maxFontSizeMultiplier={1.25}
                      numberOfLines={1}
                      style={{ flex: 1, fontSize: 16, color: off ? t.colors.muted : t.colors.text, fontFamily: t.fonts.body }}
                    >
                      {l(it.tr, it.en)}
                    </Text>
                    <Pressable
                      onPress={() => move(i, -1)}
                      disabled={i === 0}
                      accessibilityLabel={l(`${it.tr}: yukarı taşı`, `${it.en}: move up`)}
                      style={arrow(i > 0)}
                    >
                      <Ionicons name="chevron-up" size={20} color={t.colors.text} />
                    </Pressable>
                    <Pressable
                      onPress={() => move(i, 1)}
                      disabled={i === order.length - 1}
                      accessibilityLabel={l(`${it.tr}: aşağı taşı`, `${it.en}: move down`)}
                      style={arrow(i < order.length - 1)}
                    >
                      <Ionicons name="chevron-down" size={20} color={t.colors.text} />
                    </Pressable>
                    <Pressable
                      onPress={() => toggle(id)}
                      accessibilityLabel={off ? l(`${it.tr}: göster`, `${it.en}: show`) : l(`${it.tr}: gizle`, `${it.en}: hide`)}
                      style={[arrow(true), { backgroundColor: off ? t.colors.bg : t.colors.primarySoft }]}
                    >
                      <Ionicons name={off ? 'eye-off-outline' : 'eye-outline'} size={20} color={off ? t.colors.muted : t.colors.primary} />
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
