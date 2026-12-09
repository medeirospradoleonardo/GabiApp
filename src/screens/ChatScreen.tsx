import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { firstChat, type ChatMessage } from '../data/firstChat';
import { formatLongDate, formatTime } from '../lib/dates';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors, fonts } from '../theme';

const GABI_AVATAR = require('../../assets/images/gabi.png');

type Row =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'msg'; key: string; msg: ChatMessage; date: Date; firstOfGroup: boolean; lastOfGroup: boolean };

function buildRows(): Row[] {
  const rows: Row[] = [];
  let lastDay = '';
  firstChat.forEach((msg, i) => {
    const date = new Date(msg.at);
    const day = date.toDateString();
    if (day !== lastDay) {
      rows.push({ kind: 'day', key: `d${i}`, label: formatLongDate(date) });
      lastDay = day;
    }
    const prev = firstChat[i - 1];
    const next = firstChat[i + 1];
    const sameDay = (m?: ChatMessage) => !!m && new Date(m.at).toDateString() === day;
    rows.push({
      kind: 'msg',
      key: `m${i}`,
      msg,
      date,
      firstOfGroup: !(prev && prev.from === msg.from && sameDay(prev)),
      lastOfGroup: !(next && next.from === msg.from && sameDay(next)),
    });
  });
  return rows;
}

export function ChatScreen() {
  const rows = useMemo(buildRows, []);

  return (
    <View style={styles.screen}>
      <FlatList
        data={rows}
        keyExtractor={r => r.key}
        contentContainerStyle={{ paddingBottom: 120 }}
        ListHeaderComponent={
          <ScreenHeader eyebrow="Onde tudo começou" title="Primeira conversa" subtitle={`${firstChat.length} mensagens que mudaram tudo.`} />
        }
        initialNumToRender={30}
        renderItem={({ item }) => {
          if (item.kind === 'day') {
            return (
              <View style={styles.dayWrap}>
                <Text style={styles.day}>{item.label}</Text>
              </View>
            );
          }
          const mine = item.msg.from === 'leo';
          return (
            <View style={[styles.row, mine ? styles.rowMine : styles.rowHers, item.lastOfGroup && { marginBottom: 10 }]}>
              {!mine && (
                <View style={styles.avatarSlot}>
                  {item.lastOfGroup && <Image source={GABI_AVATAR} style={styles.avatar} />}
                </View>
              )}
              <View
                style={[
                  styles.bubble,
                  mine ? styles.bubbleMine : styles.bubbleHers,
                  mine && !item.lastOfGroup && { borderBottomRightRadius: 6 },
                  mine && !item.firstOfGroup && { borderTopRightRadius: 6 },
                  !mine && !item.lastOfGroup && { borderBottomLeftRadius: 6 },
                  !mine && !item.firstOfGroup && { borderTopLeftRadius: 6 },
                ]}>
                <Text style={[styles.text, mine && { color: '#fff' }]}>{item.msg.text}</Text>
                <Text style={[styles.time, mine && { color: 'rgba(255,255,255,0.75)' }]}>{formatTime(item.date)}</Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  dayWrap: { alignItems: 'center', marginVertical: 14 },
  day: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.roseDeep,
    backgroundColor: colors.blush,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', paddingHorizontal: 14, marginBottom: 3, alignItems: 'flex-end' },
  rowMine: { justifyContent: 'flex-end' },
  rowHers: { justifyContent: 'flex-start' },
  avatarSlot: { width: 32, marginRight: 6 },
  avatar: { width: 30, height: 30, borderRadius: 15 },
  bubble: { maxWidth: '76%', paddingHorizontal: 14, paddingTop: 9, paddingBottom: 6, borderRadius: 20 },
  bubbleMine: { backgroundColor: colors.roseDeep },
  bubbleHers: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.text },
  time: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, alignSelf: 'flex-end', marginTop: 2 },
});
