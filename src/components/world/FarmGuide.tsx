import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { ART } from '../../lib/farmArt';
import { useLang } from '../../lib/i18n';
import { FONT_BODY, FONT_BOLD, RoundButton, SOFT_INK, SOFT_LINE, SOFT_MUTED, SoftButton, SoftClose, SoftPanel } from './FarmUI';

// Çiftlik rehberi: "?" düğmesiyle her zaman açılır. Tanıtım turu yalnızca ilk seviyelerde çıkıyordu;
// sonradan açılan atölye, pazar, sipariş ve ziyaret hiç anlatılmıyordu.
type Topic = { title: string; lines: string[] };
const TOPICS: { art: keyof typeof ART; tr: Topic; en: Topic }[] = [
  {
    art: 'bugday',
    tr: {
      title: 'Ekim ve hasat',
      lines: [
        'Boş tarlaya dokun, tohumu seç. Parmağını tarlanın üstünde sürükleyerek birçok kareyi tek seferde ekebilirsin.',
        'Ekin olgunlaşınca üstüne dokun ya da sürükleyerek topla; ürün depoya gider.',
      ],
    },
    en: {
      title: 'Planting and harvest',
      lines: [
        'Tap an empty plot and pick a seed. Drag your finger across the field to plant many plots at once.',
        'When a crop is ripe, tap it or drag across to collect; the harvest goes to your storage.',
      ],
    },
  },
  {
    art: 'm_bugday',
    tr: {
      title: 'Birbirinizin ekinini sulayın',
      lines: [
        'Kendi ektiğini sen sulayamazsın; partnerin sular. Sulanan ekinin kalan süresi yarıya iner.',
        'Birinizin ekip diğerinizin suladığı her hasat "ortak hasat" sayılır. Ortak hasatlar biriktikçe yeni arazi açılır.',
      ],
    },
    en: {
      title: "Water each other's crops",
      lines: [
        "You can't water what you planted yourself; your partner does. Watering cuts the remaining time in half.",
        'Every harvest one of you planted and the other watered counts as a "shared harvest". As shared harvests add up, new land opens.',
      ],
    },
  },
  {
    art: 'kumes',
    tr: {
      title: 'Hayvanlar',
      lines: [
        'Her hayvanın kendi evi var: tavuk kümeste, koyun ağılda, inek ahırda, keçi keçi ağılında yaşar. Bir eve üç hayvan sığar.',
        'Önce evi dükkândan kur, sonra hayvanı al. Ürünleri (yumurta, süt, yün) hazır olunca eve dokunup topla.',
      ],
    },
    en: {
      title: 'Animals',
      lines: [
        'Every animal has its own home: chickens live in the coop, sheep in the pen, cows in the barn, goats in the goat pen. Each home fits three animals.',
        'First build the home from the shop, then buy the animal. When their goods (eggs, milk, wool) are ready, tap the home to collect.',
      ],
    },
  },
  {
    art: 'degirmen',
    tr: {
      title: 'Atölyeler',
      lines: [
        'Atölyeye dokun; üstünde yapabildiği ürünler açılır. Bir ürüne dokununca hangi malzemeden kaç tane gerektiğini ve elinde kaç tane olduğunu görürsün.',
        'Ürünü makinenin üstüne sürükle ya da seçip makineye dokun: sıraya girer. Bitince makineye dokunup topla.',
        'Kilitli ürünlerin altında hangi seviyede açılacağı yazar.',
      ],
    },
    en: {
      title: 'Workshops',
      lines: [
        'Tap a workshop to see what it can make. Tap a product to see which ingredients it needs, how many, and how many you have.',
        'Drag the product onto the machine, or select it and tap the machine: it joins the queue. When it is done, tap the machine to collect.',
        'Locked products show the level at which they open.',
      ],
    },
  },
  {
    art: 'barn',
    tr: {
      title: 'Depo ve satış',
      lines: [
        'Topladığın her şey depoda birikir. Depo dolunca "Büyüt" ile genişlet.',
        'Depoda bir ürüne dokunup adedini seçerek sat ya da "Hepsini sat" de. Üstteki kutudan ürün adıyla arayabilirsin.',
        'İlk kez elde ettiğin her ürün koleksiyona girer; her beş yeni üründe altın ödülü alırsın.',
        'Soldaki hediye kutusu günlük Plus sandığıdır: günde bir kez altın, tecrübe ve ürün verir.',
      ],
    },
    en: {
      title: 'Storage and selling',
      lines: [
        'Everything you collect piles up in storage. When it is full, expand it with "Upgrade".',
        'Tap an item in storage and choose how many to sell, or tap "Sell all". Use the box at the top to search by name.',
        'Every item you get for the first time joins your collection; every five new items earn a gold reward.',
        'The gift box on the left is the daily Plus chest: once a day it gives gold, XP and goods.',
      ],
    },
  },
  {
    art: 'sepet_dolu',
    tr: {
      title: 'Siparişler',
      lines: [
        'Sipariş defterindeki ürünleri teslim edince altın ve tecrübe kazanırsın. Beğenmediğin siparişi geçebilirsin.',
        'Haftalık büyük siparişe ikiniz birlikte katkı verirsiniz; tamamlanınca ödülü büyük olur.',
      ],
    },
    en: {
      title: 'Orders',
      lines: [
        "Deliver the goods in the order book to earn gold and XP. You can skip an order you don't like.",
        'You both chip in to the big weekly order; finishing it brings a big reward.',
      ],
    },
  },
  {
    art: 'pazar',
    tr: {
      title: 'Çiftçi pazarı ve ziyaret',
      lines: [
        'Çiftçi pazarında ürünlerini başka çiftlere satışa koyabilir, onların koyduklarını oyun altınıyla alabilirsin. Gerçek para kullanılmaz.',
        'Komşu çiftlikleri ziyaret edebilir, tezgâhlarından alışveriş yapabilirsin. Senin çiftliğini de başkaları gezebilir; istemezsen ayarlardan ziyarete kapat.',
        'Hafta sonu pazarında tezgâhı ikiniz birlikte kurarsanız depo bir buçuk katı fiyata satılır.',
      ],
    },
    en: {
      title: "Farmers' market and visits",
      lines: [
        "At the farmers' market you can put your goods up for other couples and buy theirs with game gold. No real money is used.",
        "You can visit neighbouring farms and shop at their stalls. Others can stroll around your farm too; if you'd rather not, close it to visits in settings.",
        'If you both set up the stall together at the weekend market, your storage sells for one and a half times the price.',
      ],
    },
  },
  {
    art: 'balta',
    tr: {
      title: 'Seviye ve arazi',
      lines: [
        'Hasat, üretim ve siparişler tecrübe kazandırır. Seviye atladıkça yeni ekin, hayvan ve atölyeler açılır; üstteki seviye rozetine dokununca sırada ne olduğunu görürsün.',
        'Çevredeki arazi altınla alınır. Üstündeki ağaç ve kayaları balta ve kazmayla temizleyince ekilebilir olur.',
      ],
    },
    en: {
      title: 'Levels and land',
      lines: [
        "Harvests, production and orders earn XP. Each level opens new crops, animals and workshops; tap the level badge at the top to see what's next.",
        'Surrounding land is bought with gold. Clear its trees and rocks with the axe and pickaxe to make it plantable.',
      ],
    },
  },
];

export function FarmGuide({ top }: { top: number }) {
  const [open, setOpen] = useState(false);
  const { lang } = useLang();
  const l = (tr: string, en: string) => (lang === 'en' ? en : tr);
  // Pencere ekrandan taşmasın: yüksekliği sayıyla sınırlanır, liste içeride kayar, "Anladım" hep görünür.
  const maxH = Math.round(useWindowDimensions().height * 0.8);
  return (
    <>
      <RoundButton
        size={40}
        label={l('Nasıl oynanır', 'How to play')}
        onPress={() => setOpen(true)}
        style={{ position: 'absolute', left: 10, top }}
      >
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
                  {l('Nasıl oynanır?', 'How to play')}
                </Text>
                <SoftClose onPress={() => setOpen(false)} />
              </View>
              <ScrollView
                style={{ flexGrow: 0, flexShrink: 1 }}
                contentContainerStyle={{ gap: 12, paddingBottom: 4 }}
                showsVerticalScrollIndicator={false}
              >
                {TOPICS.map(({ art, ...v }) => ({ art, ...v[lang] })).map((tp) => (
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
              <SoftButton label={l('Anladım', 'Got it')} onPress={() => setOpen(false)} />
            </SoftPanel>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
