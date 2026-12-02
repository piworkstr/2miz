import { type ReactNode } from 'react';
import { Image, Pressable, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { ART } from '../../lib/farmArt';
import { UI, type UIKey } from '../../lib/farmUiArt';

// Çiftliğin arayüz takımı: ahşap levha, kabartmalı düğme, yuvarlak düğme, panel çerçevesi ve oyun yazısı.
// Görseller assets/farm/ui altında; uzayan parçalar (levha, düğme, çubuk) sol-orta-sağ üç görselden,
// panel dokuz görselden birleştirilir. Orta parçalar gerilir, uçlar ve köşeler bozulmaz.
// ── Çiftlik Arayüz Sistemi (kalıcı standart) ────────────────────────────────────────────────────────────────────────
// Çiftliğin bütün pencereleri bu takımdan çıkar; yeni ekranlar da buradaki renk, yazı ve parçaları kullanır.
// Renk: ceviz, meşe, krem, keten, zeytin, altın, gül. Yazı: başlıkta Fraunces, içerikte DM Sans (en küçük 12).
// Yüzey: krem kâğıt, ince altın hat, 3 px meşe çerçeve, yumuşak gölge. Ahşap yalnız çerçeve, raf ve kasada.
// Düğme: 40 px, köşe 12 (zeytin asıl iş, meşe "git/aç", krem ikincil, altın elmas, gül dikkat). Gösterge: tek tip hap (StatPill).
export const G = {
  walnut: '#5B3A26',
  oak: '#A97C52',
  oakLight: '#C29A6E',
  cream: '#FBF5E8',
  white: '#FFFDF6',
  linen: '#EADBBB',
  line: '#E2D0A8',
  olive: '#6C7E43',
  oliveDark: '#5A6A36',
  gold: '#D2AD57',
  goldLine: '#D9BE7C',
  rose: '#B5625A',
  roseBg: '#FBE9E4',
  ink: '#4A2E1C',
  muted: '#8A7358',
} as const;
export const FONT_TITLE = 'Fraunces_600SemiBold';
export const FONT_TITLE_IT = 'Fraunces_500Medium_Italic';
export const GAME_FONT = 'DMSans_600SemiBold';
export const WOOD_INK = '#4A2E1C';
export const CREAM = '#FFF9EA';
export const G_SHADOW = {
  shadowColor: '#5A3C1E',
  shadowOpacity: 0.16,
  shadowRadius: 7,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
} as const;

// Oyun yazısı. light: koyu zemin üstünde krem yazı, ince koyu gölgeyle okunur.
export function GText({
  children,
  size = 16,
  light,
  color,
  style,
  lines = 1,
}: {
  children: ReactNode;
  size?: number;
  light?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
  lines?: number;
}) {
  return (
    <Text
      maxFontSizeMultiplier={1.0}
      numberOfLines={lines}
      style={[
        {
          // Başlık boyundaki yazılar Fraunces, geri kalanı DM Sans; 12'den küçük yazı yok.
          fontFamily: size >= 17 ? FONT_TITLE : GAME_FONT,
          fontSize: Math.max(12, size),
          lineHeight: Math.round(Math.max(12, size) * 1.25),
          color: color ?? (light ? CREAM : WOOD_INK),
        },
        light && { textShadowColor: 'rgba(60,30,8,0.95)', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

type Kind3 = 'plaque' | 'btn_green' | 'btn_red' | 'btn_wood' | 'track' | 'fill';
// Sol-orta-sağ üç parçadan uzayan şerit. İçerik ortalanır; yükseklik verilir, genişlik stilden gelir.
export function Bar3({
  kind,
  height,
  style,
  children,
}: {
  kind: Kind3;
  height: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const l = UI[`${kind}_l` as UIKey];
  const m = UI[`${kind}_m` as UIKey];
  const r = UI[`${kind}_r` as UIKey];
  const lw = Math.round((l.w * height) / l.h);
  const rw = Math.round((r.w * height) / r.h);
  return (
    <View style={[{ height, minWidth: lw + rw }, style]}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
        <Image source={l.src} style={{ width: lw, height }} />
        {/* orta parça uçların altına yarım piksel taşar: aralarında çizgi kalmaz */}
        <Image source={m.src} resizeMode="stretch" style={{ flex: 1, height, marginHorizontal: -0.5 }} />
        <Image source={r.src} style={{ width: rw, height }} />
      </View>
      {children}
    </View>
  );
}

// Çiftliğin üstündeki düğme: yeşil (asıl iş), kırmızı (ödül), beyaz (ikincil). Basınca hafifçe küçülür. Kapalıyken soluklaşır.
// (Adı eski ahşap takımdan kaldı; görünüm sade takımla aynıdır.)
const SHADOW = {
  shadowColor: '#32200A',
  shadowOpacity: 0.22,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 3 },
  elevation: 4,
} as const;
export function WoodButton({
  kind = 'green',
  label,
  art,
  icon,
  count,
  disabled,
  onPress,
  height = 50,
  size = 17,
  style,
}: {
  kind?: 'green' | 'red' | 'wood';
  label: string;
  art?: string; // çiftlik çizimi (ör. 'coin', 'sepet_dolu')
  icon?: ReactNode;
  count?: number; // köşedeki kırmızı sayaç
  disabled?: boolean;
  onPress: () => void;
  height?: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const a = art ? ART[art] : null;
  const h = height - 4;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={4}
      style={({ pressed }) => [{ opacity: disabled ? 0.62 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] }, style]}
    >
      <View
        style={{
          height: h,
          borderRadius: 13,
          backgroundColor: kind === 'green' ? G.olive : kind === 'red' ? G.rose : G.white,
          borderWidth: 1,
          borderColor: kind === 'green' ? G.oliveDark : kind === 'red' ? '#9C4A40' : G.goldLine,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingHorizontal: Math.round(h * 0.4),
          ...SHADOW,
        }}
      >
        {a ? <Image source={a.src} style={{ width: h * 0.56, height: h * 0.56 }} resizeMode="contain" /> : icon}
        <GText size={size} color={kind === 'wood' ? '#4A2E1C' : '#fff'}>
          {label}
        </GText>
      </View>
      {!!count && count > 0 && <Dot n={count} style={{ position: 'absolute', right: -4, top: -8 }} />}
    </Pressable>
  );
}

// Kırmızı sayaç noktası.
export function Dot({ n, style }: { n: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      pointerEvents="none"
      style={[
        {
          minWidth: 24,
          height: 24,
          borderRadius: 12,
          paddingHorizontal: 5,
          backgroundColor: G.rose,
          borderWidth: 2,
          borderColor: G.white,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <GText size={n > 99 ? 10 : 12} color="#fff" style={{ lineHeight: 15 }}>
        {n > 99 ? '99+' : n}
      </GText>
    </View>
  );
}

// Yuvarlak beyaz düğme; içine simge ya da çizim konur.
export function RoundButton({
  size = 44,
  label,
  onPress,
  children,
  style,
}: {
  size?: number;
  label: string;
  onPress: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: G.white,
          borderWidth: 1,
          borderColor: G.goldLine,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: pressed ? 0.93 : 1 }],
          ...SHADOW,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

// Üst bardaki ad ve altın kutuları: beyaz hap.
export function Plaque({ height = 44, style, children }: { height?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const h = height - 4;
  return (
    <View
      style={[
        {
          height: h,
          borderRadius: h / 2,
          backgroundColor: G.white,
          borderWidth: 1,
          borderColor: G.goldLine,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: Math.round(h * 0.36),
          ...SHADOW,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// İlerleme çubuğu (0..1).
export function WoodBar({ value, height = 16, style }: { value: number; height?: number; style?: StyleProp<ViewStyle> }) {
  const v = Math.max(0, Math.min(1, value));
  const h = Math.max(6, Math.round(height * 0.6));
  return (
    <View style={[{ height: h, borderRadius: h / 2, backgroundColor: G.linen, overflow: 'hidden' }, style]}>
      <View style={{ width: `${v * 100}%`, height: h, borderRadius: h / 2, backgroundColor: G.olive }} />
    </View>
  );
}

// Seviye rozeti: yeşil daire içinde sayı.
export function LevelBadge({ level, size = 52 }: { level: number; size?: number }) {
  const d = Math.round(size * 0.86);
  return (
    <View
      style={{
        width: d,
        height: d,
        borderRadius: d / 2,
        backgroundColor: G.olive,
        borderWidth: 2,
        borderColor: G.goldLine,
        alignItems: 'center',
        justifyContent: 'center',
        ...SHADOW,
      }}
    >
      <GText size={Math.round(d * (level > 99 ? 0.34 : 0.42))} color="#fff">
        {level}
      </GText>
    </View>
  );
}

// Ahşap çerçeveli parşömen panel (dokuz parça). İçerik çerçevenin içine yerleşir.
export function WoodPanel({ children, style, cap = 34 }: { children?: ReactNode; style?: StyleProp<ViewStyle>; cap?: number }) {
  const row = (t: 't' | 'm' | 'b', h?: number) => (
    <View style={{ flexDirection: 'row', height: h, flex: h ? undefined : 1 }}>
      <Image source={UI[`panel_${t}l` as UIKey].src} resizeMode="stretch" style={{ width: cap, height: h ?? '100%' }} />
      <Image
        source={UI[`panel_${t}m` as UIKey].src}
        resizeMode="stretch"
        style={{ flex: 1, height: h ?? '100%', marginHorizontal: -0.5 }}
      />
      <Image source={UI[`panel_${t}r` as UIKey].src} resizeMode="stretch" style={{ width: cap, height: h ?? '100%' }} />
    </View>
  );
  return (
    <View style={style}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        {row('t', cap)}
        <View style={{ flex: 1, marginVertical: -0.5 }}>{row('m')}</View>
        {row('b', cap)}
      </View>
      {/* içerik ahşap çerçevenin içinde kalır (çerçeve kalınlığı ≈ cap × 0.55) */}
      <View style={{ padding: Math.round(cap * 0.86) }}>{children}</View>
    </View>
  );
}

// Ürün balonu: binanın üstünde, içinde hazır ürünün çizimi.
export function Bubble({ size = 38, children }: { size?: number; children?: ReactNode }) {
  const h = Math.round((size * UI.bubble.h) / UI.bubble.w);
  return (
    <View style={{ width: size, height: h, alignItems: 'center' }}>
      <Image source={UI.bubble.src} style={{ position: 'absolute', width: size, height: h }} />
      <View style={{ height: h * 0.8, justifyContent: 'center' }}>{children}</View>
    </View>
  );
}

// ── Sade pencere takımı ──────────────────────────────────────────────────────────────────────────────────────────────
// Çiftlikteki pencereler çerçevesiz, açık renkli ve yuvarlak köşelidir; ürün çizimleri öne çıkar. Ahşap parçalar yalnızca
// çiftliğin üstündeki göstergelerde (seviye, altın, alt düğmeler) kalır.
export const SOFT_INK = G.ink;
export const SOFT_MUTED = G.muted;
export const SOFT_LINE = G.linen;
export const SOFT_GREEN = G.olive;
export const FONT_BODY = 'DMSans_500Medium';
export const FONT_BOLD = 'DMSans_700Bold';

// Pencere: 3 px meşe çerçeve, içinde ince altın hatlı krem kâğıt.
export function SoftPanel({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle>; cap?: number }) {
  return (
    <View
      style={{
        backgroundColor: G.oak,
        borderRadius: 24,
        padding: 3,
        shadowColor: '#28190A',
        shadowOpacity: 0.3,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 10,
      }}
    >
      <View style={[{ backgroundColor: G.cream, borderRadius: 21, borderWidth: 1, borderColor: G.goldLine, padding: 16 }, style]}>
        {children}
      </View>
    </View>
  );
}

// Düğme: zeytin asıl iş, meşe "git/aç", altın elmas işleri, gül dikkat, krem ikincil. 40 px; dokunma alanı hitSlop ile 48.
export function SoftButton({
  label,
  onPress,
  kind = 'green',
  disabled,
  height = 40,
  size = 15,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'green' | 'red' | 'soft' | 'wood' | 'gold';
  disabled?: boolean;
  height?: number;
  size?: number;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = kind === 'green' ? G.olive : kind === 'red' ? G.rose : kind === 'wood' ? G.oak : kind === 'gold' ? G.gold : G.white;
  const edge =
    kind === 'green' ? G.oliveDark : kind === 'red' ? '#9C4A40' : kind === 'wood' ? '#8C643E' : kind === 'gold' ? '#B8943F' : G.line;
  const ink = kind === 'soft' ? G.walnut : kind === 'gold' ? '#4A3312' : '#FCF8EA';
  const h = Math.min(height, 44);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
      style={({ pressed }) => [
        {
          minHeight: h,
          borderRadius: 12,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: edge,
          paddingHorizontal: 14,
          paddingVertical: 4,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          opacity: disabled ? 0.5 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
          shadowColor: '#5A3C1E',
          shadowOpacity: kind === 'soft' ? 0.1 : 0.22,
          shadowRadius: 5,
          shadowOffset: { width: 0, height: 3 },
          elevation: 2,
        },
        style,
      ]}
    >
      {/* üst kenarda ince ışık: düğmeye hafif kabartma verir */}
      {kind !== 'soft' && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 6, right: 6, top: 1, height: 1, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.38)' }}
        />
      )}
      {icon}
      <Text
        maxFontSizeMultiplier={1.0}
        numberOfLines={2}
        style={{
          fontFamily: GAME_FONT,
          fontSize: Math.max(12.5, Math.min(size, 15)),
          lineHeight: Math.round(Math.max(12.5, Math.min(size, 15)) * 1.2),
          color: ink,
          textAlign: 'center',
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function SoftClose({ onPress, size = 34 }: { onPress: () => void; size?: number }) {
  const w = Math.round(size * 0.3);
  const bar = (deg: string) => (
    <View
      style={{
        position: 'absolute',
        width: w * 1.5,
        height: 2,
        borderRadius: 2,
        backgroundColor: G.walnut,
        transform: [{ rotate: deg }],
      }}
    />
  );
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Kapat"
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: G.white,
        borderWidth: 1,
        borderColor: G.goldLine,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressed ? 0.92 : 1 }],
        ...G_SHADOW,
        shadowOpacity: 0.12,
      })}
    >
      {bar('45deg')}
      {bar('-45deg')}
    </Pressable>
  );
}

export function SoftBar({
  value,
  height = 8,
  color,
  style,
}: {
  value: number;
  height?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={[{ height, borderRadius: height / 2, backgroundColor: G.linen, overflow: 'hidden' }, style]}>
      <View style={{ width: `${v * 100}%`, height, borderRadius: height / 2, backgroundColor: color ?? G.olive }} />
    </View>
  );
}

// Ürün yuvası zemini: krem, ince keten hat. Seçiliyken ince altın çerçeve ve hafif altın ışık.
export function SoftTileBg({ on, radius = 14 }: { on?: boolean; radius?: number }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        backgroundColor: on ? '#FFFBEC' : G.white,
        borderRadius: radius,
        borderWidth: on ? 2 : 1,
        borderColor: on ? G.gold : G.line,
        shadowColor: on ? '#C9A24B' : '#5A3C1E',
        shadowOpacity: on ? 0.45 : 0.1,
        shadowRadius: on ? 9 : 5,
        shadowOffset: { width: 0, height: on ? 0 : 2 },
        elevation: on ? 4 : 1,
      }}
    />
  );
}

// Tek tip gösterge hapı: altın, elmas, tecrübe, stok ("×12") ve gerekenler ("3/1"; eksikse gül rengi).
export function StatPill({
  art,
  star,
  text,
  bad,
  size = 13,
  style,
}: {
  art?: string; // 'coin', 'elmas' …
  star?: boolean; // tecrübe yıldızı
  text: string | number;
  bad?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const a = art ? ART[art] : null;
  const h = Math.round(size * 1.85);
  return (
    <View
      style={[
        {
          height: h,
          borderRadius: h / 2,
          paddingLeft: a || star ? 5 : 9,
          paddingRight: 9,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
          backgroundColor: bad ? G.roseBg : G.white,
          borderWidth: 1,
          borderColor: bad ? '#D49A90' : G.goldLine,
          shadowColor: '#5A3C1E',
          shadowOpacity: 0.12,
          shadowRadius: 2,
          shadowOffset: { width: 0, height: 1 },
        },
        style,
      ]}
    >
      {a && <Image source={a.src} style={{ width: size + 3, height: size + 3 }} resizeMode="contain" />}
      {star && (
        <Text maxFontSizeMultiplier={1.0} style={{ fontSize: size, lineHeight: size + 3, color: '#C9A24B' }}>
          ★
        </Text>
      )}
      <Text
        maxFontSizeMultiplier={1.0}
        numberOfLines={1}
        style={{ fontFamily: GAME_FONT, fontSize: size, lineHeight: Math.round(size * 1.3), color: bad ? '#9C4A40' : G.ink }}
      >
        {text}
      </Text>
    </View>
  );
}

// Küçük büyük harfli bölüm etiketi ("TARİFLER").
export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text
      maxFontSizeMultiplier={1.0}
      numberOfLines={1}
      style={[{ fontFamily: GAME_FONT, fontSize: 12, letterSpacing: 1.1, color: '#9A8160', textTransform: 'uppercase' }, style]}
    >
      {children}
    </Text>
  );
}

// Ahşap raf: üst yüzü açık, ön yüzü koyu, altında yumuşak gölge. Ürünler rafın üstüne dizilir.
export function Shelf({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ height: 14 }, style]}>
      <View style={{ height: 5, marginHorizontal: 5, backgroundColor: '#DDBB8E', borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
      <View
        style={{
          height: 9,
          backgroundColor: '#AD8153',
          borderBottomLeftRadius: 4,
          borderBottomRightRadius: 4,
          borderTopWidth: 1,
          borderTopColor: '#C9A070',
          shadowColor: '#46300F',
          shadowOpacity: 0.28,
          shadowRadius: 5,
          shadowOffset: { width: 0, height: 5 },
          elevation: 3,
        }}
      />
    </View>
  );
}

// Boş durum: boş alan bırakmak yerine küçük bir görsel, ne olduğu, ne yapılacağı ve (varsa) tek düğme.
export function EmptyState({
  art,
  title,
  text,
  action,
  onAction,
  compact,
}: {
  art?: string;
  title: string;
  text?: string;
  action?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  const a = art ? ART[art] : null;
  return (
    <View
      style={{
        flexDirection: compact ? 'row' : 'column',
        alignItems: 'center',
        gap: compact ? 12 : 6,
        paddingVertical: compact ? 10 : 16,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: G.line,
        backgroundColor: '#FFFBEF',
      }}
    >
      {a && <Image source={a.src} style={{ width: compact ? 46 : 62, height: compact ? 46 : 62, opacity: 0.92 }} resizeMode="contain" />}
      <View style={{ flex: compact ? 1 : undefined, alignItems: compact ? 'flex-start' : 'center', gap: 2 }}>
        <GText size={15} lines={2} style={{ textAlign: compact ? 'left' : 'center' }}>
          {title}
        </GText>
        {!!text && (
          <Text
            maxFontSizeMultiplier={1.1}
            style={{ fontFamily: FONT_BODY, fontSize: 13, lineHeight: 18, color: G.muted, textAlign: compact ? 'left' : 'center' }}
          >
            {text}
          </Text>
        )}
      </View>
      {!!action && !!onAction && <SoftButton kind="wood" height={38} size={13.5} label={action} onPress={onAction} />}
    </View>
  );
}
