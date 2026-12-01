/** @jsxImportSource ../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Image, Pressable, Text, View, type ImageSourcePropType } from 'react-native';
import { Avatar } from '../components/Avatar';
import { DreamBoard } from '../components/DreamBoard';
import { LinearGradient } from 'expo-linear-gradient';
import { SceneScreen } from '../components/SceneScreen';
import { Card, Muted, T } from '../components/ui';
import { DART } from '../lib/dreamArt';
import { bay, BAYS, BOATS, homeOf, HOUSE_LV, houseLevel, seaOf } from '../lib/dreams';
import { farmOf, farmSummary, levelOf, xpOf } from '../lib/farm';
import { ART } from '../lib/farmArt';
import { useOpenScene } from '../lib/scenes';
import { useSession } from '../lib/session';
import { useTheme } from '../lib/useTheme';

// Hayalimiz: ortak hayal panosu ve hayal dünyaları. Hayal defteri (sahne sayfaları) dünyalar açılana kadar gizli.
// Eski açıklama: çiftin gerçek hayali, hedef yılı ve hayal dünyaları. Altın dünyalarda ortak.
// Mavi Yolculuk ve Sahilde Ev yayında kapalı; üzerinde çalışılıp en iyi hâliyle açılacak.
const WORLDS_OPEN = false;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const FARM_IMG = require('../../assets/home/ciftlik.webp');
// Her dünyada yapılan şeyler gerçek hayatta yapılabilecek şeylerdir; birlikte yaşanan her sahne hayal defterine bir sayfa olur.
export default function DreamsScreen() {
  const t = useTheme();
  const { user, couple, profile, partnerProfile, partnerName } = useSession();
  const openSea = useOpenScene(couple?.id, 'sea');
  const openHome = useOpenScene(couple?.id, 'home');
  const openFarm = useOpenScene(couple?.id, 'farm');
  if (!user || !couple) return null;

  const farm = farmOf(couple);
  const sea = seaOf(couple);
  const home = homeOf(couple);
  const sum = farmSummary(farm, user.uid);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const waitLine = (s: { by: string } | null | undefined, who: string) =>
    s ? (s.by === user!.uid ? `${partnerName} bekleniyor…` : `${partnerName} seni ${who} çağırıyor 💛`) : null;

  const world = (
    href: '/garden' | '/dream/sea' | '/dream/house',
    img: ImageSourcePropType,
    bg: string,
    title: string,
    line: string,
    stat: string,
    wait?: string | null,
  ) => (
    <Pressable key={href} onPress={() => router.push(href)}>
      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 10 }}>
        <View
          style={{
            width: 96,
            height: 84,
            borderRadius: 14,
            backgroundColor: bg,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Image source={img} style={{ width: 84, height: 74 }} resizeMode="contain" />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T style={{ fontWeight: '700', fontSize: 16 }}>{title}</T>
          <Muted style={{ fontSize: 12, lineHeight: 16 }}>{line}</Muted>
          <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 12, fontWeight: '800', color: wait ? '#E8516A' : t.colors.primary }}>
            {wait ?? stat}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.colors.muted} />
      </Card>
    </Pressable>
  );

  return (
    <SceneScreen
      scene="hayal"
      title="Hayalimiz"
      onLeft={close}
      right={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: '#FFF3C4',
            borderRadius: 999,
            paddingVertical: 4,
            paddingLeft: 4,
            paddingRight: 10,
          }}
        >
          <Image source={ART.coin.src} style={{ width: 24, height: 21 }} />
          <Text maxFontSizeMultiplier={1.25} style={{ fontWeight: '900', color: '#7A5A00', fontSize: 15 }}>
            {farm.coins.toLocaleString('tr-TR')}
          </Text>
        </View>
      }
    >
      <DreamBoard couple={couple} uid={user.uid} />

      {/* çiftlik: resimli şerit, oyun olduğu belli */}
      <Pressable onPress={() => router.push('/garden')} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
        <View style={{ height: 124, borderRadius: 22, overflow: 'hidden', backgroundColor: '#5C8A4A' }}>
          <Image source={FARM_IMG} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />
          <LinearGradient
            colors={['rgba(20,30,16,0)', 'rgba(20,30,16,0.72)']}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 86 }}
          />
          <View
            style={{
              position: 'absolute',
              left: 12,
              top: 10,
              backgroundColor: 'rgba(255,255,255,0.94)',
              borderRadius: 10,
              paddingHorizontal: 8,
              paddingVertical: 2,
            }}
          >
            <Text maxFontSizeMultiplier={1.0} style={{ fontSize: 10, fontWeight: '800', color: '#2E8B6A' }}>
              OYUN
            </Text>
          </View>
          <View style={{ position: 'absolute', left: 14, right: 14, bottom: 10 }}>
            <Text maxFontSizeMultiplier={1.2} style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>
              Bizim Çiftlik
            </Text>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ color: '#EBF5EB', fontSize: 12.5 }}>
              {waitLine(openFarm, 'hasada') ??
                `Seviye ${levelOf(xpOf(farm)).level} · ${sum.fields} tarla${sum.ready ? ` · ${sum.ready} hazır` : ''}`}
            </Text>
          </View>
        </View>
      </Pressable>
      {WORLDS_OPEN && (
        <>
          {world(
            '/dream/sea',
            DART[sea.boat].src,
            '#4FA8D8',
            'Mavi Yolculuk',
            'Göcek’ten Kaş’a gerçek koylar. Yüzün, balık tutun, güvertede yemek yiyin, kumsalda kamp kurun.',
            sea.trip
              ? `${bay(sea.trip.to).name} yolunda ⛵`
              : `${sea.boatName} · ${Object.keys(sea.visited).length}/${BAYS.length} koy · ${BOATS[sea.boat].name}`,
            waitLine(openSea, 'koya'),
          )}
          {world(
            '/dream/house',
            DART[HOUSE_LV[houseLevel(home) - 1].art as keyof typeof DART].src,
            '#E99AB8',
            'Sahilde Ev',
            'Küçük beyaz evden begonvilli villaya. Sabah kahvesi, mangal akşamı, yıldızların altında bir dilek.',
            `${HOUSE_LV[houseLevel(home) - 1].name} · ${home.huzur} huzur`,
            waitLine(openHome, 'eve'),
          )}
        </>
      )}
    </SceneScreen>
  );
}
