import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { ART } from '../../lib/farmArt';
import { FONT_BODY, FONT_BOLD, RoundButton, SOFT_INK, SOFT_LINE, SOFT_MUTED, SoftButton, SoftClose, SoftPanel } from './FarmUI';

// Çiftlik rehberi: "?" düğmesiyle her zaman açılır. Tanıtım turu yalnızca ilk seviyelerde çıkıyordu;
// sonradan açılan atölye, pazar, sipariş ve ziyaret hiç anlatılmıyordu.
const TOPICS: { art: keyof typeof ART; title: string; lines: string[] }[] = [
  {
    art: 'bugday',
    title: 'Ekim ve hasat',
    lines: [
      'Boş tarlaya dokun, tohumu seç. Parmağını tarlanın üstünde sürükleyerek birçok kareyi tek seferde ekebilirsin.',
      'Ekin olgunlaşınca üstüne dokun ya da sürükleyerek topla; ürün depoya gider.',
    ],
  },
  {
    art: 'm_bugday',
    title: 'Birbirinizin ekinini sulayın',
    lines: [
      'Kendi ektiğini sen sulayamazsın; partnerin sular. Sulanan ekinin kalan süresi yarıya iner.',
      'Birinizin ekip diğerinizin suladığı her hasat "ortak hasat" sayılır. Ortak hasatlar biriktikçe yeni arazi açılır.',
    ],
  },
  {
    art: 'kumes',
    title: 'Hayvanlar',
    lines: [
      'Her hayvanın kendi evi var: tavuk kümeste, koyun ağılda, inek ahırda, keçi keçi ağılında yaşar. Bir eve üç hayvan sığar.',
      'Önce evi dükkândan kur, sonra hayvanı al. Ürünleri (yumurta, süt, yün) hazır olunca eve dokunup topla.',
    ],
  },
  {
    art: 'degirmen',
    title: 'Atölyeler',
    lines: [
      'Atölyeye dokun; üstünde yapabildiği ürünler açılır. Bir ürüne dokununca hangi malzemeden kaç tane gerektiğini ve elinde kaç tane olduğunu görürsün.',
      'Ürünü makinenin üstüne sürükle ya da seçip makineye dokun: sıraya girer. Bitince makineye dokunup topla.',
      'Kilitli ürünlerin altında hangi seviyede açılacağı yazar.',
    ],
  },
  {
    art: 'barn',
    title: 'Depo ve satış',
    lines: [
      'Topladığın her şey depoda birikir. Depo dolunca "Büyüt" ile genişlet.',
      'Depoda bir ürüne dokunup adedini seçerek sat ya da "Hepsini sat" de. Üstteki kutudan ürün adıyla arayabilirsin.',
      'İlk kez elde ettiğin her ürün koleksiyona girer; her beş yeni üründe altın ödülü alırsın.',
      'Soldaki hediye kutusu günlük Plus sandığıdır: günde bir kez altın, tecrübe ve ürün verir.',
    ],
  },
  {
    art: 'sepet_dolu',
    title: 'Siparişler',
    lines: [
      'Sipariş defterindeki ürünleri teslim edince altın ve tecrübe kazanırsın. Beğenmediğin siparişi geçebilirsin.',
      'Haftalık büyük siparişe ikiniz birlikte katkı verirsiniz; tamamlanınca ödülü büyük olur.',
    ],
  },
  {
    art: 'pazar',
    title: 'Çiftçi pazarı ve ziyaret',
    lines: [
      'Çiftçi pazarında ürünlerini başka çiftlere satışa koyabilir, onların koyduklarını oyun altınıyla alabilirsin. Gerçek para kullanılmaz.',
      'Komşu çiftlikleri ziyaret edebilir, tezgâhlarından alışveriş yapabilirsin. Senin çiftliğini de başkaları gezebilir; istemezsen ayarlardan ziyarete kapat.',
      'Hafta sonu pazarında tezgâhı ikiniz birlikte kurarsanız depo bir buçuk katı fiyata satılır.',
    ],
  },
  {
    art: 'balta',
    title: 'Seviye ve arazi',
    lines: [
      'Hasat, üretim ve siparişler tecrübe kazandırır. Seviye atladıkça yeni ekin, hayvan ve atölyeler açılır; üstteki seviye rozetine dokununca sırada ne olduğunu görürsün.',
      'Çevredeki arazi altınla alınır. Üstündeki ağaç ve kayaları balta ve kazmayla temizleyince ekilebilir olur.',
    ],
  },
];

export function FarmGuide({ top }: { top: number }) {
  const [open, setOpen] = useState(false);
  // Pencere ekrandan taşmasın: yüksekliği sayıyla sınırlanır, liste içeride kayar, "Anladım" hep görünür.
  const maxH = Math.round(useWindowDimensions().height * 0.8);
  return (
    <>
      <RoundButton size={40} label="Nasıl oynanır" onPress={() => setOpen(true)} style={{ position: 'absolute', left: 10, top }}>
        <Ionicons name="help" size={22} color={SOFT_INK} />
      </RoundButton>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(20,12,6,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <Pressable style={{ width: '100%', maxWidth: 460 }}>
            <SoftPanel style={{ gap: 10, padding: 16, maxHeight: maxH }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text maxFontSizeMultiplier={1.1} style={{ flex: 1, fontFamily: FONT_BOLD, fontSize: 22, color: SOFT_INK }}>
                  Nasıl oynanır?
                </Text>
                <SoftClose onPress={() => setOpen(false)} />
              </View>
              <ScrollView
                style={{ flexGrow: 0, flexShrink: 1 }}
                contentContainerStyle={{ gap: 12, paddingBottom: 4 }}
                showsVerticalScrollIndicator={false}
              >
                {TOPICS.map((tp) => (
                  <View
                    key={tp.title}
                    style={{
                      flexDirection: 'row',
                      gap: 12,
                      backgroundColor: '#FFFFFF',
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: SOFT_LINE,
                      padding: 12,
                    }}
                  >
                    <Image source={ART[tp.art].src} style={{ width: 46, height: 46 }} resizeMode="contain" />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: FONT_BOLD, fontSize: 16, color: SOFT_INK }}>
                        {tp.title}
                      </Text>
                      {tp.lines.map((ln) => (
                        <Text
                          key={ln}
                          maxFontSizeMultiplier={1.15}
                          style={{ fontFamily: FONT_BODY, fontSize: 13.5, lineHeight: 19, color: SOFT_MUTED }}
                        >
                          {ln}
                        </Text>
                      ))}
                    </View>
                  </View>
                ))}
              </ScrollView>
              <SoftButton label="Anladım" onPress={() => setOpen(false)} />
            </SoftPanel>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
