/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PAGE_MAX, useWide } from '../lib/layout';
import { tx } from '../lib/theme';
import { useTheme } from '../lib/useTheme';

/* eslint-disable @typescript-eslint/no-require-imports */
export const SCENES = {
  oyun: require('../../assets/home/h_oyun.webp'),
  ani: require('../../assets/home/h_ani.webp'),
  avantaj: require('../../assets/home/h_avantaj.webp'),
  kupon: require('../../assets/home/h_kupon.webp'),
  hayal: require('../../assets/home/h_hayal.webp'),
  date: require('../../assets/home/h_date.webp'),
};

// Üstünde suluboya sahne şeridi olan sayfa: ana ekran ve çarkla aynı çizim dünyası.
// Şerit durum çubuğunun altına kadar uzanır, alt kenarı sayfa zeminine erir; başlık el yazısıyla şeridin üstünde durur.
export function SceneScreen({
  scene,
  title,
  sub,
  left = 'back',
  onLeft,
  right,
  children,
}: {
  scene: keyof typeof SCENES;
  title: string;
  sub?: string;
  left?: 'back' | 'close' | 'none';
  onLeft?: () => void;
  right?: ReactNode; // sağ üstte (beyaz zemin üstü düğme)
  children: ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const H = insets.top + 150;
  const bg = t.colors.bg;
  const shadow = { textShadowColor: 'rgba(30,16,10,0.55)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } };
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: bg }}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
    >
      <View style={{ height: H }}>
        <Image source={SCENES[scene]} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: H }} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: H, backgroundColor: 'rgba(30,16,10,0.22)' }} />
        <LinearGradient
          colors={['transparent', bg]}
          locations={[0.45, 1]}
          style={{ position: 'absolute', left: 0, right: 0, top: 0, height: H + 1 }}
        />
        <View style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 6, flexDirection: 'row', alignItems: 'center' }}>
          {left !== 'none' && (
            <Pressable onPress={onLeft} hitSlop={12} accessibilityLabel={left === 'close' ? 'Kapat' : 'Geri'}>
              <Ionicons name={left === 'close' ? 'close' : 'chevron-back'} size={28} color="#fff" style={shadow} />
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
          {right}
        </View>
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: sub ? 8 : 14 }}>
          <Text
            maxFontSizeMultiplier={1.1}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={{
              fontFamily: t.fonts.title,
              fontSize: t.titleSize + 2,
              color: t.dark ? '#fff' : t.colors.text,
              ...(t.dark ? shadow : null),
            }}
          >
            {tx(t, title)}
          </Text>
          {!!sub && (
            <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={{ fontSize: 13, color: t.colors.muted, fontFamily: t.fonts.body }}>
              {sub}
            </Text>
          )}
        </View>
      </View>
      <View style={[{ paddingHorizontal: 20, paddingTop: 8, gap: 16 }, wide && { width: '100%', maxWidth: PAGE_MAX, alignSelf: 'center' }]}>
        {children}
      </View>
    </ScrollView>
  );
}

// Krem kâğıt kart: koyu modda da krem kalır, üstündeki yazı koyu kahve.
export const PAPER = '#FFFCF4';
export const PAPER_INK = '#34241E';
export const PAPER_MUTED = '#8C7468';
export const WOOD = '#B0703F';
