import { Image, Text, View, type ViewStyle } from 'react-native';
import { useL } from '../lib/i18n';
import { photoUri, type Photo } from '../lib/photos';

// Albüm her temada aynı "gerçek polaroid" görünümünde kalır; basılı albümle birebir olsun diye.
const PAPER = '#FFFFFF';
const INK = '#2B1D22';
const HAND = 'Caveat_500Medium';

type Props = {
  photo?: Pick<Photo, 'data'> & Partial<Pick<Photo, 'note'>>;
  name: string;
  tilt?: number;
  aspect?: number;
  style?: ViewStyle;
  noteHint?: string; // not boşken soluk yazılan ipucu (ör. kendi fotoğrafında "basılı tut, not ekle")
  empty?: string; // fotoğraf yokken çerçevede yazan el yazısı (varsayılan: henüz yok)
};

export function Polaroid({ photo, name, tilt = 0, aspect = 1, style, empty, noteHint }: Props) {
  const l = useL();
  return (
    <View
      style={[
        {
          backgroundColor: PAPER,
          padding: 8,
          paddingBottom: 10,
          borderWidth: 1,
          borderColor: '#E9DED8',
          transform: [{ rotate: `${tilt}deg` }],
          shadowColor: '#000',
          shadowOpacity: 0.12,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
          elevation: 3,
        },
        style,
      ]}
    >
      {photo ? (
        <Image source={{ uri: photoUri(photo) }} style={{ width: '100%', aspectRatio: aspect, backgroundColor: '#eee' }} />
      ) : (
        <View style={{ width: '100%', aspectRatio: aspect, backgroundColor: '#F3ECE8', alignItems: 'center', justifyContent: 'center' }}>
          <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: HAND, fontSize: 20, color: '#B9A9A3', textAlign: 'center' }}>
            {empty ?? l('henüz yok', 'not yet')}
          </Text>
        </View>
      )}
      <Text
        maxFontSizeMultiplier={1.25}
        style={{
          fontFamily: HAND,
          fontSize: photo && !photo.note && noteHint ? 16 : 21,
          lineHeight: 23,
          color: photo && !photo.note && noteHint ? '#B9A9A3' : INK,
          textAlign: 'center',
          marginTop: 8,
        }}
        numberOfLines={3}
      >
        {photo?.note || (photo && noteHint) || ' '}
      </Text>
      <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 11, color: '#9C8C87', textAlign: 'center', marginTop: 2 }}>
        {name}
      </Text>
    </View>
  );
}

export const handFont = HAND;
export const inkColor = INK;
