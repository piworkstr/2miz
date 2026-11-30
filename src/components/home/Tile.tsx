/** @jsxImportSource ../../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../../lib/useTheme';

// Ana sayfadaki "Keşfet" kutusu: simge, ad ve tek satır durum. Dokununca kendi ekranı açılır.
export function Tile({
  icon,
  color,
  title,
  line,
  hot,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  title: string;
  line: string;
  hot?: boolean; // sizi bekleyen bir şey var: durum satırı vurgulu
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${line}`}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: '47%',
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: t.radius.card,
        borderWidth: 1,
        borderColor: t.colors.border,
        backgroundColor: t.colors.card,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color}22` }}
      >
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={{ fontSize: 15, fontWeight: '700', color: t.colors.text, fontFamily: t.fonts.button }}
        >
          {title}
        </Text>
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={2}
          style={{ fontSize: 12.5, lineHeight: 16, color: hot ? t.colors.primary : t.colors.muted, fontWeight: hot ? '600' : '400' }}
        >
          {line}
        </Text>
      </View>
    </Pressable>
  );
}
