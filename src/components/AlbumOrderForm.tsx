/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AlbumOptions } from '../lib/albumLayout';
import { useL } from '../lib/i18n';
import { createOrder, tl, type Price } from '../lib/orders';
import { useSession } from '../lib/session';
import { useTheme } from '../lib/useTheme';
import { Button, Card, ErrorText, Input, Muted, T, Title } from './ui';

// Albüm sipariş formu: teslimat bilgisi ve tutar özeti. Ödeme şimdilik uygulama dışında alınır.
export function AlbumOrderForm(props: {
  visible: boolean;
  onClose: () => void;
  onDone: (orderId: string) => void;
  opts: AlbumOptions;
  pageCount: number;
  price: Price;
  plusPct: number;
}) {
  const { visible, onClose, opts, pageCount, price } = props;
  const t = useTheme();
  const l = useL();
  const { user, couple, profile, partnerName, partnerId, partnerProfile } = useSession();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (!user || !couple || busy) return;
    if (name.trim().length < 5 || !name.trim().includes(' '))
      return setError(l('Teslim alacak kişinin adını ve soyadını yazın.', "Enter the recipient's first and last name."));
    if (phone.replace(/\D/g, '').length < 10)
      return setError(l('Kargo için ulaşılabilecek bir telefon numarası yazın.', 'Enter a phone number the courier can reach.'));
    if (address.trim().length < 10)
      return setError(l('Açık adresi yazın (mahalle, sokak, kapı no).', 'Enter the full address (neighborhood, street, number).'));
    if (city.trim().length < 3) return setError(l('İlçe ve ili yazın.', 'Enter the district and city.'));
    setBusy(true);
    setError('');
    try {
      const people = [
        { uid: user.uid, name: profile?.name ?? '', avatar: profile?.avatar },
        { uid: partnerId ?? '', name: partnerName, avatar: partnerProfile?.avatar },
      ];
      const id = await createOrder(couple.id, user.uid, people, opts, pageCount, price, {
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
      });
      props.onDone(id);
    } catch {
      setError(
        l(
          'Sipariş gönderilemedi; bağlantıyı kontrol edip tekrar deneyin.',
          "Couldn't send the order; check your connection and try again.",
        ),
      );
      setBusy(false);
    }
  }

  const line = (label: string, value: string, opt: { bold?: boolean; color?: string } = {}) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <T style={{ fontWeight: opt.bold ? '700' : '400', color: opt.color ?? t.colors.text }}>{label}</T>
      <T style={{ fontWeight: opt.bold ? '700' : '400', color: opt.color ?? t.colors.text }}>{value}</T>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.bg }} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel={l('Kapat', 'Close')} style={{ alignSelf: 'flex-end' }}>
            <Ionicons name="close" size={28} color={t.colors.text} />
          </Pressable>
          <Title>{l('Albümü bastır', 'Print the album')}</Title>
          <Muted>{`${opts.size === '21x21' ? '21×21 cm' : opts.size} · ${pageCount} ${l('sayfa. Albüm, önizlemede gördüğünüz haliyle basılır.', 'pages. The album is printed exactly as you see it in the preview.')}`}</Muted>

          <T style={{ fontWeight: '600', marginTop: 4 }}>{l('Teslimat', 'Delivery')}</T>
          <Input value={name} onChangeText={setName} placeholder={l('Ad soyad', 'Full name')} autoCapitalize="words" maxLength={60} />
          <Input value={phone} onChangeText={setPhone} placeholder={l('Telefon', 'Phone')} keyboardType="phone-pad" maxLength={20} />
          <Input
            value={address}
            onChangeText={setAddress}
            placeholder={l('Adres (mahalle, sokak, kapı no)', 'Address (neighborhood, street, number)')}
            multiline
            maxLength={240}
            style={{ minHeight: 76, textAlignVertical: 'top' }}
          />
          <Input value={city} onChangeText={setCity} placeholder={l('İlçe, il', 'District, city')} autoCapitalize="words" maxLength={60} />

          <Card style={{ gap: 6 }}>
            {line(`${l('Albüm', 'Album')} · ${pageCount} ${l('sayfa', 'pages')}`, tl(price.album))}
            {price.discount > 0 &&
              line(l(`Plus indirimi %${props.plusPct}`, `Plus discount ${props.plusPct}%`), `−${tl(price.discount)}`, {
                color: t.colors.success,
              })}
            {line(l('Kargo', 'Shipping'), price.shipping ? tl(price.shipping) : l('Ücretsiz', 'Free'))}
            <View style={{ height: 1, backgroundColor: t.colors.border, marginVertical: 2 }} />
            {line(l('Toplam', 'Total'), tl(price.total), { bold: true })}
          </Card>
          <Muted>
            {l(
              'Ödeme şimdilik uygulama dışında alınır: siparişinizi gönderince ödeme için sizinle iletişime geçeriz; ödeme alınınca albüm baskıya girer. Adres ve telefonunuz yalnızca bu siparişin teslimatı için kullanılır.',
              "For now, payment is taken outside the app: once you send your order we'll contact you about payment, and the album goes to print when it's received. Your address and phone are used only to deliver this order.",
            )}
          </Muted>
          <ErrorText>{error}</ErrorText>
          <Button label={`${l('Siparişi gönder', 'Send order')} · ${tl(price.total)}`} onPress={send} busy={busy} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
