/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { notifyPartner } from '../lib/push';
import {
  abandonGame,
  acceptInvite,
  gameInfo,
  GAMES,
  partnerJoined,
  sendInvite,
  turnOf,
  useActiveTurnGame,
  useMyOpenInvite,
  type GameType,
} from '../lib/games';
import { useL, useLang } from '../lib/i18n';
import { countGame, FREE, gamesToday, openPlus, usePlus } from '../lib/plus';
import { useSession } from '../lib/session';
import { tx } from '../lib/theme';
import { useTheme } from '../lib/useTheme';
import { Button, Card, ErrorText, Muted, T } from './ui';

type IconName = ComponentProps<typeof Ionicons>['name'];

// "Canım sıkıldı": partnere canlı oyun daveti gönderir.
// page: kendi sayfasında (/games) açıldı; oyun listesi hemen görünür, "Vazgeç" yoktur.
export function BoredCard({ page }: { page?: boolean } = {}) {
  const t = useTheme();
  const l = useL();
  const { lang } = useLang();
  const { user, couple, partnerId, partnerName, profile, partnerProfile } = useSession();
  const g = (type: GameType) => gameInfo(type, lang);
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
      // Bildirim partnerin dilinde yazılır.
      const en = partnerProfile?.lang === 'en';
      const who = profile?.name ?? (en ? 'Your partner' : 'Partnerin');
      notifyPartner(
        partnerId,
        en ? `${who} is playing ${gameInfo(type, 'en').name} 🎲` : `${who} ${GAMES[type].name} oynuyor 🎲`,
        en ? 'Join when you’re free; the game is waiting for you.' : 'Müsait olunca katıl; oyun seni bekliyor.',
        {
          type: 'game',
          url: '/',
        },
      );
      setChoosing(false);
      router.push({ pathname: '/game/[id]', params: { id } });
    } catch {
      setError(l('Davet gönderilemedi, tekrar dene.', 'Couldn’t send the invite, try again.'));
    } finally {
      setBusy(null);
    }
  }

  if (active && user && !choosing) {
    const mine = turnOf(active) === user.uid;
    const name = g(active.type).name;
    const solo = !partnerJoined(active);
    const iStarted = active.from === user.uid;
    return (
      <Card accent>
        <T style={{ fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button }}>
          {tx(t, mine ? l(`${name}: sıra sende`, `${name}: your turn`) : l(`${name} sürüyor`, `${name} in progress`))}
        </T>
        <Muted>
          {active.blocks ? l(`Ortak skorunuz ${active.blocks.score}. `, `Your shared score: ${active.blocks.score}. `) : ''}
          {solo
            ? iStarted
              ? l(`${partnerName} henüz katılmadı; yalnız oynuyorsun.`, `${partnerName} hasn’t joined yet; you’re playing solo.`)
              : l(`${partnerName} başlattı, seni bekliyor.`, `${partnerName} started it and is waiting for you.`)
            : mine
              ? l(`${partnerName} hamlesini yaptı.`, `${partnerName} made their move.`)
              : l(`${partnerName}'in hamlesi bekleniyor.`, `Waiting for ${partnerName}’s move.`)}
        </Muted>
        <Button
          label={solo && !iStarted ? l('Katıl', 'Join') : mine ? l('Hamleni yap', 'Make your move') : l('Oyuna bak', 'View game')}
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
            {l('Bu oyunu bırak, yenisini başlat', 'Drop this game, start a new one')}
          </Text>
        </Pressable>
      </Card>
    );
  }

  if (open) {
    return (
      <Card accent>
        <T style={{ fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button }}>
          {tx(t, l('Davetin bekliyor', 'Your invite is waiting'))}
        </T>
        <Muted>{l(`${partnerName}'e ${g(open.type).name} daveti gönderdin.`, `You invited ${partnerName} to ${g(open.type).name}.`)}</Muted>
        <Button
          label={l('Davete dön', 'Back to invite')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/game/[id]', params: { id: open.id } })}
        />
      </Card>
    );
  }

  return (
    <Card accent>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name="game-controller-outline" size={24} color={t.colors.primary} />
        <T style={{ flex: 1, fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button }}>{tx(t, l('Birlikte oyna', 'Play together'))}</T>
      </View>
      {choosing || page ? (
        <>
          <Muted>
            {l(
              `Hangi oyun? Hemen başlarsın; ${partnerName} müsait olunca katılır.`,
              `Which game? You start right away; ${partnerName} joins when free.`,
            )}
          </Muted>
          {(Object.keys(GAMES) as GameType[]).map((id) => (
            <Pressable
              key={id}
              onPress={() => invite(id)}
              disabled={!!busy}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: Math.min(t.radius.card, 14),
                borderWidth: 1.5,
                borderColor: pressed || busy === id ? t.colors.primary : t.colors.border,
                backgroundColor: pressed || busy === id ? t.colors.primarySoft : t.colors.card,
              })}
            >
              <Ionicons name={GAMES[id].icon as IconName} size={24} color={t.colors.primary} />
              <View style={{ flex: 1 }}>
                <Text
                  maxFontSizeMultiplier={1.25}
                  style={{ color: t.colors.text, fontWeight: '600', fontSize: 15, fontFamily: t.fonts.body }}
                >
                  {g(id).name}
                </Text>
                <Muted style={{ fontSize: 12 }}>{busy === id ? l('Davet gönderiliyor…', 'Sending invite…') : g(id).blurb}</Muted>
              </View>
            </Pressable>
          ))}
          <ErrorText>{error}</ErrorText>
          {!page && (
            <Pressable onPress={() => setChoosing(false)} style={{ alignItems: 'center', padding: 4 }}>
              <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.muted }}>
                {l('Vazgeç', 'Cancel')}
              </Text>
            </Pressable>
          )}
        </>
      ) : (
        <>
          <Muted>
            {l(
              `Hemen oynamaya başla; ${partnerName} müsait olunca oyuna katılır. Günün ilk oyunu ikinize de +10 puan kazandırır.`,
              `Start playing right away; ${partnerName} joins when free. The first game of the day earns you both +10 points.`,
            )}
          </Muted>
          <Button label={l('Oyun başlat', 'Start a game')} onPress={() => setChoosing(true)} />
        </>
      )}
    </Card>
  );
}
