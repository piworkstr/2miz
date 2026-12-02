import AsyncStorage from '@react-native-async-storage/async-storage';
import * as H from 'expo-haptics';

// Titreşim sarmalayıcısı: expo-haptics ile aynı adlar, ama kullanıcı titreşimi kapattıysa hiçbir şey yapmaz.
// Seçim telefonda saklanır (çiftlik ayarları: "Titreşim").
const KEY = '2miz.hapticsOff';
let off = false;
AsyncStorage.getItem(KEY)
  .then((v) => (off = v === '1'))
  .catch(() => {});
export const hapticsOff = () => off;
export function setHapticsOff(v: boolean) {
  off = v;
  AsyncStorage.setItem(KEY, v ? '1' : '0').catch(() => {});
}
export const ImpactFeedbackStyle = H.ImpactFeedbackStyle;
export const NotificationFeedbackType = H.NotificationFeedbackType;
export const selectionAsync = () => (off ? Promise.resolve() : H.selectionAsync());
export const impactAsync = (style?: H.ImpactFeedbackStyle) => (off ? Promise.resolve() : H.impactAsync(style));
export const notificationAsync = (type?: H.NotificationFeedbackType) => (off ? Promise.resolve() : H.notificationAsync(type));
