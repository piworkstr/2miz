import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { Animated, Easing, Image, Pressable, Text, TextInput, View } from 'react-native';
import { BONUS_POINTS, completeBonus, toggleFavorite } from '../lib/archive';
import { handFont } from './Polaroid';
import { answerSpin, decideSpin, saveSpin, useToday, type WheelSpin } from '../lib/daily';
import { ANSWER_TASKS } from '../lib/taskKinds';
import { dayKey } from '../lib/date';
import { notifyPartner } from '../lib/push';
import { FREE, openPlus, usePlus } from '../lib/plus';
import { useL } from '../lib/i18n';
import { useSession } from '../lib/session';
import { allowed, CATEGORIES, categoryLabel, categoryStyle, taskById, taskTitle, TASKS, type Category, type Task } from '../lib/tasks';
import { tx } from '../lib/theme';
import { useTheme } from '../lib/useTheme';
import { Button, Card, Display, Muted, Pill, T } from './ui';

type IconName = ComponentProps<typeof Ionicons>['name'];
const SIZE = 300;
const R = SIZE / 2;
// El boyaması çark: altı dilim, tepeden saat yönünde CATEGORIES sırasıyla (romantik, iletişim, eğlence, minnet, yeni, sürpriz).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const WHEEL_IMG = require('../../assets/home/cark_buyuk.webp');
const SEG = 360 / CATEGORIES.length;

