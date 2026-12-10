/** @jsxImportSource ../../lib/jsx */
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { DateInput, type DateParts } from '../../components/DateInput';
import { Button, ErrorText, Input, Muted, Screen, T, Title } from '../../components/ui';
import { useL } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { createTrip } from '../../lib/trips';

const empty: DateParts = { d: '', m: '', y: '' };

// Seyahat tarihleri geçmişte ya da devam ediyor olabilir; en fazla bir yıl ileri.
function key({ d, m, y }: DateParts): string | null {
  const day = Number(d);
  const month = Number(m);
  const year = Number(y);
  if (!day || !month || y.length !== 4) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  if (date.getTime() > Date.now() + 366 * 86400000 || year < 1950) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function NewTrip() {
  const { user, couple } = useSession();
  const l = useL();
  const [name, setName] = useState('');
  const [place, setPlace] = useState('');
  const [start, setStart] = useState<DateParts>(empty);
  const [end, setEnd] = useState<DateParts>(empty);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!user || !couple) return;
    const s = key(start);
    const e = key(end.d || end.m || end.y ? end : start);
    if (!name.trim()) return setError(l('Seyahate bir ad ver, örn. "Kaş tatili".', 'Give your trip a name, e.g. "Summer in Lisbon".'));
    if (!s) return setError(l('Başlangıç tarihini kontrol et.', 'Check the start date.'));
    if (!e) return setError(l('Bitiş tarihini kontrol et.', 'Check the end date.'));
    if (e < s) return setError(l('Bitiş tarihi başlangıçtan önce olamaz.', 'The end date can’t be before the start date.'));
    setBusy(true);
    try {
      const id = await createTrip(couple.id, user.uid, name, place, s, e);
      router.replace({ pathname: '/trip/[id]', params: { id } });
    } catch {
      setError(l('Kaydedilemedi, tekrar dene.', 'Couldn’t save, please try again.'));
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>{l('Yeni seyahat', 'New trip')}</Title>
      <Muted>
        {l(
          'Tatilde çektiğiniz fotoğrafları galeriden seçip bu seyahatin sayfasına ekleyeceksiniz.',
          'You’ll pick the photos you took on the trip from your gallery and add them to this trip’s page.',
        )}
      </Muted>
      <View style={{ gap: 8 }}>
        <T style={{ fontWeight: '600' }}>{l('Seyahatin adı', 'Trip name')}</T>
        <Input value={name} onChangeText={setName} placeholder={l('Kaş tatili', 'Summer in Lisbon')} maxLength={40} />
      </View>
      <View style={{ gap: 8 }}>
        <T style={{ fontWeight: '600' }}>{l('Nereye?', 'Where to?')}</T>
        <Input value={place} onChangeText={setPlace} placeholder={l('Kaş, Antalya', 'Lisbon, Portugal')} maxLength={40} />
      </View>
      <View style={{ gap: 8 }}>
        <T style={{ fontWeight: '600' }}>{l('Başlangıç', 'Start')}</T>
        <DateInput value={start} onChange={setStart} />
      </View>
      <View style={{ gap: 8 }}>
        <T style={{ fontWeight: '600' }}>{l('Bitiş', 'End')}</T>
        <DateInput value={end} onChange={setEnd} />
        <Muted style={{ fontSize: 12 }}>{l('Tek günlük bir gezi ise boş bırakabilirsin.', 'Leave it empty for a day trip.')}</Muted>
      </View>
      <ErrorText>{error}</ErrorText>
      <Button label={l('Seyahati oluştur', 'Create trip')} onPress={save} busy={busy} />
      <Button label={l('Vazgeç', 'Cancel')} variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}
