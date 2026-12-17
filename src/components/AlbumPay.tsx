/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { doc, onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { db } from '../lib/firebase';
import { useL } from '../lib/i18n';
import { startAlbumPay } from '../lib/pay';
import { useTheme } from '../lib/useTheme';
import { Button, Muted, T, Title } from './ui';

// Kartla ödeme: iyzico'nun ödeme sayfası uygulamanın içinde açılır. Sipariş "ödendi" olunca (sunucu yazar) kendiliğinden kapanır.
export function AlbumPay(props: { coupleId: string; orderId: string | null; onClose: () => void; onPaid: () => void }) {
  const { coupleId, orderId, onClose, onPaid } = props;
  const t = useTheme();
  const l = useL();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [paid, setPaid] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!orderId) return;
    let alive = true;
    setUrl('');
    setError('');
    setPaid(false);
    startAlbumPay(coupleId, orderId)
      .then((u) => alive && setUrl(u))
      .catch(
        (e: { message?: string }) =>
          alive &&
          setError(
            e?.message && !/internal|no-url/i.test(e.message)
              ? e.message
              : l(
                  'Ödeme sayfası açılamadı. Bağlantını kontrol edip yeniden dene.',
                  "Couldn't open the payment page. Check your connection and try again.",
                ),
          ),
      );
    const off = onSnapshot(doc(db, 'couples', coupleId, 'albumOrders', orderId), (s) => {
      const st = s.data()?.status;
      if (alive && st && st !== 'odeme' && st !== 'talep' && st !== 'iptal') setPaid(true);
    });
    return () => {
      alive = false;
      off();
    };
  }, [coupleId, orderId, tries]);

  return (
    <Modal visible={!!orderId} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.bg }} edges={['top', 'bottom']}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 10 }}>
          <Ionicons name="lock-closed" size={18} color={t.colors.muted} />
          <T style={{ flex: 1, fontWeight: '600' }}>{l('Güvenli ödeme', 'Secure payment')} · iyzico</T>
          <Pressable onPress={paid ? onPaid : onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel={l('Kapat', 'Close')}>
            <Ionicons name="close" size={28} color={t.colors.text} />
          </Pressable>
        </View>
        {paid ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 }}>
            <Ionicons name="checkmark-circle" size={64} color={t.colors.success} />
            <Title>{l('Ödeme alındı', 'Payment received')}</Title>
            <Muted style={{ textAlign: 'center' }}>
              {l(
                'Albümünüz baskı sırasına alındı. Durumunu Siparişlerim’den izleyebilirsiniz.',
                'Your album is in the print queue. You can follow it under My orders.',
              )}
            </Muted>
            <Button label={l('Tamam', 'OK')} onPress={onPaid} />
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 }}>
            <Ionicons name="alert-circle-outline" size={56} color={t.colors.muted} />
            <T style={{ textAlign: 'center' }}>{error}</T>
            <Muted style={{ textAlign: 'center' }}>
              {l(
                'Siparişiniz kayıtlı; ödemeyi Siparişlerim’den de tamamlayabilirsiniz.',
                'Your order is saved; you can also complete payment under My orders.',
              )}
            </Muted>
            <Button label={l('Yeniden dene', 'Try again')} onPress={() => setTries((n) => n + 1)} />
          </View>
        ) : !url ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <ActivityIndicator color={t.colors.primary} />
            <Muted>{l('Ödeme sayfası hazırlanıyor…', 'Preparing the payment page…')}</Muted>
          </View>
        ) : (
          <WebView
            source={{ uri: url }}
            style={{ flex: 1 }}
            startInLoadingState
            // Banka doğrulama (3D Secure) sayfaları yeni pencere açmak isteyebilir; aynı görünümde kalsın.
            setSupportMultipleWindows={false}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}
