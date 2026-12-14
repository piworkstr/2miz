import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SIZE, cellOf, cellsOf, deadWater, fits, isSunk, markOf, randomFleet, validFleet, type Ship } from '../../lib/amiral';
import { botAmiral, fireAmiral, partnerJoined, placeFleet, type GameProps } from '../../lib/games';
import * as Haptics from '../../lib/haptics';
import { useL } from '../../lib/i18n';
import { setGameOpen } from '../../lib/push';
import { useSession } from '../../lib/session';
import { useTheme } from '../../lib/useTheme';
import { Button, Card, Muted } from '../ui';
import { Done, ResultHeader, useFinishOnce } from './shared';

// Amiral Battı: önce filo dizilir (gemiye dokun, sonra kareye dokun; seçili gemiye tekrar dokununca döner),
// sonra sırayla atış yapılır. İsabet ettiren tekrar atar. Partner katılana kadar karşı tarafı Usta oynar.

const SEA = '#DCEEF7';
const SEA_EDGE = '#BFD9E8';
const SHIP = '#5B6E86';
const HIT = '#C8553D';
const HIT_SOFT = '#F1B9A8';
const SUNK = '#7A2E22';
const DOT = '#7FA7BF';
const GOLD = '#E0A93B';

type CellLook = { ship?: boolean; mark?: '' | 'iska' | 'isabet' | 'batti'; dead?: boolean; ring?: boolean };

function Board({
  cell,
  look,
  onCell,
  disabled,
}: {
  cell: number;
  look: (i: number) => CellLook;
  onCell?: (i: number) => void;
  disabled?: boolean;
}) {
  const gap = cell >= 24 ? 3 : 2;
  const rows = [];
  for (let r = 0; r < SIZE; r++) {
    const row = [];
    for (let c = 0; c < SIZE; c++) {
      const i = cellOf(r, c);
      const k = look(i);
      const bg = k.mark === 'batti' ? SUNK : k.mark === 'isabet' ? (k.ship ? HIT : HIT_SOFT) : k.ship ? SHIP : SEA;
      const inner =
        k.mark === 'isabet' || k.mark === 'batti' ? (
          <Text
            maxFontSizeMultiplier={1.0}
            style={{ color: '#fff', fontWeight: '800', fontSize: Math.max(9, cell * 0.42), lineHeight: cell * 0.55 }}
          >
            ✕
          </Text>
        ) : k.mark === 'iska' || k.dead ? (
          <View
            style={{
              width: Math.max(4, cell * 0.24),
              height: Math.max(4, cell * 0.24),
              borderRadius: cell,
              backgroundColor: DOT,
              opacity: k.mark === 'iska' ? 1 : 0.4,
            }}
          />
        ) : null;
      const style = {
        width: cell,
        height: cell,
        borderRadius: Math.max(3, cell * 0.14),
        backgroundColor: bg,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
        borderWidth: k.ring ? 2.5 : 0,
        borderColor: GOLD,
      };
      row.push(
        onCell ? (
          <Pressable key={c} disabled={disabled} onPress={() => onCell(i)} style={style}>
            {inner}
          </Pressable>
        ) : (
          <View key={c} style={style}>
            {inner}
          </View>
        ),
      );
    }
    rows.push(
      <View key={r} style={{ flexDirection: 'row', gap }}>
        {row}
      </View>,
    );
  }
  return <View style={{ alignSelf: 'center', gap, padding: gap + 2, borderRadius: 14, backgroundColor: SEA_EDGE }}>{rows}</View>;
}

// Filodan geriye kalanlar: batan gemiler soluk.
function FleetRow({ label, fleet, shots }: { label: string; fleet: Ship[]; shots: number[] }) {
  const sorted = [...fleet].sort((a, b) => b.len - a.len);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 }}>
      <Muted style={{ fontSize: 12 }}>{label}</Muted>
      {sorted.map((s, k) => (
        <View key={k} style={{ flexDirection: 'row', gap: 2, opacity: isSunk(s, shots) ? 0.25 : 1 }}>
          {Array.from({ length: s.len }, (_, j) => (
            <View key={j} style={{ width: 10, height: 10, borderRadius: 2.5, backgroundColor: SHIP }} />
          ))}
        </View>
      ))}
    </View>
  );
}