// Bonus görev çarkı (ortak): kim çevirirse çevirsin sonuç günün belgesine yazılır,
// iki telefonda da aynı görev görünür; sayfa açıksa partner çarkın döndüğünü canlı izler.
// "Favorilerimiz" seçiliyse sadece favori görevler arasından seçer.
export function TaskWheel() {
  const t = useTheme();
  const l = useL();
  const { user, couple, partnerId, partnerName, profile } = useSession();
  const { day, key } = useToday(couple?.id, couple?.members);
  const plus = usePlus();
  const [mode, setMode] = useState<'all' | 'fav'>('all');
  const [shown, setShown] = useState<WheelSpin | null>(null); // dönmesi bitmiş, ekranda gösterilen sonuç
  const [spinning, setSpinning] = useState(false);
  const [favHint, setFavHint] = useState(false); // favori çarkı kapalıyken dokununca açıklama çıkar
  const [busy, setBusy] = useState(false);
  const rot = useRef(new Animated.Value(0)).current;
  const angle = useRef(0);
  const lastSpin = useRef<string | null>(null);

  const favorites = couple?.favorites ?? [];
  const favTasks = useMemo(() => TASKS.filter((x) => favorites.includes(x.id)), [favorites.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const modeSlices: Category[] = mode === 'fav' ? CATEGORIES.filter((c) => favTasks.some((x) => x.category === c)) : CATEGORIES;
  const canFav = favTasks.length >= 2;
  const doneToday = couple?.lastBonusDay === dayKey();

  // Çark hep altı dilimlidir; favori çarkında dilim sayısı az olsa da ibre çıkan kategorinin diliminde durur.
  const centerOf = (cat: Category) => (Math.max(0, CATEGORIES.indexOf(cat)) + 0.5) * SEG;
  const clampJitter = (j: number) => Math.max(-SEG * 0.3, Math.min(SEG * 0.3, j));
  function animateTo(cat: Category, jit: number, done: () => void) {
    const center = centerOf(cat);
    const jitter = clampJitter(jit);
    const cur = angle.current;
    const target = cur + 360 * 5 + ((((360 - center + jitter - cur) % 360) + 360) % 360);
    angle.current = target;
    setSpinning(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Animated.timing(rot, {
      toValue: target,
      duration: 3200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setSpinning(false);
      done();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    });
  }

  // Ortak sonucu izler: ilk açılışta son çevirmeyi direkt gösterir,
  // partner az önce çevirdiyse çarkı onunla aynı yere döndürür.
  const remote = day?.wheel;
  useEffect(() => {
    if (!remote || remote.spinId === lastSpin.current) return;
    const first = lastSpin.current === null;
    lastSpin.current = remote.spinId;
    const fresh = Date.now() - remote.atMs < 60_000;
    if (!first && remote.by !== user?.uid && fresh) {
      setShown(null);
      animateTo(remote.slices[remote.k] as Category, remote.jitter, () => setShown(remote));
    } else if (first) {
      setShown(remote);
      angle.current = 360 - centerOf(remote.slices[remote.k] as Category) + clampJitter(remote.jitter);
      rot.setValue(angle.current);
    }
  }, [remote?.spinId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user || !couple) return null;
  const coupleId = couple.id;
  const uid = user.uid;

  function pickFrom(cat: Category): Task {
    const seen = couple?.seenTasks ?? [];
    // Yaşam düzenine uymayan görevler çarktan da çıkmaz (ayrı yaşayana "kahvaltı hazırla" gibi).
    const living = couple?.living ?? (couple?.status === 'uzak' ? 'far' : undefined);
    const pool =
      mode === 'fav' ? favTasks.filter((x) => x.category === cat) : TASKS.filter((x) => x.category === cat && allowed(x, living));
    const fresh = pool.filter((x) => x.id !== shown?.taskId && (mode === 'fav' || !seen.includes(x.id)));
    const list = fresh.length ? fresh : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  // Ücretsizde günde bir çevirme; reddedilen görevin yeniden çevrilmesi sayılmaz.
  function spin(reroll = false) {
    if (spinning || modeSlices.length < 1 || !day) return;
    if (!reroll && !plus.active && (day.spins ?? (day.wheel ? 1 : 0)) >= FREE.spinsPerDay) return openPlus('wheel');
    const n = modeSlices.length;
    const k = Math.floor(Math.random() * n);
    const jitter = (Math.random() - 0.5) * (360 / n) * 0.6;
    const task = pickFrom(modeSlices[k]);
    const s: WheelSpin = {
      spinId: `${uid}-${Date.now()}`,
      by: uid,
      atMs: Date.now(),
      taskId: task.id,
      slices: modeSlices,
      k,
      jitter,
    };
    lastSpin.current = s.spinId;
    setShown(null);
    saveSpin(coupleId, key, s, !reroll).catch(() => {});
    if (partnerId) {
      notifyPartner(partnerId, `${profile?.name ?? 'Partnerin'} bonus çarkını çevirdi 🎡`, task.title, { type: 'wheel', url: '/wheel' });
    }
    animateTo(modeSlices[k], jitter, () => setShown(s));
  }

  // Yapılacak görev: kabul edilirse görev listenize eklenir, reddedilirse yeniden çevrilir.
  async function decide(accept: boolean) {
    if (!shown || busy) return;
    setBusy(true);
    try {
      const ok = await decideSpin(coupleId, key, shown.spinId, uid, accept);
      if (ok && accept && partnerId) {
        notifyPartner(partnerId, `${profile?.name ?? 'Partnerin'} bonus görevi kabul etti 🎯`, taskById(shown.taskId).title, {
          type: 'wheel',
          url: '/',
        });
      }
      if (ok && !accept) spin(true);
    } finally {
      setBusy(false);
    }
  }

  // Cevap yaz: partner cevapladıysa ikisi açılır ve bonus puanı (günde bir kez) gelir.
  async function sendAnswer(text: string) {
    if (!shown || busy || !text.trim()) return;
    setBusy(true);
    try {
      const res = await answerSpin(coupleId, key, shown.spinId, uid, text);
      if (res.ok && res.both) await completeBonus(coupleId, shown.taskId, uid).catch(() => false);
      if (res.ok && !res.both && partnerId) {
        notifyPartner(partnerId, `${profile?.name ?? 'Partnerin'} bonus göreve cevap verdi ✍️`, 'Görmek için sen de cevabını yaz.', {
          type: 'wheel',
          url: '/wheel',
        });
      }
    } finally {
      setBusy(false);
    }
  }

  const task = shown ? taskById(shown.taskId) : null;
  // Cevaplar canlı gelsin diye gösterilen çevirmenin güncel hali.
  const live = shown && remote?.spinId === shown.spinId ? remote : null;
  const spinDeg = rot.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });
  const isFav = !!task && favorites.includes(task.id);

  return (
    <View style={{ gap: 14 }}>
      <View style={{ alignItems: 'center', paddingTop: 4 }}>
        {/* ahşap ibre: sabit durur, çark altında döner */}
        <View style={{ alignItems: 'center', marginBottom: -20, zIndex: 2 }}>
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: '#965A34',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: -8,
              zIndex: 1,
            }}
          >
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: '#DEB464' }} />
          </View>
          <View
            style={{
              width: 0,
              height: 0,
              borderLeftWidth: 15,
              borderRightWidth: 15,
              borderTopWidth: 36,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderTopColor: '#B0703F',
            }}
          />
        </View>
        <View
          style={{
            width: SIZE,
            height: SIZE,
            borderRadius: R,
            backgroundColor: t.colors.bg,
            shadowColor: '#3C2414',
            shadowOpacity: t.dark ? 0.5 : 0.28,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 12 },
            elevation: 8,
          }}
        >
          <Animated.View style={{ width: SIZE, height: SIZE, transform: [{ rotate: spinDeg }] }}>
            <Image source={WHEEL_IMG} style={{ width: SIZE, height: SIZE }} />
            {CATEGORIES.map((c, i) => {
              const mid = (i + 0.5) * SEG;
              const rad = (mid - 90) * (Math.PI / 180);
              const x = R + R * 0.57 * Math.cos(rad);
              const y = R + R * 0.57 * Math.sin(rad);
              const flip = mid > 90 && mid < 270; // alt yarıdaki yazılar baş aşağı durmasın
              const off = mode === 'fav' && !modeSlices.includes(c);
              // krem rozetler: ikon kategori renginde, yazı koyu kahve; boyalı zeminde net okunur
              const icon = (
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: '#FFFCF4',
                    borderWidth: 1.5,
                    borderColor: '#784A2C',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={categoryStyle[c].icon as IconName} size={20} color={categoryStyle[c].color} />
                </View>
              );
              return (
                <View
                  key={c}
                  style={{
                    position: 'absolute',
                    left: x - 50,
                    top: y - 34,
                    width: 100,
                    height: 68,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    opacity: off ? 0.35 : 1,
                    transform: [{ rotate: `${flip ? mid + 180 : mid}deg` }],
                  }}
                >
                  {!flip && icon}
                  <View
                    style={{
                      backgroundColor: '#FFFCF4',
                      borderWidth: 1.5,
                      borderColor: '#784A2C',
                      borderRadius: 11,
                      paddingHorizontal: 8,
                      paddingVertical: 1.5,
                    }}
                  >
                    <Text maxFontSizeMultiplier={1.0} style={{ color: '#4A2C1C', fontSize: 12.5, fontWeight: '800' }} numberOfLines={1}>
                      {c === 'yeni' ? l('Yeni', 'New') : categoryLabel(c, t.lang)}
                    </Text>
                  </View>
                  {flip && icon}
                </View>
              );
            })}
          </Animated.View>
          {/* göbeğe dokunmak da çevirir */}
          <Pressable
            onPress={() => spin()}
            accessibilityLabel={l('Çarkı çevir', 'Spin the wheel')}
            style={{ position: 'absolute', left: R - 40, top: R - 40, width: 80, height: 80, borderRadius: 40 }}
          />
        </View>
      </View>

      <Button
        label={
          spinning
            ? '…'
            : doneToday
              ? l('Çarkı çevir', 'Spin the wheel')
              : l(`Çarkı çevir · +${BONUS_POINTS} puan`, `Spin the wheel · +${BONUS_POINTS} points`)
        }
        onPress={() => spin()}
        style={{ marginTop: 8, opacity: spinning ? 0.6 : 1 }}
      />

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['all', 'fav'] as const).map((m) => {
          const on = mode === m;
          const disabled = m === 'fav' && !canFav;
          return (
            <Pressable
              key={m}
              disabled={spinning}
              onPress={() => (disabled ? setFavHint(true) : (setFavHint(false), setMode(m)))}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 9,
                borderRadius: 20,
                borderWidth: 1.5,
                borderColor: on ? t.colors.primary : t.colors.border,
                backgroundColor: on ? t.colors.primarySoft : t.colors.card,
                opacity: disabled ? 0.6 : 1,
              }}
            >
              <Text
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
                style={{ fontSize: 13, fontWeight: '600', color: on ? t.colors.onPrimarySoft : t.colors.muted, fontFamily: t.fonts.button }}
              >
                {m === 'all'
                  ? tx(t, l('Tüm görevler', 'All tasks'))
                  : tx(t, l(`Favorilerimiz (${favTasks.length})`, `Our favorites (${favTasks.length})`))}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Muted style={{ fontSize: 12, textAlign: 'center' }}>
        {favHint && !canFav
          ? l(
              'Görevlerdeki kalbe dokunarak favori ekleyin; 2 favoriden sonra favori çarkı açılır.',
              'Tap the heart on tasks to add favorites; the favorites wheel opens after 2.',
            )
          : doneToday
            ? l('Bugünün bonus puanını aldınız; yine de çevirebilirsiniz.', "You've earned today's bonus points; you can still spin.")
            : l(
                'Günde bir kez puan kazandırır; çıkan görev ikinizin ekranına da gelir.',
                'Earns points once a day; the task shows on both screens.',
              )}
      </Muted>

      {task && shown && (
        <Card style={{ gap: 10 }}>
          <Muted style={{ fontSize: 12 }}>
            {shown.by === uid
              ? l('Sen çevirdin · ikinizde de bu görev görünüyor', 'You spun · this task shows for both of you')
              : l(`${partnerName} çevirdi · ikinizde de bu görev görünüyor`, `${partnerName} spun · this task shows for both of you`)}
          </Muted>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pill>{t.copy.surpriseLabel}</Pill>
            <Muted style={{ fontSize: 12, flex: 1 }}>{tx(t, categoryLabel(task.category, t.lang))}</Muted>
            <Pressable
              onPress={() => toggleFavorite(coupleId, task.id, !isFav).catch(() => {})}
              hitSlop={10}
              accessibilityLabel={l('Favori', 'Favorite')}
            >
              <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={24} color={t.colors.primary} />
            </Pressable>
          </View>
          <Display>{taskTitle(task, t.lang)}</Display>
          {!ANSWER_TASKS.has(task.id) ? (
            <DecideBox spin={live ?? shown} uid={uid} partnerName={partnerName} onDecide={decide} busy={busy} />
          ) : (
            <Answers
              key={shown.spinId}
              spin={live ?? shown}
              uid={uid}
              partnerName={partnerName}
              myName={profile?.name ?? l('Sen', 'You')}
              doneToday={doneToday}
              onSend={sendAnswer}
              busy={busy}
            />
          )}
        </Card>
      )}
    </View>
  );
}

