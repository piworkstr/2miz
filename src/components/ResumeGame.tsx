import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAMES, gameInfo, leftGame, onLeftGame, setLeftGame, useActiveTurnGame } from '../lib/games';
import { useLang } from '../lib/i18n';
import { useSession } from '../lib/session';
import { useTheme } from '../lib/useTheme';

// "Oyuna dön": süren bir oyunun ekranından çıkılınca (ör. gelen mesaja bakmak için) ana ekranların üstünde görünen düğme.
// Oyun bitince, bırakılınca ya da çarpıya basılınca kaybolur. Yalnız bu oturumda çıkılan oyun için çıkar.
export function ResumeGame() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { lang } = useLang();
  const { couple } = useSession();
  const left = useSyncExternalStore(onLeftGame, leftGame);
  const active = useActiveTurnGame(left ? couple?.id : undefined);
  if (!left || !active || active.id !== left) return null;
  const en = lang === 'en';
  const name = en ? gameInfo(active.type, 'en').name : GAMES[active.type].name;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 4, alignItems: 'center', zIndex: 50 }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: t.colors.primary,
          borderRadius: 999,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }}
      >
        <Pressable
          onPress={() => router.push({ pathname: '/game/[id]', params: { id: active.id } })}
          accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingLeft: 16, paddingRight: 6 }}
        >
          <Ionicons name="game-controller" size={18} color="#fff" />
          <Text maxFontSizeMultiplier={1.2} style={{ color: '#fff', fontWeight: '700', fontSize: 14, fontFamily: t.fonts.body }}>
            {en ? `${name} is on · Back to game` : `${name} sürüyor · Oyuna dön`}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setLeftGame(null)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={en ? 'Hide' : 'Gizle'}
          style={{ width: 38, height: 40, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="close" size={18} color="rgba(255,255,255,0.85)" />
        </Pressable>
      </View>
    </View>
  );
}
