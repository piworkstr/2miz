// bir iz · sunucu: baskı albüm ödemesi (iyzico ödeme formu).
// Akış: uygulama siparişi "odeme" durumunda açar → albumPayStart iyzico'dan ödeme sayfası ister →
// kullanıcı kartını iyzico'nun sayfasına girer → iyzico albumPayCallback'e döner → sonuç iyzico'dan
// yeniden sorulup doğrulanır → sipariş "odendi" olur. Tutar her zaman sunucuda, config/album'den hesaplanır.
// Anahtarlar koda yazılmaz: firebase functions:secrets:set IYZICO_API_KEY / IYZICO_SECRET_KEY
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
const admin = require('firebase-admin');
const Iyzipay = require('iyzipay');

admin.initializeApp();
const db = admin.firestore();

const REGION = 'europe-west1';
const API_KEY = defineSecret('IYZICO_API_KEY');
const SECRET_KEY = defineSecret('IYZICO_SECRET_KEY');
// Varsayılan test ortamıdır; gerçek ödeme için https://api.iyzipay.com yapılır (functions/.env dosyasında).
const BASE_URL = defineString('IYZICO_BASE_URL', { default: 'https://sandbox-api.iyzipay.com' });

const client = () => new Iyzipay({ apiKey: API_KEY.value(), secretKey: SECRET_KEY.value(), uri: BASE_URL.value() });
const money = (n) => Number(n).toFixed(2);
const call = (fn, req) => new Promise((ok, no) => fn(req, (err, res) => (err ? no(err) : ok(res))));

// Uygulamadaki priceOf ile aynı hesap; sipariş belgesindeki tutara güvenilmez.
function priceOf(cfg, size, plusPaid) {
  const album = Number(cfg?.prices?.[size] ?? 0);
  const discount = plusPaid ? Math.round((album * Number(cfg?.plusPct ?? 0)) / 100) : 0;
  const shipping = Number(cfg?.shipping ?? 0);
  return { album, discount, shipping, total: album - discount + shipping };
}

exports.albumPayStart = onCall({ region: REGION, secrets: [API_KEY, SECRET_KEY] }, async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Giriş gerekli.');
  const coupleId = String(req.data?.coupleId ?? '');
  const orderId = String(req.data?.orderId ?? '');
  if (!coupleId || !orderId) throw new HttpsError('invalid-argument', 'Sipariş bulunamadı.');

  const [coupleSnap, cfgSnap] = await Promise.all([db.doc(`couples/${coupleId}`).get(), db.doc('config/album').get()]);
  const couple = coupleSnap.data();
  if (!couple || !Array.isArray(couple.members) || !couple.members.includes(uid))
    throw new HttpsError('permission-denied', 'Bu sipariş size ait değil.');
  const cfg = cfgSnap.data();
  if (!cfg?.open || !cfg?.pay) throw new HttpsError('failed-precondition', 'Kartla ödeme şu an kapalı.');

  const orderRef = db.doc(`couples/${coupleId}/albumOrders/${orderId}`);
  const order = (await orderRef.get()).data();
  if (!order) throw new HttpsError('not-found', 'Sipariş bulunamadı.');
  if (order.status !== 'odeme') throw new HttpsError('failed-precondition', 'Bu siparişin ödemesi beklenmiyor.');
  const ship = order.ship ?? {};
  if (!ship.name || !ship.address || !ship.city) throw new HttpsError('failed-precondition', 'Teslimat bilgisi eksik.');

  const plusPaid = !!couple.plus && Number(couple.plus.until) > Date.now();
  const price = priceOf(cfg, order.size, plusPaid);
  if (!(price.total > 0)) throw new HttpsError('failed-precondition', 'Fiyat belirlenmemiş.');

  const parts = String(ship.name).trim().split(/\s+/);
  const surname = parts.length > 1 ? parts.pop() : '-';
  const name = parts.join(' ') || '-';
  const address = { contactName: String(ship.name), city: String(ship.city), country: 'Turkey', address: String(ship.address) };
  const phone = String(ship.phone ?? '').replace(/\D/g, '');
  const project = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT;
  const callbackUrl = `https://${REGION}-${project}.cloudfunctions.net/albumPayCallback?c=${encodeURIComponent(coupleId)}&o=${encodeURIComponent(orderId)}`;

  const iyzi = client();
  const res = await call(iyzi.checkoutFormInitialize.create.bind(iyzi.checkoutFormInitialize), {
    locale: Iyzipay.LOCALE.TR,
    conversationId: orderId,
    price: money(price.total),
    paidPrice: money(price.total),
    currency: Iyzipay.CURRENCY.TRY,
    basketId: orderId,
    paymentGroup: Iyzipay.PAYMENT_GROUP.PRODUCT,
    callbackUrl,
    enabledInstallments: [1],
    buyer: {
      id: uid,
      name,
      surname,
      ...(phone.length >= 10 ? { gsmNumber: `+90${phone.slice(-10)}` } : {}),
      email: req.auth.token.email || `${uid}@biriz.app`,
      // Kimlik numarası toplanmıyor; iyzico bu alanı zorunlu tutar. Yayına geçmeden iyzico ile teyit edilecek.
      identityNumber: '11111111111',
      registrationAddress: String(ship.address),
      ip: req.rawRequest?.ip || '0.0.0.0',
      city: String(ship.city),
      country: 'Turkey',
    },
    shippingAddress: address,
    billingAddress: address,
    basketItems: [
      {
        id: `album-${order.size}`,
        name: `bir iz baskı albüm ${order.size} (${order.pageCount} sayfa, kargo dahil)`,
        category1: 'Baskı albüm',
        itemType: Iyzipay.BASKET_ITEM_TYPE.PHYSICAL,
        price: money(price.total),
      },
    ],
  });
  if (res.status !== 'success' || !res.token || !res.paymentPageUrl) {
    console.error('iyzico initialize', res.errorCode, res.errorMessage);
    throw new HttpsError('internal', 'Ödeme sayfası açılamadı. Biraz sonra yeniden deneyin.');
  }
  // Sunucu yazar (kurallar uygulamanın bu alanı yazmasına izin vermez): token dönüşte eşleştirilir.
  await orderRef.update({ price, pay: { token: res.token, startedAtMs: Date.now(), by: uid } });
  return { url: res.paymentPageUrl };
});