export function Amiral({ game, coupleId, uid, partnerId, partnerName }: GameProps) {
  const t = useTheme();
  const l = useL();
  const { couple } = useSession();
  const am = game.amiral!;
  const other = uid === game.from ? game.to : game.from;
  const solo = !partnerJoined(game);
  const rival = solo && uid === game.from ? l('Usta', 'the Master') : partnerName;
  const myFleet = am.fleets[uid];
  const theirFleet = am.fleets[other] ?? [];
  const myShots = am.shots[uid] ?? [];
  const theirShots = am.shots[other] ?? [];
  const over = !!am.winner;
  const myTurn = am.turn === uid && !over;

  const [w, setW] = useState(0);
  const big = w ? Math.floor((w - 10 - 9 * 3) / SIZE) : 30;

  // ---- Filo dizme ----
  const canReplace = !over && theirShots.length === 0; // bana atış yapılmadıysa filomu değiştirebilirim
  const [editing, setEditing] = useState(false);
  const placing = !over && (!am.ready[uid] || (editing && canReplace));
  const [ships, setShips] = useState<Ship[]>(() => myFleet ?? randomFleet());
  const [sel, setSel] = useState<number | null>(null);
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setGameOpen(game.id);
    return () => setGameOpen(null);
  }, [game.id]);

  useFinishOnce(over, game, coupleId, uid);

  // Usta: partner katılmadıysa ve sıra ondaysa, kuranın telefonu atışı yaptırır (her atışta bir kez).
  const botTurn = solo && uid === game.from && am.turn === game.to && !over && !!am.ready[uid];
  const botKey = theirShots.length;
  useEffect(() => {
    if (!botTurn) return;
    const tm = setTimeout(() => botAmiral(coupleId, game.id).catch(() => {}), 1200);
    return () => clearTimeout(tm);
  }, [botTurn, botKey, coupleId, game.id]);

  // Hangi deniz büyük görünsün: sıra bendeyse rakibinki, değilse benimki. Elle değiştirilebilir; sıra değişince sıfırlanır.
  const [pick, setPick] = useState<'onlar' | 'ben' | null>(null);
  useEffect(() => setPick(null), [am.turn]);
  const view = pick ?? (myTurn ? 'onlar' : 'ben');

  const dead = useMemo(() => deadWater(theirFleet, myShots), [theirFleet, myShots]);

  function tapPlace(i: number) {
    setHint('');
    const hitIdx = ships.findIndex((s) => cellsOf(s).includes(i));
    if (hitIdx >= 0 && hitIdx !== sel) {
      setSel(hitIdx);
      Haptics.selectionAsync();
      return;
    }
    if (sel === null) return;
    const cur = ships[sel];
    const others = ships.filter((_, j) => j !== sel);
    const clamp = (s: Ship): Ship => ({
      ...s,
      r: Math.max(0, Math.min(SIZE - (s.v ? s.len : 1), s.r)),
      c: Math.max(0, Math.min(SIZE - (s.v ? 1 : s.len), s.c)),
    });
    let next: Ship;
    if (hitIdx === sel) {
      if (cur.len === 1) return;
      // döndür: dokunulan kare yerinde kalsın
      const k = cellsOf(cur).indexOf(i);
      const r = Math.floor(i / SIZE);
      const c = i % SIZE;
      next = clamp(cur.v ? { r, c: c - k, len: cur.len } : { r: r - k, c, len: cur.len, v: true });
    } else {
      next = clamp({ ...cur, r: Math.floor(i / SIZE), c: i % SIZE });
    }
    if (!fits(next, others)) {
      setHint(l('Buraya sığmıyor: gemiler birbirine değmemeli.', 'It doesn’t fit here: ships can’t touch.'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setShips(ships.map((s, j) => (j === sel ? next : s)));
    Haptics.selectionAsync();
  }

  async function ready() {
    if (busy || !validFleet(ships)) return;
    setBusy(true);
    try {
      const ok = await placeFleet(coupleId, game.id, uid, ships);
      if (ok) {
        setEditing(false);
        setSel(null);
      } else setHint(l('Filo kaydedilemedi; oyun başlamış olabilir.', 'Couldn’t save the fleet; the game may have started.'));
    } catch {
      setHint(l('Bağlantı yok gibi; tekrar dene.', 'Looks like you’re offline; try again.'));
    }
    setBusy(false);
  }

  async function shoot(i: number) {
    if (!myTurn || busy || myShots.includes(i) || dead.has(i) || !am.ready[other]) return;
    setBusy(true);
    try {
      const res = await fireAmiral(coupleId, game.id, uid, i);
      if (res === 'iska') Haptics.selectionAsync();
      else if (res === 'isabet') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      else if (res === 'batti') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // ağ hatasında sessizce devam; kare yeniden denenebilir
    }
    setBusy(false);
  }

  const wins = couple?.amiralWins ?? {};
  const score = `${wins[uid] ?? 0}-${wins[partnerId] ?? 0}`;

  if (placing) {
    const selCells = sel !== null ? new Set(cellsOf(ships[sel])) : new Set<number>();
    const all = new Set(ships.flatMap(cellsOf));
    return (
      <View style={{ gap: 10 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <Card style={{ gap: 4, paddingVertical: 12 }}>
          <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: t.fonts.title, fontSize: 22, color: t.colors.text }}>
            {l('Filonu diz', 'Place your fleet')}
          </Text>
          <Muted style={{ fontSize: 13 }}>
            {l(
              'Bir gemiye dokun, sonra gideceği kareye dokun. Seçili gemiye tekrar dokununca döner. Gemiler birbirine değmez.',
              'Tap a ship, then tap where it should go. Tap the selected ship again to rotate. Ships can’t touch.',
            )}
          </Muted>
        </Card>
        <Board cell={big} onCell={tapPlace} look={(i) => ({ ship: all.has(i), ring: selCells.has(i) })} />
        {!!hint && (
          <Text maxFontSizeMultiplier={1.2} style={{ textAlign: 'center', color: HIT, fontSize: 13, fontFamily: t.fonts.body }}>
            {hint}
          </Text>
        )}
        <FleetRow label={l('Filo:', 'Fleet:')} fleet={ships} shots={[]} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button
            style={{ flex: 1 }}
            variant="secondary"
            label={l('Karıştır', 'Shuffle')}
            onPress={() => {
              setShips(randomFleet());
              setSel(null);
              setHint('');
            }}
          />
          <Button style={{ flex: 1 }} label={busy ? l('Kaydediliyor…', 'Saving…') : l('Hazırım', 'Ready')} onPress={ready} />
        </View>
      </View>
    );
  }

  const lastOnThem = am.last && am.last.by === uid ? am.last.cell : -1;
  const lastOnMe = am.last && am.last.by === other ? am.last.cell : -1;
  const mineSet = new Set((myFleet ?? []).flatMap(cellsOf));
  const theirSet = new Set(theirFleet.flatMap(cellsOf));
  const lookThem = (i: number): CellLook => ({
    mark: markOf(theirFleet, myShots, i),
    dead: dead.has(i),
    ring: i === lastOnThem,
    ship: over && theirSet.has(i), // oyun bitince kalan gemiler görünür
  });
  const lookMe = (i: number): CellLook => ({ ship: mineSet.has(i), mark: markOf(myFleet ?? [], theirShots, i), ring: i === lastOnMe });

  const lastLine = !am.last
    ? ''
    : am.last.by === uid
      ? am.last.res === 'iska'
        ? l('Iskaladın.', 'You missed.')
        : am.last.res === 'batti'
          ? l('Bir gemi batırdın! Tekrar at.', 'You sank a ship! Shoot again.')
          : l('İsabet! Tekrar at.', 'Hit! Shoot again.')
      : am.last.res === 'iska'
        ? l(`${rival} ıskaladı.`, `${rival} missed.`)
        : am.last.res === 'batti'
          ? l(`${rival} bir gemini batırdı.`, `${rival} sank one of your ships.`)
          : l(`${rival} isabet ettirdi.`, `${rival} hit you.`);

  if (over) {
    const iWon = am.winner === uid;
    return (
      <Done>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: 10 }}>
          <ResultHeader
            big={score}
            line={
              iWon
                ? l('Amiral battı! Sen kazandın 🎉', 'Fleet sunk! You won 🎉')
                : l(`Amiral battı! ${rival} kazandı.`, `Fleet sunk! ${rival} won.`)
            }
            game={game}
            uid={uid}
          />
          <Muted style={{ fontSize: 12 }}>{l(`${rival} · denizi`, `${rival}’s sea`)}</Muted>
          <Board cell={Math.floor(big * 0.62)} look={lookThem} />
          <Muted style={{ fontSize: 12 }}>{l('Senin denizin', 'Your sea')}</Muted>
          <Board cell={Math.floor(big * 0.62)} look={lookMe} />
        </View>
      </Done>
    );
  }

  const waitingFleet = !am.ready[other];
  const status = waitingFleet
    ? l(`${partnerName} filosunu diziyor…`, `${partnerName} is placing their fleet…`)
    : myTurn
      ? l('Sıra sende · bir kareye dokun', 'Your turn · tap a square')
      : l(`${rival} nişan alıyor…`, `${rival} is taking aim…`);

  return (
    <View style={{ gap: 10 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View
        style={{
          borderRadius: 12,
          borderWidth: 1,
          borderColor: myTurn ? GOLD : t.colors.border,
          backgroundColor: myTurn ? '#FFF1C9' : t.colors.card,
          paddingVertical: 8,
          paddingHorizontal: 10,
          gap: 2,
        }}
      >
        <Text
          maxFontSizeMultiplier={1.2}
          style={{
            textAlign: 'center',
            fontWeight: '700',
            fontSize: 14,
            color: myTurn ? '#4A3A10' : t.colors.text,
            fontFamily: t.fonts.body,
          }}
        >
          {status}
        </Text>
        {!!lastLine && (
          <Text maxFontSizeMultiplier={1.2} style={{ textAlign: 'center', fontSize: 12, color: myTurn ? '#6B5A2A' : t.colors.muted }}>
            {lastLine}
          </Text>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {(
          [
            ['onlar', l(`${rival} · denizi`, `${rival}’s sea`)],
            ['ben', l('Senin denizin', 'Your sea')],
          ] as const
        ).map(([id, title]) => {
          const on = view === id;
          return (
            <Pressable
              key={id}
              onPress={() => setPick(id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={{
                flex: 1,
                minHeight: 40,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 12,
                borderWidth: 1.5,
                borderColor: on ? t.colors.primary : t.colors.border,
                backgroundColor: on ? t.colors.primarySoft : t.colors.card,
                paddingHorizontal: 6,
              }}
            >
              <Text
                maxFontSizeMultiplier={1.15}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{
                  color: on ? t.colors.primary : t.colors.text,
                  fontWeight: on ? '700' : '500',
                  fontSize: 13,
                  fontFamily: t.fonts.body,
                }}
              >
                {title}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {view === 'onlar' ? (
        <>
          <Board cell={big} look={lookThem} onCell={shoot} disabled={!myTurn || busy} />
          <FleetRow label={l('Kalan gemileri:', 'Ships left:')} fleet={theirFleet} shots={myShots} />
        </>
      ) : (
        <>
          <Board cell={big} look={lookMe} />
          <FleetRow label={l('Kalan gemilerin:', 'Your ships left:')} fleet={myFleet ?? []} shots={theirShots} />
        </>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Muted style={{ flex: 1, fontSize: 12 }}>
          {l(`✕ isabet · koyu ✕ batan gemi · nokta ıska · Skor ${score}`, `✕ hit · dark ✕ sunk ship · dot miss · Score ${score}`)}
        </Muted>
        {canReplace && (
          <Pressable
            onPress={() => {
              setShips(myFleet ?? randomFleet());
              setSel(null);
              setHint('');
              setEditing(true);
            }}
            hitSlop={8}
          >
            <Text maxFontSizeMultiplier={1.2} style={{ color: t.colors.primary, fontSize: 13, fontWeight: '700' }}>
              {l('Filomu değiştir', 'Change my fleet')}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
