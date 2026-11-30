import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance, useColorScheme } from 'react-native';

// Görünüm tercihi telefona özeldir (hesaba değil): 'auto' telefonun ayarını izler.
export type Appearance3 = 'auto' | 'light' | 'dark';
const KEY = '2miz.appearance';

let mode: Appearance3 = 'auto';
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

// Klavye, sistem uyarıları gibi yerel parçalar da seçime uysun.
function applyNative(m: Appearance3) {
  try {
    (Appearance.setColorScheme as (v: string | null) => void)(m === 'auto' ? 'unspecified' : m);
  } catch {
    // eski sürümlerde yoksa yalnız uygulama içi renkler değişir
  }
}

AsyncStorage.getItem(KEY)
  .then((v) => {
    if (v === 'light' || v === 'dark') {
      mode = v;
      applyNative(v);
      emit();
    }
  })
  .catch(() => {});

export function setAppearance(m: Appearance3) {
  mode = m;
  applyNative(m);
  emit();
  AsyncStorage.setItem(KEY, m).catch(() => {});
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

export function useAppearance(): Appearance3 {
  return useSyncExternalStore(
    subscribe,
    () => mode,
    () => mode,
  );
}

// Şu an koyu mu? ('auto' ise telefonun ayarı.)
export function useDark(): boolean {
  const m = useAppearance();
  const sys = useColorScheme();
  return m === 'dark' || (m === 'auto' && sys === 'dark');
}
