# bir iz (eski adı 2miz; depo ve klasör adları 2miz olarak kaldı) — Claude için çalışma kuralları

bir iz, Taner ve Aleyna'nın çiftler uygulaması (Expo SDK 58, Expo Router, Firebase Auth + Firestore). Kullanıcıyla iletişim **Türkçe**. Genel Expo kuralları için `AGENTS.md`'yi de oku.

## Plan
- Proje planı (Claude Doc): https://claude.ai/artifact/NtKknGD8Z1D5jgPgH9Tdi5 — işler buradan, sırayla. "(Sen)" yazanlar Taner/Aleyna'nın işi; diğerleri Claude'un. Biten maddeyi `[x]` yap.
- Gelir planı: https://claude.ai/artifact/HEknG8Xs9cqi7rWzpwinyv

## Kesin kurallar
- **Baskı PDF'i kullanıcıya hiçbir yerde verilmez.** Uygulamada yalnızca önizleme (WebView). Baskı dosyası yalnızca `baski/` (Baskı Merkezi) ile, bizde üretilir.
- **Gizli dosyalar repoya girmez:** `.env`, `baski/serviceAccount.json`, `baski/cikti/`. Commit öncesi `git status` kontrol et.
- `couples/{id}.plus` alanını uygulama yazamaz (Firestore kuralı). Plus'ı yalnızca ödeme sunucusu yazar. `BETA_ALL_OPEN` (src/lib/plus.ts) satışlar başlayana kadar `true`.
- Firestore kurallarını (`firestore.rules`) değiştirirsen yayınlamak ayrı bir iştir; Taner'e bildir, kendi başına yayınlama.
- Para harcayan, mağazaya gönderen, kullanıcı hesaplarında paylaşım yapan hiçbir şey yapma; hazırla ve sor.
- Mevcut stil: tek tırnak, `npx prettier --single-quote --print-width 140`. Yalnızca değiştirdiğin dosyaları biçimlendir.

## Doğrulama (her değişiklikten sonra)
```bash
npm ci            # node_modules yoksa
npx tsc --noEmit
EXPO_OFFLINE=1 CI=1 npx expo export --platform ios --output-dir /tmp/exp
```
`baski/` uygulama tsconfig'inden hariçtir.

## Commit
- `main` dalına küçük, anlaşılır commit'ler; mesaj Türkçe.
- Taner'in Mac'indeki kopya `git pull` ile güncellenir; `app.json` repo ile aynı tutulur (EAS projectId içinde).

## Çiftlik Arayüz Sistemi (kalıcı standart)

Çiftliğin (garden.tsx ve components/world) bütün pencereleri tek takımdan çıkar: `src/components/world/FarmUI.tsx`.
Yeni çiftlik ekranı yazarken buradaki parçalar kullanılır; elle renk, yazı tipi ya da düğme uydurulmaz.

- Renk (`G`): ceviz, meşe, krem, keten, zeytin, altın, gül. Koyu ahşap dolap görünümü yok; yüzeyler aydınlık krem.
- Yazı: başlık Fraunces (`GText` 17 ve üstü), içerik DM Sans. En küçük metin 12. Baloo çiftlikte kullanılmaz.
- Pencere: `SoftPanel` (3 px meşe çerçeve, ince altın hat, krem kâğıt). Ahşap yalnız çerçeve, raf (`Shelf`) ve kasada.
- Düğme: `SoftButton` 40 px, köşe 12. zeytin = asıl iş, meşe (`wood`) = git/aç, altın (`gold`) = elmas, gül (`red`) = dikkat, krem (`soft`) = ikincil.
- Gösterge: altın, elmas, tecrübe, stok ve "var/gerek" hep `StatPill`; eksik olan `bad` (gül).
- Seçili ürün: ince altın çerçeve + hafif altın ışık (`SoftTileBg on`). Ürün görseli altında temas gölgesi.
- Satın alma / satış çubuğu ekranın altında sabit durur; listeler onun arkasında kayar.
- Pencere yüksekliği içeriğe göre; sığmazsa içi kayar, güvenli alanlar düşülür (`PanelShell`).
- Animasyon: açılışta alttan yaylanma, kapanışta kısa süzülme, seçimde hafif büyüme, altın kazanınca `RewardFx`.
- Depo kategorileri: Ekin · Çiftlik · Mutfak ("Hayvansal" denmez).

## Çiftlik: uzun ömür kuralları (kalıcı)

Bu uygulama yıllarca kullanılacak. Üç yıl oynamış, bütün araziyi almış, her şeyi açmış bir çiftin çiftliği hiçbir güncellemede bozulmamalı.

1. **Mevcut olana dokunulmaz.** Hiçbir güncelleme yerleşimi, envanteri, seviyeyi, altını ya da ilerlemeyi silmez veya yerinden oynatmaz. Zorunlu bir taşıma gerekirse önce Taner'e gösterilir.
2. **Eklenir, kaldırılmaz.** Oyundan çıkarılacak içerik sahip olanlarda kalır; yalnız satıştan kalkar. Tablolardan (CROPS, TREES, DECOR, BUILDINGS, tarifler) kimlik silinmez, yeniden adlandırılmaz.
3. **Her yeni veri alanı isteğe bağlıdır** (`alan?:`). Eski kayıt ve eski sürümdeki partner telefonu bozulmadan çalışmalı. Bilinmeyen alanlar okuma, işlem ve yazmada korunur (testi var); bunu bozan değişiklik yapılmaz.
4. **Fiyat, süre, ödül değişiklikleri Taner'in onayıyla** yapılır ve yalnız yeni başlanan işlere uygulanır; süren ekim ya da üretim eski kuralla biter.
5. **Arazi yalnız dışa doğru büyür** (`grow`): eski çiftlik yeni arazinin ortasında, kareleriyle aynen kalır. Kare düzenini değiştiren (ızgara boyu, şekil) iş köklü değişikliktir; Taner'le konuşulmadan başlanmaz.
6. **Her yeni içerik dolu çiftlikte de düşünülür:** tamamen dolu, en yüksek seviyeli çiftlikte yeri var mı, ulaşılabilir mi, anlamlı mı? `scripts/test/farm.test.ts` içindeki "Uzun ömür" testleri (dolu çiftlik boyutu, oku-yaz bütünlüğü, bilinmeyen alan, arazi büyütme) her değişiklikte geçmeli.
7. **Büyük tasarım değişikliklerinden önce mockup** (PNG) gösterilir, Taner seçer.

Ölçüm (9 Aralık 2026): tamamen dolu çiftlik kaydı yaklaşık 60 KB (Firestore sınırı 1 MB).
