import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Updates from 'expo-updates';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Platform } from 'react-native';
import { auth, db } from './firebase';

// Otomatik hata kaydı: beklenmedik hata olduğunda kısa bir kayıt yönetim panelindeki Geri Bildirim listesine düşer
// (tür: "cokme"). Mesaj, fotoğraf ya da kişisel içerik gönderilmez; yalnız hata metni, nerede olduğu, cihaz ve sürüm.
// Ek yerel paket gerektirmez. Aynı hata bir oturumda bir kez, oturum başına en çok 5 kayıt yazılır.
const seen = new Set<string>();
let count = 0;

export function logCrash(error: unknown, where: string) {
  try {
    const uid = auth.currentUser?.uid;
    if (!uid || __DEV__) return;
    const e = error as { message?: string; stack?: string } | undefined;
    const message = String(e?.message ?? error ?? 'bilinmeyen hata').slice(0, 300);
    const key = `${where}:${message}`;
    if (seen.has(key) || count >= 5) return;
    seen.add(key);
    count++;
    addDoc(collection(db, 'feedback'), {
      by: uid,
      name: '',
      coupleId: null,
      kind: 'cokme',
      text: `[${where}] ${message}\n${String(e?.stack ?? '').slice(0, 600)}`.slice(0, 1000),
      device: `${Device.modelName ?? Platform.OS} · ${Platform.OS} ${Device.osVersion ?? ''}`.trim(),
      version: `${Constants.expoConfig?.version ?? '?'} · ${Updates.updateId?.slice(0, 8) ?? 'gömülü'}`,
      status: 'yeni',
      createdAt: serverTimestamp(),
    }).catch(() => {});
  } catch {
    /* hata kaydı asla ikinci bir hataya yol açmaz */
  }
}

// Ekran dışı hatalar (zamanlayıcı, olay işleyici): varsayılan davranış korunur, önce kayıt düşülür.
let installed = false;
export function installCrashLog() {
  if (installed) return;
  installed = true;
  const g = globalThis as {
    ErrorUtils?: {
      getGlobalHandler: () => (e: unknown, fatal?: boolean) => void;
      setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void;
    };
  };
  const prev = g.ErrorUtils?.getGlobalHandler?.();
  g.ErrorUtils?.setGlobalHandler?.((e, fatal) => {
    logCrash(e, fatal ? 'genel (ölümcül)' : 'genel');
    prev?.(e, fatal);
  });
}
