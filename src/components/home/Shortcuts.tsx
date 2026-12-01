/** @jsxImportSource ../../lib/jsx */
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { tx } from '../../lib/theme';
import { useTheme } from '../../lib/useTheme';

/* eslint-disable @typescript-eslint/no-require-imports */
const IMG = {
  oyun: require('../../../assets/home/oyun.webp'),
  cark: require('../../../assets/home/cark.webp'),
  date: require('../../../assets/home/date.webp'),
  ciftlik: require('../../../assets/home/ciftlik.webp'),
};

export type ShortcutItem = {
  key: keyof typeof IMG;
  label: string;
  sub: string;
  onPress: () => void;
  active?: boolean; // paneli açık
  badge?: string; // köşe etiketi ("OYUN")
  dot?: boolean; // bekleyen bir şey var
};

// Ana ekran kısayolları: suluboya küçük resimli kartlar, yana kaydırılır.
export function Shortcuts({ items }: { items: ShortcutItem[] }) {
  const t = useTheme();
  const W = 122;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, flexShrink: 0 }}
      contentContainerStyle={{ gap: 10, paddingHorizontal: 18 }}
    >
      {items.map((it) => (
        <Pressable
          key={it.key}
          onPress={it.onPress}
          accessibilityRole="button"
          accessibilityLabel={`${it.label}, ${it.sub}`}
          accessibilityState={{ selected: !!it.active }}
          style={({ pressed }) => ({ width: W, gap: 5, opacity: pressed ? 0.85 : 1 })}
        >
          <View
            style={{
              width: W,
              height: 98,
              borderRadius: 18,
              overflow: 'hidden',
              borderWidth: it.active ? 2.5 : 0,
              borderColor: t.colors.primary,
              backgroundColor: t.colors.card,
            }}
          >
            <Image
              source={IMG[it.key]}
              resizeMode="cover"
              style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
            />
            <LinearGradient
              colors={['rgba(40,20,10,0)', 'rgba(40,20,10,0.62)']}
              style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52 }}
            />
            {!!it.badge && (
              <View
                style={{
                  position: 'absolute',
                  left: 8,
                  top: 8,
                  backgroundColor: 'rgba(255,255,255,0.92)',
                  borderRadius: 9,
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                }}
              >
                <Text maxFontSizeMultiplier={1.0} style={{ fontSize: 10, fontWeight: '800', color: '#2E8B6A' }}>
                  {it.badge}
                </Text>
              </View>
            )}
            {it.dot && (
              <View
                style={{
                  position: 'absolute',
                  right: 8,
                  top: 8,
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: t.colors.primary,
                  borderWidth: 2,
                  borderColor: '#fff',
                }}
              />
            )}
            <Text
              maxFontSizeMultiplier={1.1}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{
                position: 'absolute',
                left: 10,
                right: 8,
                bottom: 8,
                color: '#fff',
                fontSize: 15,
                fontWeight: '800',
                fontFamily: t.fonts.button,
              }}
            >
              {tx(t, it.label)}
            </Text>
          </View>
          <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ fontSize: 11.5, color: t.colors.muted, paddingHorizontal: 2 }}>
            {it.sub}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
