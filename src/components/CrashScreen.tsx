import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { logCrash } from '../lib/crashLog';
import { useL } from '../lib/i18n';

// Beklenmedik bir hatada beyaz ekran yerine bu görünür. Tema ve oturum bilgisine bilerek dokunmaz:
// hata onlardan kaynaklanıyor olabilir; bu ekranın her koşulda açılması gerekir.
export function CrashScreen({ error, retry }: { error: Error; retry: () => void }) {
  // Dil bağlamı hata verse bile çökmez (sağlayıcı yoksa varsayılan Türkçe).
  const l = useL();
  const restart = () => Updates.reloadAsync().catch(() => retry());
  useEffect(() => logCrash(error, 'ekran'), [error]);
  return (
    <View style={{ flex: 1, backgroundColor: '#FFF8F3', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 }}>
      <Text style={{ fontSize: 44 }}>🩹</Text>
      <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 22, fontWeight: '700', color: '#2B1D22', textAlign: 'center' }}>
        {l('Bir sorun oldu', 'Something went wrong')}
      </Text>
      <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 16, lineHeight: 23, color: '#8A7479', textAlign: 'center' }}>
        {l(
          'Bu ekran açılırken beklenmedik bir hata çıktı. Anılarınız ve çiftliğiniz güvende; yeniden denemek çoğu zaman yeterli olur.',
          'Something unexpected happened while opening this screen. Your memories and your farm are safe; trying again usually does the trick.',
        )}
      </Text>
      <Pressable
        onPress={retry}
        accessibilityRole="button"
        style={{
          alignSelf: 'stretch',
          backgroundColor: '#E8516A',
          borderRadius: 26,
          paddingVertical: 15,
          alignItems: 'center',
          marginTop: 8,
        }}
      >
        <Text maxFontSizeMultiplier={1.25} style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '600' }}>
          {l('Yeniden dene', 'Try again')}
        </Text>
      </Pressable>
      <Pressable
        onPress={restart}
        accessibilityRole="button"
        style={{
          alignSelf: 'stretch',
          borderRadius: 26,
          paddingVertical: 14,
          alignItems: 'center',
          borderWidth: 1.5,
          borderColor: '#F0E2DC',
        }}
      >
        <Text maxFontSizeMultiplier={1.25} style={{ color: '#E8516A', fontSize: 16, fontWeight: '600' }}>
          {l('Uygulamayı yeniden başlat', 'Restart the app')}
        </Text>
      </Pressable>
      <Text
        maxFontSizeMultiplier={1.25}
        selectable
        numberOfLines={3}
        style={{ fontSize: 11, color: '#B9A8AC', textAlign: 'center', marginTop: 6 }}
      >
        {String(error?.message ?? error).slice(0, 220)}
      </Text>
    </View>
  );
}
