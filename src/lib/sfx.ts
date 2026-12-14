import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from './haptics';

// Küçük oyun sesleri. Telefon sessizdeyse çalmaz (iOS varsayılanı); ses çıkmasa da hafif titreşim verir.
const SRC = {
  tas: require('../../assets/sfx/tas.wav'),
  kir: require('../../assets/sfx/kir.wav'),
  zar: require('../../assets/sfx/zar.wav'),
  // çiftlik
  topla: require('../../assets/sfx/topla.wav'),
  ek: require('../../assets/sfx/ek.wav'),
  altin: require('../../assets/sfx/altin.wav'),
  seviye: require('../../assets/sfx/seviye.wav'),
  sulama: require('../../assets/sfx/c_sulama.mp3'),
  uretim: require('../../assets/sfx/c_uretim.mp3'),
  hazir: require('../../assets/sfx/c_hazir.mp3'),
  satinal: require('../../assets/sfx/c_satinal.mp3'),
  // hayvanlar ve çevre (ara sıra, kısık)
  tavuk: require('../../assets/sfx/c_tavuk.mp3'),
  inek: require('../../assets/sfx/c_inek.mp3'),
  koyun: require('../../assets/sfx/c_koyun.mp3'),
  keci: require('../../assets/sfx/c_keci.mp3'),
  kopek: require('../../assets/sfx/c_kopek.mp3'),
  kus: require('../../assets/sfx/c_kus.mp3'),
  // Amiral Battı
  a_top: require('../../assets/sfx/a_top.wav'),
  a_su: require('../../assets/sfx/a_su.wav'),
  a_isabet: require('../../assets/sfx/a_isabet.wav'),
  a_batis: require('../../assets/sfx/a_batis.wav'),
  a_zafer: require('../../assets/sfx/a_zafer.wav'),
  a_yenilgi: require('../../assets/sfx/a_yenilgi.wav'),
} as const;
export type Sfx = keyof typeof SRC;

const players: Partial<Record<Sfx, AudioPlayer>> = {};

// Ses kapatılabilir (işte, okulda); seçim telefonda saklanır. Titreşim açık kalır.
const KEY = '2miz.sfxMuted';
let muted = false;
AsyncStorage.getItem(KEY)
  .then((v) => (muted = v === '1'))
  .catch(() => {});
export const sfxMuted = () => muted;
export function setSfxMuted(m: boolean) {
  muted = m;
  AsyncStorage.setItem(KEY, m ? '1' : '0').catch(() => {});
}

// Hayvan ve çevre sesleri arka planda kalır: kısık çalar ve art arda binmez.
const VOL: Partial<Record<Sfx, number>> = {
  tavuk: 0.3,
  inek: 0.3,
  koyun: 0.3,
  keci: 0.3,
  kopek: 0.45,
  kus: 0.28,
  sulama: 0.5,
  uretim: 0.55,
  hazir: 0.6,
  satinal: 0.6,
  a_top: 0.7,
  a_su: 0.6,
  a_isabet: 0.75,
  a_batis: 0.8,
  a_zafer: 0.7,
  a_yenilgi: 0.6,
};
let lastAmbient = 0;
// Ara sıra çalan ortam sesi: en az gap ms arayla, o da şansa bağlı. Çalındıysa true döner.
export function sfxAmbient(name: Sfx, chance = 1, gap = 7000) {
  const t = Date.now();
  if (muted || t - lastAmbient < gap || Math.random() > chance) return false;
  lastAmbient = t;
  sfx(name);
  return true;
}

export function sfx(name: Sfx) {
  try {
    if (muted) throw new Error('sessiz');
    const p = (players[name] ??= createAudioPlayer(SRC[name]));
    p.volume = VOL[name] ?? (name === 'tas' ? 0.6 : name === 'topla' || name === 'ek' ? 0.45 : 0.8);
    p.seekTo(0);
    p.play();
  } catch {
    /* ses çalamıyorsa oyun yine sürer */
  }
  if (name === 'kir') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  else if (name === 'tas') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
