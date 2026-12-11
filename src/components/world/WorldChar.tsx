import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Text, View, type ImageSourcePropType } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { artBody, avatarHeadSvg } from '../../lib/avatar';
import { ArtAvatar } from '../ArtAvatar';
import type { Profile } from '../../lib/session';

// Hayal dünyalarındaki karakter: tam boy. Gövde dünyaya göre çizilmiş bir kıyafet (çiftlikte tulum),
// baş kişinin kendi avatarı. Yürürken adım kareleri değişir. (x, y) ayakların bastığı nokta, dünya koordinatında.
export const WALK_SPEED = 0.13; // px / ms (sakin bir yürüyüş)

type Frames = { stand: ImageSourcePropType; a: ImageSourcePropType; b: ImageSourcePropType; ratio: number };
const BODY: Record<'m' | 'f', Frames> = {
  m: {
    stand: require('../../../assets/farm/body_m0.webp'),
    a: require('../../../assets/farm/body_m1.webp'),
    b: require('../../../assets/farm/body_m2.webp'),
    ratio: 1.34,
  },
  f: {
    stand: require('../../../assets/farm/body_f0.webp'),
    a: require('../../../assets/farm/body_f1.webp'),
    b: require('../../../assets/farm/body_f2.webp'),
    ratio: 1.376,
  },
};
const FEM_TOPS = new Set([
  'bob',
  'bun',
  'curly',
  'curvy',
  'straight01',
  'straight02',
  'straightAndStrand',
  'longButNotTooLong',
  'bigHair',
  'miaWallace',
  'frida',
  'froBand',
  'hijab',
]);
// Gövde seçimi: profilde cinsiyet belirtilmişse o; belirtilmemişse avatarın saç ve sakalından çıkarılır.
export function bodyOf(profile: Profile | null | undefined): 'm' | 'f' {
  if (profile?.gender) return profile.gender;
  const a = profile?.avatar;
  if (a?.kind === 'art') return artBody(a.opts);
  if (a?.kind === 'drawn') {
    if (a.opts.facialHair && a.opts.facialHair !== 'none') return 'm';
    if (FEM_TOPS.has(a.opts.top)) return 'f';
  }
  return 'm';
}

// Karakter binalara göre iri duruyordu: ölçüler %80'e indirildi (ölçekleme dönüşümü bulanıklaştırdığı için gerçek ölçüyle).
const BODY_H = 32; // gövde yüksekliği (dünya px)
const HEAD_W = 31; // baş genişliği
const HEAD_H = (HEAD_W * 200) / 280; // avatarHeadSvg viewBox 280×200
const NECK = 5.6; // başın gövde üstüne bindiği miktar (boyun kütüğünü örter)

