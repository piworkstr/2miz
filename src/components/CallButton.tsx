/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Alert, Linking, Pressable } from 'react-native';
import { db } from '../lib/firebase';
import { useL } from '../lib/i18n';
import { useSession } from '../lib/session';

// Partneri telefonla arar (oyun sırasında konuşmak için). Numara partnerin profilinden gelir; yalnızca partner görür.
// Kullanılıyor mu diye her dokunuş "olay" olarak kaydedilir (kurucu çift Biz sekmesinde sayısını görür); numara kaydedilmez.
export function CallButton({ where, color, size = 22 }: { where: string; color: string; size?: number }) {
  const { user, couple, profile, partnerProfile, partnerName } = useSession();
  const l = useL();
  if (!user || !couple) return null;
  const phone = partnerProfile?.phone?.replace(/[^0-9+]/g, '') ?? '';

  const press = () => {
    addDoc(collection(db, 'feedback'), {
      by: user.uid,
      name: profile?.name ?? '',
      coupleId: couple.id,
      kind: 'olay',
      text: `arama:${where}:${phone ? 'arandi' : 'numara-yok'}`,
      device: '',
      version: Constants.expoConfig?.version ?? '?',
      status: 'yapildi',
      createdAt: serverTimestamp(),
    }).catch(() => {});
    if (!phone) {
      Alert.alert(
        l('Numara yok', 'No number'),
        l(
          `${partnerName} telefon numarasını eklememiş. Biz sekmesi → profil kartı → Düzenle’den ekleyince buradan arayabilirsin.`,
          `${partnerName} hasn't added a phone number. Once it's added from the Us tab → profile card → Edit, you can call from here.`,
        ),
      );
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() =>
      Alert.alert(l('Aranamadı', "Couldn't call"), l('Bu cihazdan arama başlatılamadı.', "A call couldn't be started from this device.")),
    );
  };

  return (
    <Pressable
      onPress={press}
      hitSlop={10}
      accessibilityLabel={l(`${partnerName}'i ara`, `Call ${partnerName}`)}
      style={{ opacity: phone ? 1 : 0.55 }}
    >
      <Ionicons name="call-outline" size={size} color={color} />
    </Pressable>
  );
}
