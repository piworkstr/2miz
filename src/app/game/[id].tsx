import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { Blocks } from '../../components/games/Blocks';
import { Amiral } from '../../components/games/Amiral';
import { Tavla } from '../../components/games/Tavla';
import { KnowMe } from '../../components/games/KnowMe';
import { Memory } from '../../components/games/Memory';
import { ThisThat } from '../../components/games/ThisThat';
import { CallButton } from '../../components/CallButton';
import { Avatar } from '../../components/Avatar';
import { SceneScreen } from '../../components/SceneScreen';
import { Button, Card, Loading, Muted, Screen } from '../../components/ui';
import {
  abandonGame,
  knownGame,
  setLeftGame,
  acceptInvite,
  cancelInvite,
  gameInfo,
  gameOver,
  isExpired,
  partnerJoined,
  useGame,
  type Game,
  type GameProps,
} from '../../lib/games';
import { useL, useLang } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { useTheme } from '../../lib/useTheme';

export default function GameScreen() {
  const t = useTheme();
  const l = useL();
  const { lang } = useLang();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, couple, partnerId, partnerName, profile, partnerProfile } = useSession();
  const game = useGame(couple?.id, id);
  const [asking, setAsking] = useState(false);

  // Oyunu açmak katılmak demektir: partnerin başlattığı oyuna girince sıra bana da gelmeye başlar.
  useEffect(() => {
    if (!game || !user || !couple) return;
    if (user.uid === game.to && !partnerJoined(game) && !gameOver(game)) acceptInvite(couple.id, game.id, user.uid).catch(() => {});
  }, [game?.id, game?.joined?.[user?.uid ?? ''], user?.uid, couple?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Süren oyunun ekranından çıkılırsa ana ekranlarda "Oyuna dön" düğmesi görünür; ekrana girilince kalkar.
  const live = !!game && game.status === 'playing' && !gameOver(game);
  const liveRef = useRef(live);
  liveRef.current = live;
  useEffect(() => {
    setLeftGame(null);
    return () => setLeftGame(liveRef.current ? id : null);
  }, [id]);

  if (game === undefined || !user || !couple || !partnerId) return <Loading />;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // Süren oyundan çıkarken sorulur: sonlandır (yenisi başlatılabilir) ya da sonra devam et.
  const exit = () => (game && game.status === 'playing' && !gameOver(game) ? setAsking(true) : close());
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={exit} hitSlop={12}>
        <Ionicons name="close" size={28} color={t.colors.text} />
      </Pressable>
      <Text
        maxFontSizeMultiplier={1.25}
        style={{ flex: 1, color: t.colors.text, fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button }}
      >
        {game ? gameInfo(game.type, lang).name : l('Oyun', 'Game')}
      </Text>
      {game && <CallButton where={game.type} color={t.colors.text} />}
    </View>
  );

  if (!game) {
    return (
      <Screen>
        {header}
        <Muted>{l('Bu oyun bulunamadı.', 'This game wasn’t found.')}</Muted>
        <Button label={l('Geri dön', 'Go back')} onPress={close} />
      </Screen>
    );
  }

  // Partner daha yeni bir sürümden, bu sürümün tanımadığı bir oyun başlatmış olabilir.
  if (!knownGame(game.type)) {
    return (
      <Screen>
        {header}
        <Muted>
          {l(
            'Bu oyun uygulamanın daha yeni bir sürümünde. Uygulamayı kapatıp açınca güncelleme yüklenir; sonra tekrar dene.',
            'This game is in a newer version of the app. Close and reopen the app to update, then try again.',
          )}
        </Muted>
        <Button label={l('Geri dön', 'Go back')} onPress={close} />
      </Screen>
    );
  }

  if (game.status === 'invited' || game.status === 'declined' || game.status === 'cancelled') {
    return (
      <Screen>
        {header}
        <Waiting game={game} coupleId={couple.id} partnerName={partnerName} onClose={close} />
      </Screen>
    );
  }

  const props: GameProps = {
    game,
    coupleId: couple.id,
    uid: user.uid,
    partnerId,
    partnerName,
    myName: profile?.name ?? l('Sen', 'You'),
    onExit: exit,
  };

  // Blok sürüklemeyle oynanır: kaydırma yok (ekran yukarı kaymasın); kendi kapat düğmesi var.
  const drag = game.type === 'blocks';
  // Partner henüz katılmadı: yalnız oynanıyor; katılınca sıra ona da geçer (Tavla'da o zamana dek bilgisayar).
  const solo = !partnerJoined(game) && !gameOver(game);
  const soloNote = solo && (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: t.colors.primarySoft,
        borderRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 8,
      }}
    >
      <Ionicons name="person-outline" size={16} color={t.colors.primary} />
      <Muted style={{ flex: 1, fontSize: 12 }}>
        {game.declined?.[partnerId]
          ? l(`${partnerName} şimdi müsait değil; yalnız devam ediyorsun.`, `${partnerName} isn’t free right now; you’re playing on alone.`)
          : l(
              `${partnerName}'e haber gitti; katılana kadar yalnız oynuyorsun${game.type === 'tavla' ? ', rakibin Usta' : ''}.`,
              `${partnerName} got a heads-up; you’re playing solo until they join${game.type === 'tavla' ? ', against the Master' : ''}.`,
            )}
      </Muted>
    </View>
  );
  const exitModal = (
    <Modal transparent animationType="fade" visible={asking} onRequestClose={() => setAsking(false)}>
      <Pressable
        onPress={() => setAsking(false)}
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: game.type === 'tavla' && !gameOver(game) ? 'center' : 'flex-end',
          padding: 16,
          paddingBottom: 34,
        }}
      >
        <Pressable
          style={[
            { backgroundColor: t.colors.card, borderRadius: Math.max(t.radius.card, 14), padding: 18, gap: 10 },
            // Tavla yatay oynanır: soru da yan dursun.
            game.type === 'tavla' && !gameOver(game) ? { width: 320, alignSelf: 'center', transform: [{ rotate: '90deg' }] } : null,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.25}
            style={{ color: t.colors.text, fontSize: 17, fontWeight: '600', fontFamily: t.fonts.button, textAlign: 'center' }}
          >
            {l('Oyundan çıkıyorsun', 'Leaving the game')}
          </Text>
          <Muted style={{ textAlign: 'center' }}>
            {l(
              'Oyun sonlandırılsın mı? Sonlandırırsan yeni bir oyun başlatabilirsin.',
              'End the game? If you end it, you can start a new one.',
            )}
          </Muted>
          <Button
            label={l('Sonra devam et', 'Continue later')}
            onPress={() => {
              setAsking(false);
              close();
            }}
          />
          <Button
            label={l('Oyunu sonlandır', 'End game')}
            variant="secondary"
            onPress={async () => {
              setAsking(false);
              await abandonGame(couple.id, game.id).catch(() => {});
              close();
            }}
          />
          <Pressable onPress={() => setAsking(false)} style={{ alignItems: 'center', padding: 6 }}>
            <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.muted }}>
              {l('Oyuna dön', 'Back to game')}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
  // Tavla yatay tam ekran oynanır (tahta kendi içinde döner); başlık ve çıkış düğmesi tahtanın yanında.
  if (game.type === 'tavla')
    return (
      <View style={{ flex: 1 }}>
        <Tavla {...props} />
        {exitModal}
      </View>
    );
  // Amiral Battı da kendi tam ekranını çizer (deniz temalı başlık, oyuncu paneli, ortada tahta).
  if (game.type === 'amiral')
    return (
      <View style={{ flex: 1 }}>
        <Amiral {...props} />
        {exitModal}
      </View>
    );
  // Soru ve kart oyunları: suluboya şerit, altında iki oyuncu ve durumları.
  if (!drag) {
    const their = gameOver(game)
      ? l('bitti', 'done')
      : game.declined?.[partnerId]
        ? l('şimdi müsait değil', 'not free right now')
        : solo
          ? l('haber gitti, bekleniyor', 'notified, waiting')
          : l('oyunda', 'playing');
    return (
      <>
        <SceneScreen
          scene={game.type === 'memory' ? 'ani' : 'oyun'}
          title={gameInfo(game.type, lang).name}
          left="close"
          onLeft={exit}
          right={<CallButton where={game.type} color="#fff" />}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              backgroundColor: t.colors.card,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: t.colors.border,
              paddingVertical: 6,
              paddingHorizontal: 8,
            }}
          >
            <Avatar p={profile} name={profile?.name ?? ''} size={40} showMood={false} />
            <View style={{ flex: 1 }}>
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ color: t.colors.text, fontWeight: '700', fontSize: 14 }}>
                {l('Sen', 'You')}
              </Text>
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ color: t.colors.primary, fontSize: 12 }}>
                {gameOver(game) ? l('bitti', 'done') : l('oyundasın', 'playing')}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ color: t.colors.text, fontWeight: '700', fontSize: 14 }}>
                {partnerName}
              </Text>
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ color: t.colors.muted, fontSize: 12 }}>
                {their}
              </Text>
            </View>
            <View style={{ opacity: solo ? 0.55 : 1 }}>
              <Avatar p={partnerProfile} name={partnerName} size={40} showMood={false} />
            </View>
          </View>
          {game.type === 'thisthat' && <ThisThat {...props} />}
          {game.type === 'knowme' && <KnowMe {...props} />}
          {game.type === 'memory' && <Memory {...props} />}
        </SceneScreen>
        {exitModal}
      </>
    );
  }
  return (
    <Screen scroll={!drag}>
      {game.type !== 'blocks' && header}
      {soloNote}
      {game.type === 'thisthat' && <ThisThat {...props} />}
      {game.type === 'knowme' && <KnowMe {...props} />}
      {game.type === 'memory' && <Memory {...props} />}
      {game.type === 'blocks' && <Blocks {...props} />}
      {exitModal}
    </Screen>
  );
}