export function WorldChar({
  profile,
  name,
  x,
  y,
  z,
  tag,
  say,
  tool,
  hop,
  onArrive,
  via,
  beanie,
  scarf,
}: {
  profile: Profile | null | undefined;
  name: string;
  x: number;
  y: number;
  z: number;
  tag?: string;
  say?: string;
  tool?: React.ReactNode;
  hop?: boolean; // sevinçle zıplar (teslim alan çift)
  onArrive?: () => void;
  via?: { x: number; y: number; z?: number }[]; // hedefe giderken uğranacak ara noktalar (binaların çevresinden dolaşmak için); yoksa düz yürür
  beanie?: string; // şenlik: avatarın kendi bere katmanı bu renkte takılır (başa oturan çizim). Yalnız çiftlikte; profile dokunmaz.
  scarf?: { src: ImageSourcePropType; h: number }; // şenlik: boyna atkı
}) {
  const pos = useRef(new Animated.ValueXY({ x, y })).current;
  const cur = useRef({ x, y });
  const [walking, setWalking] = useState(false);
  const [step, setStep] = useState(0); // 0 duruş, 1/2 adım
  const [flip, setFlip] = useState(false);
  const arrive = useRef(onArrive);
  arrive.current = onArrive;
  // Yürürken derinlik: yolun önde kalan ucuna göre çizilir. Aksi hâlde arkaya doğru yürürken hedefin derinliği hemen
  // uygulanır ve karakter geçtiği tarlaların, ekinlerin altında kalır.
  const zSettled = useRef(z);
  const zNow = useRef(z);
  zNow.current = z;
  const viaRef = useRef(via);
  viaRef.current = via;
  const [zWalk, setZWalk] = useState<number | null>(null);

  useEffect(() => {
    const d = Math.hypot(x - cur.current.x, y - cur.current.y);
    if (d < 2) {
      zSettled.current = zNow.current;
      arrive.current?.();
      return;
    }
    setWalking(true);
    // Ara noktalar varsa sırayla onlardan geçer (binanın içinden değil çevresinden); her parçada yüzünü gidiş yönüne çevirir.
    const pts: { x: number; y: number; z?: number }[] = [...(viaRef.current ?? []), { x, y, z: zNow.current }];
    let zAt = zSettled.current;
    let stopped = false;
    let anim: Animated.CompositeAnimation | null = null;
    const done = (finished: boolean) => {
      cur.current = finished ? { x, y } : cur.current;
      setWalking(false);
      zSettled.current = zNow.current;
      setZWalk(null);
      if (finished) arrive.current?.();
    };
    const go = (k: number) => {
      const p = pts[k];
      const seg = Math.hypot(p.x - cur.current.x, p.y - cur.current.y);
      if (seg > 1) setFlip(p.x < cur.current.x);
      // katman: parçanın iki ucundan öndeki (binanın arkasından geçerken arkada, önünden geçerken önde görünür)
      const zTo = p.z ?? zNow.current;
      setZWalk(Math.max(zAt, zTo));
      zAt = zTo;
      anim = Animated.timing(pos, {
        toValue: p,
        duration: Math.max(k === pts.length - 1 && pts.length === 1 ? 250 : 60, seg / WALK_SPEED),
        easing: Easing.linear,
        useNativeDriver: true,
      });
      anim.start(({ finished }) => {
        if (stopped) return;
        if (!finished) return done(false);
        cur.current = p;
        if (k < pts.length - 1) go(k + 1);
        else done(true);
      });
    };
    go(0);
    return () => {
      stopped = true;
      anim?.stop();
      // yarıda kesildiyse bulunduğu yer tam bilinmez; son varılan ara nokta esas alınır
    };
  }, [x, y, pos]);

  // Adım kareleri: yürürken sol/sağ adım dönüşümlü
  useEffect(() => {
    if (!walking) {
      setStep(0);
      return;
    }
    let k = 1;
    setStep(1);
    const id = setInterval(() => {
      k = k === 1 ? 2 : 1;
      setStep(k);
    }, 170);
    return () => clearInterval(id);
  }, [walking]);

  // Sevinç zıplaması: açıkken kısa sıçramalar döner.
  const jump = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!hop) {
      jump.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(jump, { toValue: -9, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(jump, { toValue: 0, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.delay(120),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [hop, jump]);

  const a = profile?.avatar;
  const body = BODY[bodyOf(profile)];
  const bodyW = BODY_H / body.ratio;
  const src = step === 0 ? body.stand : step === 1 ? body.a : body.b;
  const total = BODY_H + HEAD_H - NECK;
  const bob = step === 0 ? 0 : -1.5;

  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, zIndex: zWalk ?? z, transform: pos.getTranslateTransform() }}
    >
      <View
        style={{
          position: 'absolute',
          left: -14,
          top: -5,
          width: 28,
          height: 10,
          borderRadius: 14,
          backgroundColor: 'rgba(30,50,10,0.28)',
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: -30,
          top: -total - 1,
          width: 60,
          height: total,
          alignItems: 'center',
          transform: [{ translateY: jump }, { scaleX: flip ? -1 : 1 }],
        }}
      >
        {/* gövde: ayaklar (x, y) noktasında */}
        <Image source={src} style={{ position: 'absolute', bottom: 0, width: bodyW, height: BODY_H }} resizeMode="contain" />
        {/* baş: boyun kütüğünün üstüne oturur */}
        <View style={{ position: 'absolute', top: bob, width: HEAD_W, height: HEAD_H, alignItems: 'center', justifyContent: 'flex-end' }}>
          {a?.kind === 'art' ? (
            <ArtAvatar
              // Bere, avatarın başa göre çizilmiş kendi katmanıdır; üstüne yapıştırma değil. Başörtüsü olan değiştirilmez.
              opts={beanie && a.opts.head !== 'k_basortu' ? { ...a.opts, head: 'k_bere', clothColor: beanie } : a.opts}
              size={HEAD_W * 1.15}
              variant="head"
              style={{ marginBottom: -HEAD_W * 0.12 }}
            />
          ) : a?.kind === 'drawn' ? (
            <SvgXml xml={avatarHeadSvg(a.opts)} width={HEAD_W} height={HEAD_H} />
          ) : a?.kind === 'photo' ? (
            <Image
              source={{ uri: `data:image/jpeg;base64,${a.photo}` }}
              style={{ width: HEAD_H, height: HEAD_H, borderRadius: HEAD_H / 2, borderWidth: 2, borderColor: '#fff' }}
            />
          ) : (
            <View
              style={{
                width: HEAD_H,
                height: HEAD_H,
                borderRadius: HEAD_H / 2,
                backgroundColor: '#FDE7EA',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: '#fff',
              }}
            >
              <Text maxFontSizeMultiplier={1.0} style={{ color: '#E8516A', fontWeight: '800', fontSize: 15 }}>
                {(name || '?').slice(0, 1).toLocaleUpperCase('tr-TR')}
              </Text>
            </View>
          )}
        </View>
        {/* bere: baştan geniştir, kenarı kaşların hemen üstüne iner; baş berenin içinde kalır. Ölçüler gerçek baş çizimiyle denenerek bulundu
            (DİKKAT: baş karesi kutudan yukarı taşmaz; üstü y≈-3,7'de başlar, y≈32'ye iner, kaşlar y≈15, çene y≈29.
            Ekran görüntülerinden ölçüldü; önizleme betiği scripts/ciftlik/char.py bu yerleşimi kullanır). */}
        {/* atkı: boyna sarılıdır, uçları göğüsten aşağı sarkar. Başın ÖNÜNDE çizilir ve çenenin hemen altını örter (bu çizimde boyun başın arkasında kalır;
            atkı başla gövdenin birleştiği yere oturmazsa aşağıda, gövdede asılı görünür). */}
        {!!scarf && (
          <Image
            source={scarf.src}
            style={{ position: 'absolute', top: bob + 26.5, width: HEAD_W * 0.6, height: HEAD_W * 0.6 * scarf.h * 0.84 }}
            resizeMode="stretch"
          />
        )}
        {tool}
      </Animated.View>
      {!!tag && (
        <View style={{ position: 'absolute', top: -total - 18, left: -40, width: 80, alignItems: 'center' }}>
          <Text
            maxFontSizeMultiplier={1.0}
            style={{
              color: '#fff',
              fontSize: 10,
              fontWeight: '800',
              backgroundColor: 'rgba(43,29,34,0.72)',
              paddingHorizontal: 6,
              borderRadius: 8,
              overflow: 'hidden',
            }}
          >
            {tag}
          </Text>
        </View>
      )}
      {!!say && (
        <View style={{ position: 'absolute', top: -total - 42, left: -90, width: 180, alignItems: 'center' }}>
          <Text
            maxFontSizeMultiplier={1.0}
            style={{
              backgroundColor: '#fff',
              color: '#2B1D22',
              fontSize: 11,
              fontWeight: '800',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 10,
              overflow: 'hidden',
            }}
          >
            {say}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}
