import { useWindowDimensions } from 'react-native';

// iPad gibi geniş ekranlar: içerik bütün ekranı kullanır; kaydırmalı sayfalar okunur bir genişlikte ortalanır,
// ana sayfa iki sütuna geçer. Yazı ve simge büyütmesi ayrı yerde yapılır (bkz. lib/jsx/scale.js).
export const WIDE_FROM = 700;
export const PAGE_MAX = 780; // tek sütunlu sayfaların en fazla genişliği
export const HOME_MAX = 1040; // iki sütunlu sayfalar

export function useWide(): boolean {
  return useWindowDimensions().width >= WIDE_FROM;
}

// Eski ad: ekran genişliğine göre ölçü alan yerler için.
export function useAppWidth(): number {
  return useWindowDimensions().width;
}
