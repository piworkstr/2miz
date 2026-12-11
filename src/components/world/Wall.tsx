import Svg, { Path } from 'react-native-svg';

import { WALL_BOX, wallShapes, wallLights, wallSnow, type WallKind } from '../../lib/wallArt';

// Çit rengi temaları: ahşabın koyu, açık ve orta tonu değişir; taş duvar ve çiçekler aynı kalır.
export const WALL_THEMES = [
  { name: 'Doğal ahşap', map: null },
  { name: 'Beyaz', map: { '#6E4A30': '#B4AC9E', '#B98A5E': '#FFFFFF', '#A87648': '#F4F0E8' } },
  { name: 'Koyu ceviz', map: { '#6E4A30': '#33200F', '#B98A5E': '#7A5234', '#A87648': '#5E3D25' } },
  { name: 'Adaçayı', map: { '#6E4A30': '#64805F', '#B98A5E': '#D2E3C8', '#A87648': '#A9C79F' } },
] as const;

// Çit / taş duvar parçası. mask: hangi komşularla birleşeceği (wallArt.ts).
export function Wall({
  kind,
  mask,
  scale = 1,
  flowers,
  theme = 0,
  snow,
  lights,
}: {
  kind: WallKind;
  mask: number;
  scale?: number;
  flowers?: boolean;
  theme?: number;
  snow?: boolean; // kış görünümü: üstünde ince kar
  lights?: boolean; // şenlik: renkli ampul dizisi
}) {
  const map = (kind === 'cit' ? WALL_THEMES[theme]?.map : null) as Record<string, string> | null | undefined;
  const c = (v?: string) => (v && map?.[v]) || v || 'none';
  return (
    <Svg width={WALL_BOX.w * scale} height={WALL_BOX.h * scale} viewBox={`0 0 ${WALL_BOX.w} ${WALL_BOX.h}`}>
      {wallShapes(kind, mask, flowers).map((s, k) => (
        <Path key={k} d={s.d} fill={c(s.fill)} stroke={c(s.stroke)} strokeWidth={s.sw ?? 0} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {snow &&
        wallSnow(kind, mask).map((s, k) => (
          <Path key={`k${k}`} d={s.d} fill={s.fill} stroke={s.stroke} strokeWidth={s.sw ?? 0} strokeLinejoin="round" />
        ))}
      {lights &&
        wallLights(mask).map((s, k) => (
          <Path key={`l${k}`} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke ?? 'none'} strokeWidth={s.sw ?? 0} strokeLinecap="round" />
        ))}
    </Svg>
  );
}
