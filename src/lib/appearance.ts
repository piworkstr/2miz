import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

// Görünüm tercihi telefona özeldir (hesaba değil): Açık ya da Koyu. Telefonun kendi ayarı izlenmez.
export type Appearance3 = 'light' | 'dark';
const KEY = '2miz.appearance';

let mode: Appearance3 = 'light';
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

// Klavye, sistem uyarıları gibi yerel parçalar da seçime uysun (telefon koyu modda olsa bile).
function applyNative(m: Appearance3) {
  try {
    Appearance.setColorScheme(m);
  } catch {
    // eski sürümlerde yoksa yalnız uygulama içi renkler değişir
  }
}

applyNative(mode);
AsyncStorage.getItem(KEY)
  .then((v) => {
    if (v === 'dark') {
      mode = 'dark';
      applyNative('dark');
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

// Şu an koyu mu?
export function useDark(): boolean {
  return useAppearance() === 'dark';
}
