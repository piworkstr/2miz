/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState, type ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { prettyDate } from '../lib/date';
import {
  clock,
  coupleAge,
  DATE_DURS,
  DATE_TYPES,
  durLabel,
  makePlan,
  minsLabel,
  planQuestions,
  planName,
  planSummary,
  planTitle,
  stepEmoji,
  stepName,
  stepTimes,
  swapStep,
  typeLabel,
  type DateDur,
  type DateType,
  type Plan,
  type Step,
} from '../lib/datePlan';
import { nextDays, planDateWith, toggleDateStep, useUpcomingDates, type DatePlan } from '../lib/dates';
import { usePartners, type Partner } from '../lib/perks';
import { notifyPartner } from '../lib/push';
import { useL, useLang } from '../lib/i18n';
import { useSession } from '../lib/session';
import { countDate, datesToday, FREE, openPlus, usePlus } from '../lib/plus';
import { useTheme } from '../lib/useTheme';
import { Button, Card, ErrorText, Muted, T } from './ui';

type IconName = ComponentProps<typeof Ionicons>['name'];

// Son gösterilen planların adımları (ekrandan çıkıp dönünce de hatırlanır): yeni plan bunları tekrar getirmez.
const seen: { current: string[][] } = { current: [] };

// Date planlayıcı: tür ve süre seçilir (bütçe ve tutar gösterilmez); adım adım bir program çıkar. Program bir güne eklenince
// mevcut date önerisine dönüşür (partner onaylar) ve date günü adımlar işaretlenir.
export function DatePlanner() {
  const t = useTheme();
  const { lang } = useLang();
  const l = useL();
  const { user, couple, partnerName, partnerId, profile, partnerProfile } = useSession();
  const all = usePartners();
  // Kampanyalar: çiftin şehrindeki mekanlar önce; şehir seçilmemişse hepsi.
  const partners = sameCity(all ?? [], couple?.city);
  const dates = useUpcomingDates(couple?.id);
  const [type, setType] = useState<DateType>('romantik');
  const [dur, setDur] = useState<DateDur>('half');
  const [plan, setPlan] = useState<Plan | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [added, setAdded] = useState('');
  const days = useMemo(() => nextDays(14, lang), [lang]);
  // Son gösterilen planların adımları: "Başka plan oluştur" aynı adımları yeniden getirmesin.
  const plus = usePlus();
  const age = coupleAge([profile?.birthDate, partnerProfile?.birthDate]);
  if (!user || !couple) return null;

  const create = (ty: DateType = type, du: DateDur = dur) => {
    // Ücretsizde günde bir plan; Plus'ta sınırsız (beta boyunca herkese açık).
    if (!plus.active) {
      if (datesToday(couple) >= FREE.datePlansPerDay) return openPlus('date');
      countDate(couple.id, couple).catch(() => {});
    }
    setError('');
    setAdded('');
    setPicking(false);
    const next = makePlan(ty, du, 0, Date.now() % 2147483647, Date.now(), { avoid: seen.current.flat(), age });
    seen.current = [...seen.current, next.steps.map((s) => s.id)].slice(-4);
    setPlan(next);
  };
  // Şansıma bırak: tür ve süre rastgele seçilir, plan hemen çıkar.
  const lucky = () => {
    const types = Object.keys(DATE_TYPES) as DateType[];
    const durs = Object.keys(DATE_DURS) as DateDur[];
    const ty = types[Math.floor(Math.random() * types.length)];
    const du = durs[Math.floor(Math.random() * durs.length)];
    setType(ty);
    setDur(du);
    create(ty, du);
  };
  const chip = (key: string, label: string, on: boolean, onPress: () => void, icon?: IconName) => (
    <Pressable
      key={key}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 13,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: on ? t.colors.primary : t.colors.border,
        backgroundColor: on ? t.colors.primary : 'transparent',
      }}
    >
      {icon && <Ionicons name={icon} size={14} color={on ? t.colors.onPrimary : t.colors.muted} />}
      <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 13, fontWeight: '700', color: on ? t.colors.onPrimary : t.colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
  const label = (s: string) => (
    <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, fontWeight: '700', color: t.colors.muted }}>
      {s}
    </Text>
  );

  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name="sparkles" size={18} color={t.colors.primary} />
        <T style={{ fontWeight: '700', fontSize: 16 }}>{l('Date planı oluştur', 'Build a date plan')}</T>
      </View>
      {label(l('Nasıl bir date', 'What kind of date'))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {(Object.keys(DATE_TYPES) as DateType[]).map((k) =>
          chip(k, typeLabel(k, lang), type === k, () => setType(k), DATE_TYPES[k].icon as IconName),
        )}
      </View>
      {label(l('Süre', 'How long'))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {(Object.keys(DATE_DURS) as DateDur[]).map((k) => chip(k, durLabel(k, lang), dur === k, () => setDur(k)))}
      </View>
      <ErrorText>{error}</ErrorText>
      <Button
        label={plan ? l('Başka plan oluştur', 'Build another plan') : l('Plan oluştur', 'Build a plan')}
        variant={plan ? 'secondary' : 'primary'}
        onPress={() => create()}
      />
      {/* Kararsızlar için: tür ve süreyi de uygulama seçer. */}
      <Pressable onPress={lucky} accessibilityRole="button" style={{ alignSelf: 'center', paddingVertical: 4, paddingHorizontal: 10 }}>
        <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 14, fontWeight: '700', color: t.colors.primary }}>
          🎲 {l('Şansıma bırak', 'Surprise me')}
        </Text>
      </Pressable>

      {plan && (
        <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: t.colors.border, paddingTop: 12 }}>
          <View style={{ gap: 2 }}>
            <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: t.fonts.display, fontSize: 26, lineHeight: 30, color: t.colors.text }}>
              {planName(plan.type, plan.seed, lang)}
            </Text>
            <Muted style={{ fontSize: 12 }}>
              {planTitle(plan.type, plan.dur, lang)} · {l(`${plan.steps.length} adım`, `${plan.steps.length} steps`)}
            </Muted>
          </View>
          <StepList
            steps={plan.steps}
            start={plan.start}
            seed={plan.seed}
            partners={partners}
            onSwap={(i) => setPlan(swapStep(plan, i, Date.now() % 2147483647, age))}
          />
          <Muted style={{ fontSize: 12 }}>
            {l(
              'Saatler öneridir; beğenmediğin adımı yanındaki okla değiştirebilirsin.',
              'Times are just suggestions. Don’t like a step? Swap it with the arrow next to it.',
            )}
          </Muted>
          {added ? (
            <Text maxFontSizeMultiplier={1.2} style={{ color: t.colors.success, fontWeight: '700', fontSize: 14 }}>
              {added}
            </Text>
          ) : picking ? (
            <>
              {label(l('Hangi gün?', 'Which day?'))}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {days.map((d) => {
                  const has = dates.some((x) => x.id === d.key);
                  return (
                    <Pressable
                      key={d.key}
                      disabled={!!busy}
                      onPress={async () => {
                        setBusy(d.key);
                        setError('');
                        try {
                          // Kayıtta başlık ve özet Türkçe kalır; okuyan kendi dilinde type/dur ve adım kimliklerinden görür.
                          await planDateWith(couple.id, d.key, user.uid, plan, planTitle(plan.type, plan.dur), planSummary(plan));
                          if (partnerId)
                            void notifyPartner(
                              partnerId,
                              l(
                                `${profile?.name ?? 'Partnerin'} bir date planladı 💛`,
                                `${profile?.name ?? 'Your partner'} planned a date 💛`,
                              ),
                              `${prettyDate(d.key, lang)} · ${planTitle(plan.type, plan.dur, lang)}`,
                              { type: 'date', url: '/date' },
                            );
                          setAdded(
                            has
                              ? l(
                                  `${prettyDate(d.key)} günündeki date’e program eklendi.`,
                                  `Plan added to your date on ${prettyDate(d.key, lang)}.`,
                                )
                              : l(
                                  `${prettyDate(d.key)} için ${partnerName}’e önerildi; onaylayınca kesinleşir.`,
                                  `Suggested to ${partnerName} for ${prettyDate(d.key, lang)}. It’s set once they confirm.`,
                                ),
                          );
                          setPicking(false);
                        } catch {
                          setError(
                            l(
                              'Kaydedilemedi. Bağlantını kontrol edip yeniden dene.',
                              'Couldn’t save. Check your connection and try again.',
                            ),
                          );
                        } finally {
                          setBusy('');
                        }
                      }}
                      style={{
                        width: 62,
                        paddingVertical: 7,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: has ? t.colors.primary : t.colors.border,
                        alignItems: 'center',
                        opacity: busy && busy !== d.key ? 0.5 : 1,
                      }}
                    >
                      <Text maxFontSizeMultiplier={1.1} style={{ fontSize: 11, color: t.colors.muted }}>
                        {d.weekday}
                      </Text>
                      <Text maxFontSizeMultiplier={1.1} style={{ fontSize: 13, fontWeight: '700', color: t.colors.text }}>
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Muted style={{ fontSize: 12 }}>
                {l(
                  'Çerçevesi renkli günlerde zaten date var; program o date’e eklenir.',
                  'Days with a colored border already have a date; the plan gets added to it.',
                )}
              </Muted>
            </>
          ) : (
            <Button label={l('Takvime ekle', 'Add to calendar')} onPress={() => setPicking(true)} />
          )}
        </View>
      )}
    </Card>
  );
}

