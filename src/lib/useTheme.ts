import { doc, updateDoc } from 'firebase/firestore';
import { useMemo } from 'react';
import { db } from './firebase';
import { useDark } from './appearance';
import { useLang } from './i18n';
import { useOnboarding } from './onboarding';
import { useSession } from './session';
import { getTheme, type ThemeId } from './theme';

// Her kişinin teması kendi profilinde saklanır; partnerin seçimi seni etkilemez.
// Hesap açılmadan önce, testte seçilen tema kullanılır.
export function useTheme() {
  const { profile } = useSession();
  const { theme } = useOnboarding();
  const { lang } = useLang();
  const dark = useDark();
  const id = profile?.theme ?? theme;
  // Aynı tema nesnesi korunur: her çizimde yeni nesne üretmek ekranları boşuna yeniden çizdirir.
  return useMemo(() => getTheme(id, lang, dark), [id, lang, dark]);
}

export async function saveTheme(uid: string, id: ThemeId) {
  await updateDoc(doc(db, 'users', uid), { theme: id });
}
