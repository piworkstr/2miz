/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { BoredCard } from '../components/BoredCard';
import { Screen } from '../components/ui';
import { useL } from '../lib/i18n';
import { useSession } from '../lib/session';
import { tx } from '../lib/theme';
import { useTheme } from '../lib/useTheme';

// Oyunlar kendi sayfasında (çark ve date gibi): ana sayfada aşağıda açılınca gözden kaçıyordu.
// Süren oyun varsa "sıra sende / oyuna bak" kartı, yoksa oyun listesi görünür.
export default function GamesScreen() {
  const t = useTheme();
  const l = useL();
  const { partnerName } = useSession();
  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Ionicons name="chevron-back" size={22} color={t.colors.text} />
        <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.text, fontSize: 15, fontFamily: t.fonts.body }}>
          {tx(t, l('Bugün', 'Today'))}
        </Text>
      </Pressable>
      <View>
        <Text maxFontSizeMultiplier={1.1} style={{ color: t.colors.text, fontFamily: t.fonts.title, fontSize: t.titleSize + 4 }}>
          {tx(t, l('Oyunlar', 'Games'))}
        </Text>
        <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.muted, fontSize: 14, fontFamily: t.fonts.body }}>
          {l(
            `Hemen başlarsın; ${partnerName} müsait olunca katılır. Günün ilk oyunu ikinize de +10 puan.`,
            `You start right away; ${partnerName} joins when free. The first game of the day earns you both +10 points.`,
          )}
        </Text>
      </View>
      <BoredCard page />
    </Screen>
  );
}
