/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { notifyPartner } from '../lib/push';
import {
  abandonGame,
  acceptInvite,
  GAMES,
  partnerJoined,
  sendInvite,
  turnOf,
  useActiveTurnGame,
  useMyOpenInvite,
  type GameType,
} from '../lib/games';
import { countGame, FREE, gamesToday, openPlus, usePlus } from '../lib/plus';
import { useSession } from '../lib/session';
import { tx } from '../lib/theme';
import { useTheme } from '../lib/useTheme';
import { Button, Card, ErrorText, Muted, T } from './ui';

type IconName = ComponentProps<typeof Ionicons>['name'];

// "Canım sıkıldı": partnere canlı oyun daveti gönderir.
// strip: ana ekrandaki görünür oyun şeridi (oyunlar yan yana, dokununca hemen başlar).
const TILE: Record<GameType, string> = { thisthat: '#3F78A8', knowme: '#8C6BC2', memory: '#B0703F', blocks: '#4FA37E', tavla: '#C2693A' };

export function BoredCard({ strip = false }: { strip?: boolean }) {
  const t = useTheme();
  const { user, couple, partnerId, partnerName, profile } = useSession();
  const open = useMyOpenInvite(couple?.id, user?.uid);
  const active = useActiveTurnGame(couple?.id);
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState<GameType | null>(null);
  const [error, setError] = useState('');
  const plus = usePlus();

  if (!user || !couple || !partnerId) return null;

  async function invite(type: GameType) {
    if (!user || !couple || !partnerId) return;
    if (!plus.active && gamesToday(couple) >= FREE.gamesPerDay) return openPlus('game');
    setError('');
    setBusy(type);
    try {
      const id = await sendInvite(couple.id, user.uid, partnerId, type);
      countGame(couple.id, couple).catch(() => {});
      notifyPartner(
        partnerId,
        `${profile?.name ?? 'Partnerin'} ${GAMES[type].name} oynuyor 🎲`,
        'Müsait olunca katıl; oyun seni bekliyor.',
        {
          type: 'game',
          url: '/',
        },
      );
      setChoosing(false);
      router.push({ pathname: '/game/[id]', params: { id } });
    } catch {
      setError('Davet gönderilemedi, tekrar dene.');
    } finally {
      setBusy(null);
    }
  }

  const wrap = (el: ReactNode) => (strip ? <View style={{ paddingHorizontal: 18 }}>{el}</View> : el);

  if (active && user && (strip || !choosing)) {
    const mine = turnOf(active) === user.uid;
    const name = GAMES[active.type].name;
    const solo = !partnerJoined(active);
    const iStarted = active.from === user.uid;
    return wrap(
      <Card accent>
        <T style={{ fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button }}>
          {tx(t, mine ? `${name}: sıra sende` : `${name} sürüyor`)}
        </T>
        <Muted>
          {active.blocks ? `Ortak skorunuz ${active.blocks.score}. ` : ''}
          {solo
            ? iStarted
              ? `${partnerName} henüz katılmadı; yalnız oynuyorsun.`
              : `${partnerName} başlattı, seni bekliyor.`
            : mine
              ? `${partnerName} hamlesini yaptı.`
              : `${partnerName}'in hamlesi bekleniyor.`}
        </Muted>
        <Button
          label={solo && !iStarted ? 'Katıl' : mine ? 'Hamleni yap' : 'Oyuna bak'}
          variant={mine || solo ? 'primary' : 'secondary'}
          onPress={async () => {
            if (solo && !iStarted) await acceptInvite(couple.id, active.id, user.uid).catch(() => {});
            router.push({ pathname: '/game/[id]', params: { id: active.id } });
          }}
        />
        <Pressable
          onPress={async () => {
            await abandonGame(couple.id, active.id).catch(() => {});
            setChoosing(true);
          }}
          style={{ alignItems: 'center', padding: 4 }}
        >
          <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.muted, fontSize: 13 }}>
            Bu oyunu bırak, yenisini başlat
          </Text>
        </Pressable>
      </Card>,
    );
  }

  if (open) {
    return wrap(
      <Card accent>
        <T style={{ fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button }}>{tx(t, 'Davetin bekliyor')}</T>
        <Muted>
          {partnerName}'e {GAMES[open.type].name} daveti gönderdin.
        </Muted>
        <Button label="Davete dön" variant="secondary" onPress={() => router.push({ pathname: '/game/[id]', params: { id: open.id } })} />
      </Card>,
    );
  }

  if (strip)
    return (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 18 }}>
          <T style={{ fontSize: 17, fontWeight: '700', fontFamily: t.fonts.button }}>{tx(t, 'Birlikte oyna')}</T>
          <Muted style={{ flex: 1, fontSize: 12 }}>{error || `Dokun, başla; ${partnerName} müsait olunca katılır`}</Muted>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerStyle={{ gap: 10, paddingHorizontal: 18 }}
        >
          {(Object.keys(GAMES) as GameType[]).map((g) => (
            <Pressable
              key={g}
              onPress={() => invite(g)}
              disabled={!!busy}
              accessibilityRole="button"
              accessibilityLabel={`${GAMES[g].name}, ${GAMES[g].blurb}`}
              style={({ pressed }) => ({
                width: 136,
                height: 124,
                borderRadius: 20,
                backgroundColor: TILE[g],
                padding: 12,
                justifyContent: 'space-between',
                opacity: pressed || busy === g ? 0.75 : busy ? 0.5 : 1,
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(255,255,255,0.22)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name={GAMES[g].icon.replace('-outline', '') as IconName} size={22} color="#fff" />
              </View>
              <View style={{ gap: 2 }}>
                <Text
                  maxFontSizeMultiplier={1.1}
                  numberOfLines={2}
                  style={{ color: '#fff', fontSize: 14.5, fontWeight: '800', lineHeight: 18 }}
                >
                  {GAMES[g].name}
                </Text>
                <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11 }}>
                  {busy === g ? 'Başlatılıyor…' : GAMES[g].blurb.split(' · ')[0]}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );

  return (
    <Card accent>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name="game-controller-outline" size={24} color={t.colors.primary} />
        <T style={{ flex: 1, fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button }}>{tx(t, 'Birlikte oyna')}</T>
      </View>
      {choosing ? (
        <>
          <Muted>Hangi oyun? Hemen başlarsın; {partnerName} müsait olunca katılır.</Muted>
          {(Object.keys(GAMES) as GameType[]).map((g) => (
            <Pressable
              key={g}
              onPress={() => invite(g)}
              disabled={!!busy}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: Math.min(t.radius.card, 14),
                borderWidth: 1.5,
                borderColor: pressed || busy === g ? t.colors.primary : t.colors.border,
                backgroundColor: pressed || busy === g ? t.colors.primarySoft : t.colors.card,
              })}
            >
              <Ionicons name={GAMES[g].icon as IconName} size={24} color={t.colors.primary} />
              <View style={{ flex: 1 }}>
                <Text
                  maxFontSizeMultiplier={1.25}
                  style={{ color: t.colors.text, fontWeight: '600', fontSize: 15, fontFamily: t.fonts.body }}
                >
                  {GAMES[g].name}
                </Text>
                <Muted style={{ fontSize: 12 }}>{busy === g ? 'Davet gönderiliyor…' : GAMES[g].blurb}</Muted>
              </View>
            </Pressable>
          ))}
          <ErrorText>{error}</ErrorText>
          <Pressable onPress={() => setChoosing(false)} style={{ alignItems: 'center', padding: 4 }}>
            <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.muted }}>
              Vazgeç
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <Muted>Hemen oynamaya başla; {partnerName} müsait olunca oyuna katılır. Günün ilk oyunu ikinize de +10 puan kazandırır.</Muted>
          <Button label="Oyun başlat" onPress={() => setChoosing(true)} />
        </>
      )}
    </Card>
  );
}
