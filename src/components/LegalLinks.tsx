import { Linking, Pressable, Text, View } from 'react-native';
import { useL } from '../lib/i18n';
import { useTheme } from '../lib/useTheme';

// Gizlilik politikası, kullanım koşulları ve destek sayfası (web/destek.html).
// Sayfa yayınlanınca adresi buraya yazılır; boşken bağlantılar hiç görünmez (ölü bağlantı gösterilmez).
export const LEGAL_URL = 'https://usdaily-bece0.web.app/destek.html';

export function LegalLinks({ center }: { center?: boolean }) {
  const t = useTheme();
  const l = useL();
  if (!LEGAL_URL) return null;
  const items: [string, string][] = [
    [l('Gizlilik Politikası', 'Privacy Policy'), '#gizlilik'],
    [l('Kullanım Koşulları', 'Terms of Use'), '#kosullar'],
    [l('Destek', 'Support'), '#destek'],
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: center ? 'center' : 'flex-start', columnGap: 16, rowGap: 2 }}>
      {items.map(([label, hash]) => (
        <Pressable
          key={hash}
          onPress={() => Linking.openURL(LEGAL_URL + hash).catch(() => {})}
          accessibilityRole="link"
          hitSlop={6}
          style={{ minHeight: 36, justifyContent: 'center' }}
        >
          <Text
            maxFontSizeMultiplier={1.25}
            style={{ color: t.colors.muted, fontSize: 13, textDecorationLine: 'underline', fontFamily: t.fonts.body }}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
