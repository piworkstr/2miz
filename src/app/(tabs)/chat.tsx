/** @jsxImportSource ../../lib/jsx */
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { BondHeart, BondStreak } from '../../components/BondHeart';
import { CallButton } from '../../components/CallButton';
import { KeyboardSpace, useKeyboardVisible } from '../../components/KeyboardSpace';
import { handFont, inkColor } from '../../components/Polaroid';
import { Loading, Muted } from '../../components/ui';
import { fmt, useVoice, VoicePlayer } from '../../components/Voice';
import {
  addToAlbum,
  addToTrip,
  deleteMessage,
  loadForSearch,
  markRead,
  quoteOf,
  REACTIONS,
  reactToMessage,
  removeFromAlbum,
  reportMessage,
  searchMessages,
  sendMessage,
  sendVoice,
  setTyping,
  usePartnerTyping,
  useMessagePhoto,
  useMessages,
  useVoiceFile,
  type Message,
  type Quote,
} from '../../lib/chat';
import { useWide } from '../../lib/layout';
import { shrink } from '../../lib/photos';
import { setChatOpen } from '../../lib/push';
import { useTrips } from '../../lib/trips';
import { useL } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { tx } from '../../lib/theme';
import { useTheme } from '../../lib/useTheme';

export default function Chat() {
  const t = useTheme();
  const l = useL();
  const { user, couple, partnerName, partnerId, profile, partnerProfile } = useSession();
  // Son 50 mesajla açılır; en üste kaydırınca 50'şer eski mesaj daha yüklenir.
  const [msgMax, setMsgMax] = useState(50);
  const messages = useMessages(couple?.id, msgMax);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [menu, setMenu] = useState<Message | null>(null);
  // Yanıtlanan mesaj (yazı alanının üstünde küçük bir şerit olarak durur).
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  // Arama: açılınca son mesajlar bir kez okunur, yazdıkça telefonda süzülür.
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState('');
  const [pool, setPool] = useState<{ list: Message[]; more: boolean } | null>(null);
  const [poolBusy, setPoolBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const listRef = useRef<FlatList<Message>>(null);
  const pendingJump = useRef<string | null>(null);
  const startY = useRef(0);
  const partnerTyping = usePartnerTyping(couple?.id, partnerId);
  const lastTyping = useRef(0);
  const kbOpen = useKeyboardVisible();
  const voice = useVoice((uri, ms) => {
    if (!couple || !user) return;
    voice.setHint(l('Sesli mesaj gönderiliyor…', 'Sending voice message…'));
    sendVoice(couple.id, user.uid, uri, ms, { to: partnerId, fromName: profile?.name ?? 'Partnerin' })
      .then(() => voice.setHint(''))
      .catch(() => voice.setHint(l('Sesli mesaj gönderilemedi, tekrar dene.', "Couldn't send the voice message, try again.")));
  });

  // Sekme açıkken gelen mesajlar okundu sayılır.
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      setChatOpen(true);
      return () => {
        setFocused(false);
        setChatOpen(false);
        if (couple && user && lastTyping.current) {
          lastTyping.current = 0;
          setTyping(couple.id, user.uid, null);
        }
      };
    }, []),
  );
  const newest = messages?.[0]?.createdAtMs;
  useEffect(() => {
    if (focused && couple && user) markRead(couple.id, user.uid);
  }, [focused, newest, couple?.id, user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ses kaydederken partnere "ses kaydediyor…" gösterilir; 3 saniyede bir tazelenir.
  useEffect(() => {
    if (!couple || !user) return;
    if (!voice.recording) {
      if (lastTyping.current) {
        lastTyping.current = 0;
        setTyping(couple.id, user.uid, null);
      }
      return;
    }
    lastTyping.current = Date.now();
    setTyping(couple.id, user.uid, 'voice');
    const i = setInterval(() => setTyping(couple.id, user.uid, 'voice'), 3000);
    return () => clearInterval(i);
  }, [voice.recording]); // eslint-disable-line react-hooks/exhaustive-deps

  // Aramadan ya da alıntıdan gidilen mesaj henüz yüklü değilse liste büyütülür; yüklenince oraya kaydırılır.
  useEffect(() => {
    const id = pendingJump.current;
    if (!id || !messages || !user) return;
    const i = messages.filter((m) => !m.hiddenFor?.[user.uid]).findIndex((m) => m.id === id);
    if (i < 0) return;
    pendingJump.current = null;
    setTimeout(() => {
      listRef.current?.scrollToIndex({ index: i, viewPosition: 0.5, animated: true });
      setFlash(id);
      setTimeout(() => setFlash((f) => (f === id ? null : f)), 2200);
    }, 250);
  }, [messages, user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user || !couple || messages === null) return <Loading />;
  const uid = user.uid;
  const visible = messages.filter((m) => !m.hiddenFor?.[uid]);

  // Bir mesaja git: yüklüyse kaydır, değilse (kaç mesaj geride olduğu biliniyorsa) listeyi oraya kadar büyüt.
  function jump(id: string, depth?: number) {
    const i = visible.findIndex((m) => m.id === id);
    if (i >= 0) {
      listRef.current?.scrollToIndex({ index: i, viewPosition: 0.5, animated: true });
      setFlash(id);
      setTimeout(() => setFlash((f) => (f === id ? null : f)), 2200);
      return true;
    }
    if (depth === undefined || depth + 30 > 1500) return false;
    pendingJump.current = id;
    setMsgMax(Math.max(msgMax, depth + 30));
    return true;
  }
  async function openSearch(older = false) {
    if (!couple || poolBusy) return;
    setSearch(true);
    setPoolBusy(true);
    try {
      setPool(await loadForSearch(couple.id, older));
    } catch {
      setPool((cur) => cur ?? { list: [], more: false });
    } finally {
      setPoolBusy(false);
    }
  }
  function closeSearch() {
    setSearch(false);
    setQ('');
  }
  const found = search && pool ? searchMessages(pool.list, q, uid) : [];
  const nameOf = (from: string) => (from === uid ? l('Sen', 'You') : partnerName);
  const quoteText = (r: Quote) =>
    r.kind === 'photo' ? l('📷 Fotoğraf', '📷 Photo') : r.kind === 'voice' ? l('🎤 Sesli mesaj', '🎤 Voice message') : r.text;
  const stamp = (ms: number) => {
    const d = new Date(ms);
    const p2 = (n: number) => String(n).padStart(2, '0');
    return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  };

  // Galeriden fotoğraf: seçilen fotoğraf küçültülür ve hemen gönderilir.
  async function pickPhoto() {
    if (!couple || sending) return;
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: true });
      const a = res.canceled ? null : res.assets?.[0];
      if (!a?.uri) return;
      setSending(true);
      voice.setHint(l('Fotoğraf gönderiliyor…', 'Sending photo…'));
      const data = await shrink(a.uri, { width: a.width, height: a.height, orientation: a.exif?.Orientation as number | undefined });
      await sendMessage(
        couple.id,
        uid,
        '',
        data,
        { to: partnerId, fromName: profile?.name ?? 'Partnerin' },
        { live: false, ...(replyTo ? { re: quoteOf(replyTo) } : {}) },
      );
      setReplyTo(null);
      voice.setHint('');
    } catch {
      voice.setHint(l('Fotoğraf gönderilemedi, tekrar dene.', "Couldn't send the photo, try again."));
    } finally {
      setSending(false);
    }
  }
  // Kendi mesajlarının durumu: gönderiliyor → gönderildi (tik) → ulaştı (boş kalp) → okundu (dolu kalp).
  const readAt = (partnerId && couple.lastRead?.[partnerId]) || 0;
  const deliveredAt = Math.max((partnerId && couple.lastDelivered?.[partnerId]) || 0, readAt);
  const statusOf = (m: Message): MsgState =>
    m.pending ? 'sending' : readAt >= m.createdAtMs ? 'read' : deliveredAt >= m.createdAtMs ? 'delivered' : 'sent';

  // Çift dokunma: kalp bırak (tekrar çift dokununca kalkar).
  function react(m: Message, emoji: string) {
    if (!couple) return;
    reactToMessage(couple.id, m, uid, emoji, { to: partnerId, fromName: profile?.name ?? 'Partnerin' }).catch(() => {});
  }

  // Yazarken partnere "yazıyor…" gösterilir (en fazla 3 saniyede bir yazılır).
  function onType(v: string) {
    setText(v);
    if (!couple) return;
    const now = Date.now();
    if (v.trim() && now - lastTyping.current > 3000) {
      lastTyping.current = now;
      setTyping(couple.id, uid, 'text');
    } else if (!v.trim() && lastTyping.current) {
      lastTyping.current = 0;
      setTyping(couple.id, uid, null);
    }
  }

  async function send() {
    if (!text.trim() || sending || !couple) return;
    setSending(true);
    try {
      lastTyping.current = 0;
      setTyping(couple.id, uid, null);
      await sendMessage(
        couple.id,
        uid,
        text,
        null,
        { to: partnerId, fromName: profile?.name ?? 'Partnerin' },
        replyTo ? { re: quoteOf(replyTo) } : {},
      );
      setText('');
      setReplyTo(null);
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.bg }} edges={['top']}>
      <View style={{ paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.colors.border }}>
        {search ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="search" size={20} color={t.colors.muted} />
            <TextInput
              value={q}
              onChangeText={setQ}
              autoFocus
              placeholder={l('Sohbette ara…', 'Search the chat…')}
              placeholderTextColor={t.colors.muted}
              returnKeyType="search"
              style={{
                flex: 1,
                height: 40,
                backgroundColor: t.colors.card,
                borderRadius: 20,
                paddingHorizontal: 14,
                fontSize: 16,
                color: t.colors.text,
                fontFamily: t.fonts.body,
              }}
            />
            <Pressable onPress={closeSearch} hitSlop={10} accessibilityLabel={l('Aramayı kapat', 'Close search')} style={{ padding: 6 }}>
              <Ionicons name="close" size={24} color={t.colors.primary} />
            </Pressable>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar p={partnerProfile} name={partnerName} size={40} />
            <Text
              maxFontSizeMultiplier={1.25}
              style={{ flex: 1, fontFamily: t.fonts.title, fontSize: t.titleSize * 0.8, lineHeight: t.titleSize, color: t.colors.text }}
            >
              {tx(t, partnerName)}
            </Text>
            <Pressable
              onPress={() => openSearch()}
              hitSlop={8}
              accessibilityLabel={l('Sohbette ara', 'Search the chat')}
              style={{ padding: 4 }}
            >
              <Ionicons name="search" size={22} color={t.colors.primary} />
            </Pressable>
            <CallButton where="sohbet" color={t.colors.primary} />
            {kbOpen ? (
              <Pressable
                onPress={() => Keyboard.dismiss()}
                hitSlop={10}
                accessibilityLabel={l('Klavyeyi kapat', 'Hide keyboard')}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: t.colors.primarySoft,
                }}
              >
                <Ionicons name="chevron-down" size={22} color={t.colors.primary} />
              </Pressable>
            ) : (
              <>
                <BondStreak compact />
                <BondHeart box={40} max={30} showLabel={false} />
              </>
            )}
          </View>
        )}
        {search ? (
          <Muted style={{ fontSize: 12, marginTop: 4 }}>
            {poolBusy
              ? l('Mesajlar okunuyor…', 'Reading messages…')
              : !q.trim()
                ? l(`Son ${pool?.list.length ?? 0} mesajda aranır.`, `Searches the last ${pool?.list.length ?? 0} messages.`)
                : l(`${found.length} sonuç`, `${found.length} results`)}
          </Muted>
        ) : partnerTyping ? (
          <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 12, color: t.colors.primary, fontWeight: '600' }}>
            {partnerTyping === 'voice' ? l('🎤 ses kaydediyor…', '🎤 recording audio…') : l('yazıyor…', 'typing…')}
          </Text>
        ) : (
          <Muted style={{ fontSize: 12 }}>{l('Sadece ikiniz görürsünüz.', 'Only the two of you can see this.')}</Muted>
        )}
      </View>

      <View style={{ flex: 1 }}>
        {search && (
          <FlatList
            style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 5, backgroundColor: t.colors.bg }}
            data={found}
            keyExtractor={(m) => m.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ padding: 14, gap: 8, paddingBottom: 340 }}
            ListEmptyComponent={
              q.trim() && !poolBusy ? (
                <Muted style={{ textAlign: 'center', padding: 24 }}>
                  {l('Bu sözcük son mesajlarda geçmiyor.', 'No recent message contains this.')}
                </Muted>
              ) : undefined
            }
            ListFooterComponent={
              pool?.more && !poolBusy ? (
                <Pressable onPress={() => openSearch(true)} style={{ alignItems: 'center', padding: 14 }}>
                  <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.primary, fontSize: 15, fontWeight: '600' }}>
                    {l('Daha eski mesajlarda da ara', 'Search older messages too')}
                  </Text>
                </Pressable>
              ) : poolBusy ? (
                <ActivityIndicator style={{ padding: 14 }} color={t.colors.primary} />
              ) : undefined
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  const ok = jump(
                    item.id,
                    pool?.list.findIndex((m) => m.id === item.id),
                  );
                  if (ok) closeSearch();
                }}
                style={{
                  backgroundColor: t.colors.card,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  gap: 2,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 13, fontWeight: '600', color: t.colors.primary }}>
                    {nameOf(item.from)}
                  </Text>
                  <Muted style={{ fontSize: 12 }}>{stamp(item.createdAtMs)}</Muted>
                </View>
                <Text
                  maxFontSizeMultiplier={1.25}
                  numberOfLines={3}
                  style={{ fontSize: 15, lineHeight: 21, color: t.colors.text, fontFamily: t.fonts.body }}
                >
                  {item.text}
                </Text>
              </Pressable>
            )}
          />
        )}
        <FlatList
          ref={listRef}
          onScrollToIndexFailed={(info) => {
            listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
            setTimeout(() => listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.5, animated: true }), 350);
          }}
          inverted
          onEndReachedThreshold={0.3}
          onEndReached={() => {
            if (messages && messages.length >= msgMax && msgMax < 600) setMsgMax(Math.min(600, msgMax + 50));
          }}
          data={visible}
          keyExtractor={(m) => m.id}
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ padding: 14, gap: 6 }}
          ListHeaderComponent={partnerTyping ? <TypingBubble kind={partnerTyping} name={partnerName} /> : undefined}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', gap: 8, padding: 30, transform: [{ scaleY: -1 }] }}>
              <Ionicons name="chatbubbles-outline" size={36} color={t.colors.primary} />
              <Muted style={{ textAlign: 'center' }}>
                {l(
                  `${partnerName}'e ilk mesajını yaz ya da anlık bir fotoğraf gönder.`,
                  `Write your first message to ${partnerName} or send a live photo.`,
                )}
              </Muted>
            </View>
          }
          renderItem={({ item, index }) => (
            <Bubble
              m={item}
              mine={item.from === uid}
              coupleId={couple.id}
              showTime={index === 0 || visible[index - 1]?.from !== item.from}
              status={item.from === uid ? statusOf(item) : null}
              onLong={() => setMenu(item)}
              onDoubleTap={() => react(item, '❤️')}
              flash={flash === item.id}
              quote={item.re ? { name: nameOf(item.re.from), text: quoteText(item.re) } : null}
              onQuote={() => item.re && jump(item.re.id)}
            />
          )}
        />

        {replyTo && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderTopWidth: 1,
              borderTopColor: t.colors.border,
              backgroundColor: t.colors.card,
            }}
          >
            <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: t.colors.primary }} />
            <View style={{ flex: 1 }}>
              <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 12, fontWeight: '600', color: t.colors.primary }}>
                {replyTo.from === uid
                  ? l('Kendi mesajına yanıt', 'Replying to yourself')
                  : l(`${partnerName} adlı kişiye yanıt`, `Replying to ${partnerName}`)}
              </Text>
              <Text
                maxFontSizeMultiplier={1.25}
                numberOfLines={1}
                style={{ fontSize: 14, color: t.colors.muted, fontFamily: t.fonts.body }}
              >
                {quoteText(quoteOf(replyTo))}
              </Text>
            </View>
            <Pressable onPress={() => setReplyTo(null)} hitSlop={10} accessibilityLabel={l('Yanıtı iptal et', 'Cancel reply')}>
              <Ionicons name="close" size={22} color={t.colors.muted} />
            </Pressable>
          </View>
        )}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 8,
            padding: 10,
            borderTopWidth: replyTo ? 0 : 1,
            borderTopColor: t.colors.border,
            backgroundColor: t.colors.card,
          }}
        >
          {voice.recording ? (
            <View style={{ flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#E53935' }} />
              <Text
                maxFontSizeMultiplier={1.25}
                style={{ fontSize: 16, fontWeight: '600', color: t.colors.text, fontVariant: ['tabular-nums'] }}
              >
                {fmt(voice.ms)}
              </Text>
              <Muted style={{ flex: 1, fontSize: 12 }}>
                {l('Bırakınca gönderilir · iptal için yukarı kaydır', 'Release to send · slide up to cancel')}
              </Muted>
            </View>
          ) : (
            <>
              <Pressable
                onPress={() => router.push('/camera')}
                hitSlop={8}
                accessibilityLabel={l('Anlık fotoğraf gönder', 'Send a live photo')}
                style={{ padding: 8 }}
              >
                <Ionicons name="camera" size={26} color={t.colors.primary} />
              </Pressable>
              <Pressable
                onPress={pickPhoto}
                hitSlop={8}
                accessibilityLabel={l('Galeriden fotoğraf gönder', 'Send a photo from your library')}
                style={{ paddingVertical: 8, paddingRight: 4 }}
              >
                <Ionicons name="image" size={25} color={t.colors.primary} />
              </Pressable>
              <TextInput
                value={text}
                onChangeText={onType}
                placeholder={l('Mesaj yaz…', 'Write a message…')}
                placeholderTextColor={t.colors.muted}
                multiline
                maxLength={1000}
                style={{
                  flex: 1,
                  maxHeight: 120,
                  minHeight: 42,
                  backgroundColor: t.colors.bg,
                  borderRadius: 21,
                  paddingHorizontal: 14,
                  paddingTop: 11,
                  paddingBottom: 11,
                  fontSize: 16,
                  color: t.colors.text,
                  fontFamily: t.fonts.body,
                }}
              />
            </>
          )}
          {text.trim() && !voice.recording ? (
            <Pressable
              onPress={send}
              accessibilityLabel={l('Gönder', 'Send')}
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: text.trim() ? t.colors.primary : t.colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {sending ? <ActivityIndicator color={t.colors.onPrimary} /> : <Ionicons name="send" size={18} color={t.colors.onPrimary} />}
            </Pressable>
          ) : (
            <Pressable
              onPressIn={(e) => {
                startY.current = e.nativeEvent.pageY;
                voice.start();
              }}
              onPressOut={(e) => voice.stop(startY.current - e.nativeEvent.pageY < 60)}
              accessibilityLabel={l('Basılı tutarak sesli mesaj kaydet', 'Hold to record a voice message')}
              style={{
                width: voice.recording ? 54 : 42,
                height: voice.recording ? 54 : 42,
                borderRadius: 27,
                marginTop: voice.recording ? -12 : 0,
                backgroundColor: voice.recording ? '#E53935' : t.colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="mic" size={voice.recording ? 26 : 20} color="#fff" />
            </Pressable>
          )}
        </View>
        {!!voice.hint && (
          <Pressable onPress={() => voice.setHint('')} style={{ paddingHorizontal: 14, paddingBottom: 8, backgroundColor: t.colors.card }}>
            <Muted style={{ fontSize: 12, textAlign: 'center' }}>{voice.hint}</Muted>
          </Pressable>
        )}
        <KeyboardSpace />
      </View>

      <MessageMenu m={menu} uid={uid} coupleId={couple.id} partnerName={partnerName} onClose={() => setMenu(null)} onReply={setReplyTo} />
    </SafeAreaView>
  );
}

// Partner yazarken ya da ses kaydederken listenin en altında beliren balon (üç nokta atar).
function TypingBubble({ kind, name }: { kind: 'text' | 'voice'; name: string }) {
  const t = useTheme();
  const l = useL();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(anim, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [anim]);
  const dot = (i: number) => ({
    opacity: anim.interpolate({
      inputRange: [0, (i + 0.5) / 4, (i + 1.5) / 4, 1],
      outputRange: [0.3, 1, 0.3, 0.3],
      extrapolate: 'clamp' as const,
    }),
  });
  return (
    <View style={{ alignItems: 'flex-start', paddingTop: 4 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          backgroundColor: t.colors.card,
          borderWidth: 1,
          borderColor: t.colors.border,
          borderRadius: 18,
          borderBottomLeftRadius: 4,
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        {kind === 'voice' ? (
          <>
            <Ionicons name="mic" size={16} color={t.colors.primary} />
            <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 13, color: t.colors.muted }}>
              {l(`${name} ses kaydediyor`, `${name} is recording`)}
            </Text>
          </>
        ) : null}
        {[0, 1, 2].map((i) => (
          <Animated.View key={i} style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.colors.primary }, dot(i)]} />
        ))}
      </View>
    </View>
  );
}