// Çiftin şehrindeki mekanlar (şehir yoksa ya da o şehirde mekan yoksa boş: başka şehrin kampanyası gösterilmez).
export const sameCity = (list: Partner[], city?: string | null) =>
  city ? list.filter((p) => p.city.trim().toLocaleLowerCase('tr-TR') === city.trim().toLocaleLowerCase('tr-TR')) : list;

// Programın adımları: saat, simge, ad ve süre. onSwap varsa adım değiştirilebilir; onToggle varsa işaretlenebilir.
export function StepList({
  steps,
  start,
  seed,
  partners,
  done,
  onSwap,
  onToggle,
}: {
  steps: Step[];
  start: number;
  seed?: number;
  partners?: Partner[];
  done?: number[];
  onSwap?: (index: number) => void;
  onToggle?: (index: number, on: boolean) => void;
}) {
  const t = useTheme();
  const { lang } = useLang();
  const l = useL();
  const times = stepTimes({ start, steps });
  const [openQ, setOpenQ] = useState(false);
  return (
    <View style={{ gap: 10 }}>
      {steps.map((s, i) => {
        const venue = s.cat ? partners?.find((p) => p.active && p.cat === s.cat) : undefined;
        const isDone = !!done?.includes(i);
        return (
          <View key={`${s.id}-${i}`} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            {onToggle ? (
              <Pressable
                onPress={() => onToggle(i, !isDone)}
                hitSlop={8}
                accessibilityLabel={isDone ? l('Yapıldı işaretini kaldır', 'Mark as not done') : l('Yapıldı işaretle', 'Mark as done')}
              >
                <Ionicons
                  name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={isDone ? t.colors.success : t.colors.muted}
                />
              </Pressable>
            ) : (
              <Text maxFontSizeMultiplier={1.1} style={{ width: 40, fontSize: 12, color: t.colors.muted, paddingTop: 2 }}>
                {clock(times[i])}
              </Text>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                maxFontSizeMultiplier={1.2}
                style={{ fontSize: 15, fontWeight: '700', color: t.colors.text, opacity: isDone ? 0.55 : 1 }}
              >
                {stepEmoji(s)} {stepName(s, lang)}
              </Text>
              <Muted style={{ fontSize: 12 }}>
                {onToggle ? `${clock(times[i])} · ` : ''}
                {minsLabel(s.m, lang)}
              </Muted>
              {s.k === 'question' && seed !== undefined && (
                <>
                  <Pressable onPress={() => setOpenQ(!openQ)}>
                    <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, fontWeight: '700', color: t.colors.primary }}>
                      {openQ ? l('Soruları gizle', 'Hide questions') : l('Soruları gör', 'See questions')}
                    </Text>
                  </Pressable>
                  {openQ &&
                    planQuestions(seed, lang).map((q, k) => (
                      <Muted key={q} style={{ fontSize: 13, lineHeight: 18 }}>{`${k + 1}. ${q}`}</Muted>
                    ))}
                </>
              )}
              {s.k === 'photo' && (
                <Muted style={{ fontSize: 12 }}>
                  {l('Date günü ortak selfieniz albüme girer.', 'Your date-day selfie goes into the album.')}
                </Muted>
              )}
              {venue && (
                <Pressable
                  onPress={() => router.push(`/perks/${venue.id}`)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: '#FAEEDA',
                    borderRadius: 10,
                    padding: 7,
                    marginTop: 2,
                  }}
                >
                  <Ionicons name="gift" size={14} color="#854F0B" />
                  <Text maxFontSizeMultiplier={1.2} style={{ flex: 1, fontSize: 12, color: '#633806' }}>
                    {venue.name}
                    {venue.area ? ` (${venue.area})` : ''}: {venue.offer}
                  </Text>
                </Pressable>
              )}
            </View>
            {onSwap && (
              <Pressable onPress={() => onSwap(i)} hitSlop={10} accessibilityLabel={l('Bu adımı değiştir', 'Swap this step')}>
                <Ionicons name="refresh" size={18} color={t.colors.muted} />
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}

// Planlanmış bir date'in programı (yaklaşan listede salt okunur, date günü işaretlenebilir).
export function DateProgram({ plan, coupleId, checkable }: { plan: DatePlan; coupleId: string; checkable?: boolean }) {
  const { couple } = useSession();
  const partners = sameCity(usePartners() ?? [], couple?.city);
  const [open, setOpen] = useState(!!checkable);
  const t = useTheme();
  const l = useL();
  if (!plan.steps?.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {!checkable && (
        <Pressable onPress={() => setOpen(!open)}>
          <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 13, fontWeight: '700', color: t.colors.primary }}>
            {open
              ? l('Programı gizle', 'Hide plan')
              : l(`Programı gör (${plan.steps.length} adım)`, `See plan (${plan.steps.length} steps)`)}
          </Text>
        </Pressable>
      )}
      {open && (
        <StepList
          steps={plan.steps}
          start={plan.start ?? 14 * 60}
          seed={plan.seed}
          partners={partners}
          done={checkable ? (plan.done ?? []) : undefined}
          onToggle={checkable ? (i, on) => void toggleDateStep(coupleId, plan.id, i, on).catch(() => {}) : undefined}
        />
      )}
    </View>
  );
}