// Bonus görev cevapları: kendi cevabını yazmadan partnerinkini göremezsin.
function Answers({
  spin,
  uid,
  myName,
  partnerName,
  doneToday,
  onSend,
  busy,
}: {
  spin: WheelSpin;
  uid: string;
  myName: string;
  partnerName: string;
  doneToday: boolean;
  onSend: (text: string) => void;
  busy: boolean;
}) {
  const t = useTheme();
  const l = useL();
  const [text, setText] = useState('');
  const answers = spin.answers ?? {};
  const mine = answers[uid];
  const theirs = Object.entries(answers).find(([k]) => k !== uid)?.[1];

  const bubble = (name: string, body: string) => (
    <View
      style={{
        backgroundColor: t.colors.primarySoft,
        borderRadius: 14,
        padding: 12,
        gap: 4,
      }}
    >
      <Text
        maxFontSizeMultiplier={1.25}
        style={{
          fontSize: 12,
          fontWeight: '600',
          color: t.colors.muted,
          fontFamily: t.fonts.button,
        }}
      >
        {name}
      </Text>
      <Text
        maxFontSizeMultiplier={1.25}
        style={{
          fontSize: 21,
          lineHeight: 25,
          color: t.colors.text,
          fontFamily: handFont,
        }}
      >
        {body}
      </Text>
    </View>
  );

  if (mine && theirs) {
    return (
      <View style={{ gap: 8 }}>
        {bubble(myName, mine.text)}
        {bubble(partnerName, theirs.text)}
        <Muted style={{ fontSize: 13 }}>
          {doneToday
            ? l('İkiniz de cevapladınız, bugünün bonusu tamam 🎉', "You both answered, today's bonus is done 🎉")
            : l('İkiniz de cevapladınız 🎉', 'You both answered 🎉')}
        </Muted>
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      {mine ? (
        bubble(myName, mine.text)
      ) : (
        <>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={l('Cevabını ya da nasıl geçtiğini yaz…', 'Write your answer or how it went…')}
            placeholderTextColor={t.colors.muted}
            multiline
            maxLength={500}
            style={{
              minHeight: 70,
              backgroundColor: t.colors.bg,
              borderWidth: 1,
              borderColor: t.colors.border,
              borderRadius: 14,
              padding: 12,
              fontSize: 20,
              color: t.colors.text,
              fontFamily: handFont,
              textAlignVertical: 'top',
            }}
          />
          <Button
            label={
              doneToday
                ? l('Cevabımı gönder', 'Send my answer')
                : l(`Cevabımı gönder · +${BONUS_POINTS} puan`, `Send my answer · +${BONUS_POINTS} points`)
            }
            onPress={() => onSend(text)}
            busy={busy}
          />
        </>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name={theirs ? 'lock-closed' : 'time-outline'} size={14} color={t.colors.muted} />
        <Muted style={{ fontSize: 12, flex: 1 }}>
          {theirs
            ? l(`${partnerName} cevapladı. Görmek için sen de yaz.`, `${partnerName} answered. Write yours to see it.`)
            : mine
              ? l(
                  `${partnerName}'in cevabı bekleniyor. O da yazınca ikiniz de görürsünüz.`,
                  `Waiting for ${partnerName}'s answer. Once they write, you'll both see them.`,
                )
              : l(
                  `${partnerName} da cevap yazacak; ikiniz de yazınca cevaplar açılır.`,
                  `${partnerName} will answer too; the answers open once you've both written.`,
                )}
        </Muted>
      </View>
    </View>
  );
}

// Yapılacak bonus görev: cevap yazılmaz. Kabul edilirse ana sayfadaki görevlere eklenir,
// yapınca orada "Tamamladım" denir.
function DecideBox({
  spin,
  uid,
  partnerName,
  onDecide,
  busy,
}: {
  spin: WheelSpin;
  uid: string;
  partnerName: string;
  onDecide: (accept: boolean) => void;
  busy: boolean;
}) {
  const t = useTheme();
  const l = useL();
  if (spin.decision === 'accepted') {
    return (
      <View style={{ gap: 8 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: t.colors.primarySoft,
            borderRadius: 14,
            padding: 12,
          }}
        >
          <Ionicons name="checkmark-circle" size={22} color="#4FA37E" />
          <Text maxFontSizeMultiplier={1.25} style={{ flex: 1, color: t.colors.text, fontFamily: t.fonts.body }}>
            {spin.decidedBy === uid ? l('Kabul ettin', 'You accepted') : l(`${partnerName} kabul etti`, `${partnerName} accepted`)}
            {l(
              '. Görev ana sayfadaki görevlerinize eklendi; yapınca orada "Tamamladım" deyin.',
              '. The task was added to your tasks on the home screen; tap "Done" there when you finish.',
            )}
          </Text>
        </View>
        <Button label={l('Ana sayfaya dön', 'Back to home')} variant="secondary" onPress={() => router.back()} />
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label={l('Kabul et', 'Accept')} onPress={() => onDecide(true)} busy={busy} style={{ flex: 1 }} />
        <Button label={l('Reddet', 'Decline')} variant="secondary" onPress={() => onDecide(false)} style={{ flex: 1 }} />
      </View>
      <Muted style={{ fontSize: 12 }}>
        {l(
          'Reddedersen çark yeniden döner. Kabul edilen görev ikinizin görev listesine eklenir.',
          'If you decline, the wheel spins again. An accepted task is added to both of your task lists.',
        )}
      </Muted>
    </View>
  );
}