type MsgState = 'sending' | 'sent' | 'delivered' | 'read';

// WhatsApp'taki tikler yerine: tik (gönderildi), boş kalp (ulaştı), kırmızı dolu kalp (okundu).
function StatusIcon({ state, size = 13 }: { state: MsgState; size?: number }) {
  const t = useTheme();
  const l = useL();
  const map = {
    sending: { name: 'time-outline', color: t.colors.muted, label: l('Gönderiliyor', 'Sending') },
    sent: { name: 'checkmark', color: t.colors.muted, label: l('Gönderildi', 'Sent') },
    delivered: { name: 'heart-outline', color: t.colors.muted, label: l('Ulaştı', 'Delivered') },
    read: { name: 'heart', color: '#E8516A', label: l('Okundu', 'Read') },
  } as const;
  const s = map[state];
  return <Ionicons name={s.name} size={size} color={s.color} accessibilityLabel={s.label} />;
}

function Bubble({
  m,
  mine,
  coupleId,
  showTime,
  status,
  onLong,
  onDoubleTap,
  flash,
  quote,
  onQuote,
}: {
  m: Message;
  mine: boolean;
  coupleId: string;
  showTime: boolean;
  status: MsgState | null;
  onLong: () => void;
  onDoubleTap: () => void;
  flash?: boolean; // aramadan ya da alıntıdan gelindi: kısa süre vurgulanır
  quote?: { name: string; text: string } | null;
  onQuote?: () => void;
}) {
  const t = useTheme();
  const wide = useWide(); // iPad: balon ekranın yarısını geçmez, polaroid büyür
  const PW = wide ? 300 : 216;
  const lastTap = useRef(0);
  const flashStyle = flash ? { backgroundColor: t.colors.primarySoft, borderRadius: 14 } : null;
  // Yanıtlanan mesajın küçük kopyası; dokununca asıl mesaja gider.
  const quoteBox = (onDark: boolean, wide?: boolean) =>
    quote ? (
      <Pressable
        onPress={onQuote}
        style={{
          margin: 6,
          marginBottom: wide ? 6 : 0,
          paddingHorizontal: 9,
          paddingVertical: 6,
          borderRadius: 10,
          borderLeftWidth: 3,
          borderLeftColor: onDark ? t.colors.onPrimary : t.colors.primary,
          backgroundColor: onDark ? 'rgba(255,255,255,0.2)' : t.colors.primarySoft,
          ...(wide ? { alignSelf: 'stretch' as const, margin: 0 } : {}),
        }}
      >
        <Text
          maxFontSizeMultiplier={1.25}
          style={{ fontSize: 12, fontWeight: '700', color: onDark ? t.colors.onPrimary : t.colors.primary }}
        >
          {quote.name}
        </Text>
        <Text
          maxFontSizeMultiplier={1.25}
          numberOfLines={2}
          style={{
            fontSize: 13,
            lineHeight: 18,
            color: onDark ? t.colors.onPrimary : t.colors.text,
            opacity: 0.85,
            fontFamily: t.fonts.body,
          }}
        >
          {quote.text}
        </Text>
      </Pressable>
    ) : null;
  const tap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      lastTap.current = 0;
      onDoubleTap();
    } else lastTap.current = now;
  };
  const reactions = Object.values(m.reactions ?? {});
  const badge = reactions.length > 0 && (
    <View
      style={{
        flexDirection: 'row',
        gap: 1,
        marginTop: -10,
        marginHorizontal: 10,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 12,
        backgroundColor: t.colors.card,
        borderWidth: 1,
        borderColor: t.colors.border,
        zIndex: 2,
      }}
    >
      {reactions.map((e, i) => (
        <Text maxFontSizeMultiplier={1.25} key={i} style={{ fontSize: 14 }}>
          {e}
        </Text>
      ))}
    </View>
  );
  const photo = useMessagePhoto(coupleId, m.id, m.hasPhoto);
  const dt = new Date(m.createdAtMs);
  const time = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`; // cihaz Intl ayarından bağımsız

  // Fotoğraflar sohbette de polaroid olarak görünür; albüme eklenenlerde küçük bir kalp olur.
  if (m.hasPhoto) {
    return (
      <View style={[{ alignItems: mine ? 'flex-end' : 'flex-start', paddingVertical: 6, paddingHorizontal: 6 }, flashStyle]}>
        {quote && <View style={{ width: PW, marginBottom: 6 }}>{quoteBox(false, true)}</View>}
        <Pressable
          onPress={tap}
          onLongPress={onLong}
          delayLongPress={350}
          style={{
            width: PW,
            backgroundColor: '#FFFFFF',
            padding: 8,
            paddingBottom: 6,
            borderWidth: 1,
            borderColor: '#E9DED8',
            transform: [{ rotate: `${mine ? 2 : -2}deg` }],
            shadowColor: '#000',
            shadowOpacity: 0.14,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 3 },
            elevation: 3,
          }}
        >
          {photo ? (
            <Image
              source={{ uri: `data:image/jpeg;base64,${photo}` }}
              style={{ width: '100%', aspectRatio: 3 / 4, backgroundColor: '#eee' }}
            />
          ) : (
            <View style={{ width: '100%', aspectRatio: 3 / 4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3ECE8' }}>
              <ActivityIndicator color="#E8516A" />
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 6, minHeight: 30 }}>
            <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: handFont, fontSize: 20, color: inkColor }}>
              {time}
            </Text>
            {m.inAlbum && <Ionicons name="bookmark" size={14} color="#E8516A" />}
            {status && <StatusIcon state={status} size={15} />}
          </View>
          {!!m.text && (
            <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: handFont, fontSize: 19, color: inkColor, textAlign: 'center' }}>
              {m.text}
            </Text>
          )}
        </Pressable>
        {badge}
      </View>
    );
  }

  return (
    <View style={[{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 2 }, flashStyle]}>
      <Pressable
        onPress={tap}
        onLongPress={onLong}
        delayLongPress={350}
        style={{
          maxWidth: wide ? '55%' : '78%',
          backgroundColor: mine ? t.colors.primary : t.colors.card,
          borderWidth: mine ? 0 : 1,
          borderColor: t.colors.border,
          borderRadius: 18,
          borderBottomRightRadius: mine ? 4 : 18,
          borderBottomLeftRadius: mine ? 18 : 4,
          overflow: 'hidden',
        }}
      >
        {quoteBox(mine)}
        {m.audioMs ? (
          <VoicePlayer coupleId={coupleId} m={m} mine={mine} />
        ) : (
          <Text
            maxFontSizeMultiplier={1.25}
            style={{
              color: mine ? t.colors.onPrimary : t.colors.text,
              fontSize: 16,
              lineHeight: 22,
              paddingHorizontal: 14,
              paddingVertical: 9,
              fontFamily: t.fonts.body,
            }}
          >
            {m.text}
          </Text>
        )}
      </Pressable>
      {badge}
      {(showTime || status) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginHorizontal: 6 }}>
          {showTime && (
            <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 11, color: t.colors.muted }}>
              {time}
            </Text>
          )}
          {status && <StatusIcon state={status} />}
        </View>
      )}
    </View>
  );
}

// Şikayet nedeni ekibe her zaman Türkçe gider (tr); ekranda kullanıcının dilinde görünür.
const REASONS = [
  { tr: 'Uygunsuz içerik', en: 'Inappropriate content' },
  { tr: 'Taciz ya da tehdit', en: 'Harassment or threats' },
  { tr: 'Rızam olmadan paylaşılan fotoğraf', en: 'A photo shared without my consent' },
  { tr: 'Diğer', en: 'Other' },
];

// Uzun basınca: kendi mesajını silme, partnerin mesajını şikayet etme.
function MessageMenu({
  m,
  uid,
  coupleId,
  partnerName,
  onClose,
  onReply,
}: {
  m: Message | null;
  uid: string;
  coupleId: string;
  partnerName: string;
  onClose: () => void;
  onReply: (m: Message) => void;
}) {
  const t = useTheme();
  const l = useL();
  const [reporting, setReporting] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  // Hedef: genel albüm ('album') ya da daha önce açılmış bir seyahat albümü.
  const [target, setTarget] = useState<string>('album');
  const trips = useTrips(coupleId);

  function close() {
    setReporting(false);
    setDone(false);
    setAdding(false);
    setNote('');
    setErr('');
    setTarget('album');
    onClose();
  }

  async function add() {
    if (!m || busy) return;
    setBusy(true);
    setErr('');
    try {
      if (target === 'album') await addToAlbum(coupleId, m, uid, note);
      else await addToTrip(coupleId, m, uid, target, note);
      close();
    } catch {
      setErr(l('Eklenemedi, tekrar dene.', "Couldn't add it, try again."));
    } finally {
      setBusy(false);
    }
  }

  const { partnerId, profile } = useSession();
  const emojiRow = m && (
    <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 12, paddingVertical: 10 }}>
      {REACTIONS.map((e) => {
        const on = m.reactions?.[uid] === e;
        return (
          <Pressable
            key={e}
            onPress={() => {
              reactToMessage(coupleId, m, uid, e, { to: partnerId, fromName: profile?.name ?? 'Partnerin' }).catch(() => {});
              close();
            }}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? t.colors.primarySoft : 'transparent',
            }}
          >
            <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 26 }}>
              {e}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const replyRow = m
    ? row(l('Yanıtla', 'Reply'), () => {
        onReply(m);
        close();
      })
    : null;
  const albumRow = m?.hasPhoto
    ? m.inAlbum
      ? row(l('Albümden çıkar', 'Remove from album'), async () => {
          if (m) await removeFromAlbum(coupleId, m.id).catch(() => {});
          close();
        })
      : row(l('Albüme ekle', 'Add to album'), () => setAdding(true))
    : null;

  async function report(reason: string) {
    if (!m) return;
    setBusy(true);
    try {
      await reportMessage(coupleId, m, uid, reason);
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  function row(label: string, onPress: () => void, danger?: boolean) {
    return (
      <Pressable
        key={label}
        onPress={onPress}
        style={({ pressed }) => ({
          paddingVertical: 16,
          paddingHorizontal: 20,
          backgroundColor: pressed ? t.colors.primarySoft : 'transparent',
        })}
      >
        <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 16, color: danger ? '#C0392B' : t.colors.text, fontFamily: t.fonts.body }}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <Modal visible={!!m} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable onPress={close} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
          <Pressable
            style={{ backgroundColor: t.colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 34, paddingTop: 8 }}
          >
            {adding ? (
              <View style={{ padding: 20, gap: 12 }}>
                <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 17, fontWeight: '600', color: t.colors.text }}>
                  {l('Albüme anı olarak ekle', 'Add to the album as a memory')}
                </Text>
                {!!trips?.length && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                    keyboardShouldPersistTaps="handled"
                  >
                    {[{ id: 'album', name: l('Genel albüm', 'Main album') }, ...trips].map((tr) => {
                      const on = target === tr.id;
                      return (
                        <Pressable
                          key={tr.id}
                          onPress={() => setTarget(tr.id)}
                          style={{
                            paddingVertical: 8,
                            paddingHorizontal: 14,
                            borderRadius: 18,
                            borderWidth: 1,
                            borderColor: on ? t.colors.primary : t.colors.border,
                            backgroundColor: on ? t.colors.primary : t.colors.bg,
                          }}
                        >
                          <Text maxFontSizeMultiplier={1.25} style={{ fontWeight: '600', color: on ? t.colors.onPrimary : t.colors.text }}>
                            {tr.id === 'album' ? tr.name : `✈️ ${tr.name}`}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
                <Muted>
                  {l(
                    'Polaroidin altına el yazısıyla bir not yaz (istersen boş bırak).',
                    'Write a handwritten note under the polaroid (or leave it blank).',
                  )}
                </Muted>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder={l('Örn. O akşamki gün batımı', 'e.g. That sunset that evening')}
                  placeholderTextColor={t.colors.muted}
                  maxLength={80}
                  autoFocus
                  style={{
                    backgroundColor: t.colors.bg,
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    fontSize: 22,
                    color: t.dark ? t.colors.text : inkColor,
                    fontFamily: handFont,
                  }}
                />
                {!!err && (
                  <Text maxFontSizeMultiplier={1.25} style={{ color: '#C0392B' }}>
                    {err}
                  </Text>
                )}
                <Pressable
                  onPress={add}
                  style={{ backgroundColor: t.colors.primary, borderRadius: 14, paddingVertical: 14, alignItems: 'center' }}
                >
                  {busy ? (
                    <ActivityIndicator color={t.colors.onPrimary} />
                  ) : (
                    <Text maxFontSizeMultiplier={1.25} style={{ color: t.colors.onPrimary, fontSize: 16, fontWeight: '600' }}>
                      {target === 'album' ? l('Albüme ekle', 'Add to album') : l('Seyahat albümüne ekle', 'Add to trip album')}
                    </Text>
                  )}
                </Pressable>
                {row(l('Vazgeç', 'Cancel'), close)}
              </View>
            ) : done ? (
              <View style={{ padding: 20, gap: 8 }}>
                <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 17, fontWeight: '600', color: t.colors.text }}>
                  {l('Şikayetin alındı', 'Report received')}
                </Text>
                <Muted>
                  {l(
                    'Mesaj senin ekranından kaldırıldı ve inceleme için ekibimize iletildi. Kendini güvende hissetmiyorsan Biz ekranından eşleşmeni bitirebilirsin.',
                    "The message was removed from your screen and sent to our team for review. If you don't feel safe, you can end your pairing from the Us screen.",
                  )}
                </Muted>
                {row(l('Tamam', 'OK'), close)}
              </View>
            ) : reporting ? (
              <>
                <Muted style={{ paddingHorizontal: 20, paddingVertical: 10 }}>
                  {l('Neden şikayet ediyorsun?', 'Why are you reporting this?')}
                </Muted>
                {busy ? (
                  <ActivityIndicator style={{ padding: 20 }} color={t.colors.primary} />
                ) : (
                  REASONS.map((r) => row(l(r.tr, r.en), () => report(r.tr)))
                )}
                {row(l('Vazgeç', 'Cancel'), close)}
              </>
            ) : m?.from === uid ? (
              <>
                {emojiRow}
                {replyRow}
                {albumRow}
                {row(
                  l('Mesajı sil', 'Delete message'),
                  async () => {
                    if (m) await deleteMessage(coupleId, m);
                    close();
                  },
                  true,
                )}
                {row(l('Vazgeç', 'Cancel'), close)}
              </>
            ) : (
              <>
                {emojiRow}
                {replyRow}
                {albumRow}
                {row(l(`${partnerName}'in mesajını şikayet et`, `Report ${partnerName}'s message`), () => setReporting(true), true)}
                {row(l('Vazgeç', 'Cancel'), close)}
              </>
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
