import { useAutoUpdate } from '../lib/autoUpdate';
import { Baloo2_500Medium, Baloo2_700Bold, Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2';
import { Caveat_500Medium, Caveat_700Bold, useFonts } from '@expo-google-fonts/caveat';
import { Oswald_400Regular, Oswald_500Medium } from '@expo-google-fonts/oswald';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { LogBox, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CrashScreen } from '../components/CrashScreen';
import { Loading, Muted, Title } from '../components/ui';
import { DEMO_COUPLE } from '../lib/demoPersona';
import { APP_MAX, WIDE_FROM } from '../lib/layout';
import { useMaintenance } from '../lib/maintenance';
import { LangProvider } from '../lib/i18n';
import { OnboardingProvider } from '../lib/onboarding';
import { SessionProvider, useSession } from '../lib/session';
import { useTheme } from '../lib/useTheme';

// Firestore bağlantı kopunca "Could not reach Cloud Firestore backend" diye uyarır ve çevrimdışı sürer;
// geliştirme modunda bu uyarı kırmızı tam ekran hata gibi açılıyordu. Hata değil, gizlenir; uygulama bağlanınca devam eder.
LogBox.ignoreLogs([/Could not reach Cloud Firestore backend/, /operate in offline mode/]);

// Hesap yokken ilk ekran her zaman hoş geldin; aksi halde çıkış sonrası grup içindeki başka bir ekran (test) açılabiliyordu.
export const unstable_settings = { anchor: 'welcome' };

// Herhangi bir ekranda beklenmedik hata olursa beyaz ekran yerine bu gösterilir (expo-router sözleşmesi).
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return <CrashScreen error={error} retry={retry} />;
}

// Bakım ekranı: panelden bakım modu açıkken herkes bunu görür (kurucu çift hariç).
function Maintenance({ message }: { message?: string }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 }}>
      <Title>Kısa bir bakım arası</Title>
      <Muted style={{ textAlign: 'center', fontSize: 16 }}>
        {message?.trim() ||
          'bir iz’i sizin için daha iyi hale getiriyoruz. Anılarınız ve çiftliğiniz güvende; kısa süre sonra yeniden buradayız.'}
      </Muted>
    </View>
  );
}

function RootNavigator() {
  const session = useSession();
  const theme = useTheme();
  useAutoUpdate();
  const maint = useMaintenance(session.user?.uid);
  const wide = useWindowDimensions().width >= WIDE_FROM; // iPad: içerik ortada, telefon genişliğinde

  // İlk açılışta yükleme ekranı gösterilir. Sonraki geçişlerde (kayıt, giriş, eşleşme)
  // ekranlar kaldırılmaz; veriler gelene kadar son bilinen durum kullanılır.
  const stable = useRef<{ user: typeof session.user; couple: typeof session.couple; profile: typeof session.profile } | null>(null);
  if (!session.loading) stable.current = { user: session.user, couple: session.couple, profile: session.profile };
  if (!stable.current) return <Loading />;

  const { user, couple, profile } = stable.current;
  const ready = !!profile?.onboarded;
  if (user && maint.maintenance && couple?.id !== DEMO_COUPLE) return <Maintenance message={maint.message} />;

  // Hesap yok → hoş geldin + sevgi dili testi + kayıt
  // Hesap var, tanışma bitmedi → ilgi alanları
  // Partner yok → eşleşme, hepsi tamam → uygulama
  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: theme.colors.bg, alignItems: wide ? 'center' : 'stretch' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: wide ? APP_MAX : undefined }}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.bg } }}>
            <Stack.Protected guard={!user}>
              <Stack.Screen name="welcome" />
              <Stack.Screen name="quiz" />
              <Stack.Screen name="result" />
              <Stack.Screen name="login" />
            </Stack.Protected>
            <Stack.Protected guard={!!user && !ready}>
              <Stack.Screen name="setup" />
            </Stack.Protected>
            <Stack.Protected guard={!!user && ready && !couple}>
              <Stack.Screen name="pair" />
            </Stack.Protected>
            <Stack.Protected guard={!!user && ready && !!couple}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="game/[id]" options={{ gestureEnabled: false }} />
              <Stack.Screen name="archive" />
              <Stack.Screen name="album-builder" />
              <Stack.Screen name="orders" />
              <Stack.Screen name="wheel" />
              {/* Dünya ekranlarında parmakla gezinme var; kenardan kaydırma geri gitmesin. Geri düğmesi ekranda. */}
              <Stack.Screen name="garden" options={{ gestureEnabled: false }} />
              <Stack.Screen name="visit/[id]" options={{ gestureEnabled: false }} />
              <Stack.Screen name="dreams" />
              <Stack.Screen name="dream/sea" options={{ gestureEnabled: false }} />
              <Stack.Screen name="dream/house" options={{ gestureEnabled: false }} />
              <Stack.Screen name="dream/book" />
              <Stack.Screen name="plus" options={{ presentation: 'modal' }} />
              <Stack.Screen name="trip/new" />
              <Stack.Screen name="trip/[id]" />
              <Stack.Screen name="perks/index" />
              <Stack.Screen name="perks/[id]" />
              <Stack.Screen name="perks/scan" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="camera" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
            </Stack.Protected>
            {/* Karakter tasarımı partner beklerken de açılabilir. Sona yazılır ki açılış ekranı olmasın. */}
            <Stack.Protected guard={!!user && ready}>
              <Stack.Screen name="avatar" options={{ presentation: 'modal' }} />
            </Stack.Protected>
          </Stack>
        </View>
      </View>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Caveat_500Medium,
    Caveat_700Bold,
    Oswald_400Regular,
    Oswald_500Medium,
    Baloo2_500Medium,
    Baloo2_700Bold,
    Baloo2_800ExtraBold,
  });
  if (!fontsLoaded) return <Loading />;

  return (
    <SafeAreaProvider>
      <OnboardingProvider>
        <SessionProvider>
          <LangProvider>
            <RootNavigator />
          </LangProvider>
        </SessionProvider>
      </OnboardingProvider>
    </SafeAreaProvider>
  );
}
