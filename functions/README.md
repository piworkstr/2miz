# bir iz · ödeme sunucusu (iyzico)

Baskı albüm siparişinin kartla ödemesi. İki fonksiyon var (`europe-west1`):

- `albumPayStart`: uygulama çağırır; tutarı `config/album`'den hesaplar, iyzico'dan ödeme sayfası ister.
- `albumPayCallback`: iyzico ödeme bitince buraya döner; sonuç iyzico'ya yeniden sorulur, sipariş `odendi` olur.

## Kurulum (Taner, bir kez)

1. Firebase konsolunda projeyi **Blaze** planına al (Functions bunu ister).
2. Mac'te proje klasöründe:
   ```
   npm install -g firebase-tools
   firebase login
   cd functions && npm install && cd ..
   ```
3. iyzico anahtarlarını gir (komut sorar; anahtar ekrana ve koda yazılmaz). **Önce test (sandbox) anahtarları:**
   ```
   firebase functions:secrets:set IYZICO_API_KEY
   firebase functions:secrets:set IYZICO_SECRET_KEY
   ```
4. Yayınla:
   ```
   firebase deploy --only functions
   ```
5. Yönetim paneli → Fiyatlar: **Sipariş alınsın** ve **Kartla ödeme (iyzico) açık** kutularını işaretle.
6. Uygulamada bir test siparişi ver; iyzico'nun test kartlarıyla öde (iyzico belgelerinde listeli).

## Gerçek ödemeye geçiş

1. `functions/.env` dosyası oluştur (repoya girmez):
   ```
   IYZICO_BASE_URL=https://api.iyzipay.com
   ```
2. 3. adımdaki iki komutu **canlı** anahtarlarla yeniden çalıştır, sonra `firebase deploy --only functions`.

## Notlar

- Kart bilgisi yalnızca iyzico'nun sayfasına girilir; uygulama ve sunucu görmez.
- Alıcı kimlik numarası toplanmıyor; iyzico'ya `11111111111` gönderiliyor. Canlıya geçmeden iyzico desteğinden bunun hesabınız için uygun olduğunu teyit edin.
- İade ve iptal şimdilik iyzico panelinden yapılır; sipariş durumunu yönetim panelinden "İptal" yapın.