const page = (
  ok,
  text,
) => `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>bir iz</title><body style="margin:0;font-family:-apple-system,Segoe UI,sans-serif;background:#FFF8F3;color:#2B1D22;display:grid;place-items:center;min-height:100vh">
<div style="text-align:center;padding:32px;max-width:420px"><div style="font-size:56px">${ok ? '✓' : '!'}</div>
<h1 style="font-size:22px;margin:12px 0 8px">${ok ? 'Ödeme alındı' : 'Ödeme tamamlanamadı'}</h1><p style="line-height:1.5;color:#7E6A6F">${text}</p></div></body></html>`;

exports.albumPayCallback = onRequest({ region: REGION, secrets: [API_KEY, SECRET_KEY] }, async (req, res) => {
  const fail = (text, code = 200) => res.status(code).send(page(false, text));
  try {
    const coupleId = String(req.query.c ?? '');
    const orderId = String(req.query.o ?? '');
    const token = String(req.body?.token ?? '');
    if (!coupleId || !orderId || !token) return fail('Eksik bilgi. Uygulamaya dönüp yeniden deneyin.', 400);
    const orderRef = db.doc(`couples/${coupleId}/albumOrders/${orderId}`);
    const order = (await orderRef.get()).data();
    if (!order || order.pay?.token !== token) return fail('Bu ödeme oturumu geçerli değil. Uygulamaya dönüp yeniden deneyin.', 400);
    if (order.status !== 'odeme') return res.send(page(true, 'Siparişiniz zaten onaylanmış. Uygulamaya dönebilirsiniz.'));

    // Sonuç tarayıcıdan gelen bilgiye göre değil, iyzico'ya yeniden sorularak belirlenir.
    const c = client();
    const r = await call(c.checkoutForm.retrieve.bind(c.checkoutForm), { locale: Iyzipay.LOCALE.TR, conversationId: orderId, token });
    const expected = Number(order.price?.total ?? 0);
    const paid = Number(r.paidPrice ?? 0);
    const ok =
      r.status === 'success' && r.paymentStatus === 'SUCCESS' && r.basketId === orderId && expected > 0 && paid + 0.001 >= expected;
    if (!ok) {
      await orderRef.update({
        'pay.error': String(r.errorMessage || r.paymentStatus || 'başarısız').slice(0, 200),
        'pay.errorAtMs': Date.now(),
      });
      return fail('Kartınızdan tutar çekilmedi. Uygulamaya dönüp yeniden deneyebilirsiniz.');
    }
    await db.runTransaction(async (tx) => {
      const cur = (await tx.get(orderRef)).data();
      if (!cur || cur.status !== 'odeme') return;
      tx.update(orderRef, {
        status: 'odendi',
        statusAtMs: Date.now(),
        pay: {
          ...cur.pay,
          paymentId: String(r.paymentId ?? ''),
          paidPrice: paid,
          paidAtMs: Date.now(),
          error: admin.firestore.FieldValue.delete(),
        },
      });
    });
    return res.send(page(true, 'Albümünüz baskı sırasına alındı. Uygulamaya dönebilirsiniz.'));
  } catch (e) {
    console.error('albumPayCallback', e);
    return fail('Bir sorun oluştu. Kartınızdan tutar çekildiyse siparişiniz kısa sürede onaylanır; uygulamadan kontrol edin.', 500);
  }
});
