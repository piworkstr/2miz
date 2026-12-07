import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from './firebase';

// Baskı albüm ödemesi: sunucu (functions/index.js) iyzico'dan ödeme sayfası ister ve adresini döner.
// Kart bilgisi yalnızca iyzico'nun sayfasına girilir; uygulama ve sunucumuz görmez. Sonucu sunucu doğrular,
// sipariş "odendi" olunca uygulama bunu sipariş belgesinden görür.
export async function startAlbumPay(coupleId: string, orderId: string): Promise<string> {
  const fn = httpsCallable<{ coupleId: string; orderId: string }, { url: string }>(getFunctions(app, 'europe-west1'), 'albumPayStart');
  const res = await fn({ coupleId, orderId });
  if (!res.data?.url) throw new Error('no-url');
  return res.data.url;
}