function Waiting({ game, coupleId, partnerName, onClose }: { game: Game; coupleId: string; partnerName: string; onClose: () => void }) {
  const t = useTheme();
  const l = useL();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  const expired = isExpired(game) || game.status === 'cancelled';
  const icon: ComponentProps<typeof Ionicons>['name'] =
    game.status === 'declined' ? 'moon-outline' : expired ? 'time-outline' : 'paper-plane-outline';
  const left = Math.max(0, game.expiresAt - now);
  const mm = Math.floor(left / 60000);
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');

  return (
    <Card style={{ alignItems: 'center', paddingVertical: 32, gap: 14 }}>
      <Ionicons name={icon} size={40} color={t.colors.primary} />
      {game.status === 'declined' ? (
        <>
          <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: t.fonts.title, fontSize: 30, color: t.colors.text, textAlign: 'center' }}>
            {l('Şimdi olmaz', 'Not now')}
          </Text>
          <Muted style={{ textAlign: 'center' }}>
            {l(
              `${partnerName} şu an müsait değil. Biraz sonra tekrar davet edebilirsin.`,
              `${partnerName} isn’t free right now. You can invite them again a bit later.`,
            )}
          </Muted>
          <Button style={{ alignSelf: 'stretch' }} label={l('Tamam', 'OK')} onPress={onClose} />
        </>
      ) : expired ? (
        <>
          <Muted style={{ textAlign: 'center' }}>
            {game.status === 'cancelled'
              ? l(
                  'Bu oyun sonlandırıldı. Ana ekrandan yenisini başlatabilirsiniz.',
                  'This game was ended. You can start a new one from Home.',
                )
              : l('Davetin süresi doldu. Belki daha sonra?', 'The invite expired. Maybe later?')}
          </Muted>
          <Button style={{ alignSelf: 'stretch' }} label={l('Tamam', 'OK')} onPress={onClose} />
        </>
      ) : (
        <>
          <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: t.fonts.title, fontSize: 30, color: t.colors.text, textAlign: 'center' }}>
            {l(`${partnerName} bekleniyor`, `Waiting for ${partnerName}`)}
          </Text>
          <ActivityIndicator color={t.colors.primary} />
          <Muted style={{ textAlign: 'center' }}>
            {l(
              `Davet ${partnerName}'in ekranına düştü. Kabul edince oyun burada başlayacak. Kalan süre ${mm}:${ss}`,
              `The invite popped up on ${partnerName}’s screen. Once they accept, the game starts here. Time left ${mm}:${ss}`,
            )}
          </Muted>
          <Button
            style={{ alignSelf: 'stretch' }}
            variant="secondary"
            label={l('Daveti geri al', 'Cancel invite')}
            onPress={async () => {
              await cancelInvite(coupleId, game.id);
              onClose();
            }}
          />
        </>
      )}
    </Card>
  );
}
