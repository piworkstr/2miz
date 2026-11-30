import { useWindowDimensions } from 'react-native';

// iPad gibi geniş ekranlarda uygulama, ortalanmış telefon genişliğinde bir sütunda durur
// (bkz. app/_layout.tsx). Ekran genişliğine göre ölçü alan yerler pencereyi değil bu sütunu esas alır.
export const APP_MAX = 640;
export const WIDE_FROM = 700;

export function useAppWidth(): number {
  const { width } = useWindowDimensions();
  return width >= WIDE_FROM ? APP_MAX : width;
}
