import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { letters, type Letter } from '../data/letters';
import { formatLongDate, formatTime } from '../lib/dates';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors, fonts, radius, shadow } from '../theme';

function countdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `abre em ${d}d ${h}h`;
  if (h > 0) return `abre em ${h}h ${m}min`;
  return `abre em ${m}min ${s % 60}s`;
}

export function LettersScreen() {
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState<Letter | null>(null);
  const visible = letters.filter(l => !l.draft);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <ScreenHeader eyebrow="Correio do amor" title="Cartas pra você" subtitle="Algumas só abrem no dia certo." />

        {visible.length === 0 && (
          <View style={styles.empty}>
            <Text style={{ fontSize: 40 }}>💌</Text>
            <Text style={styles.emptyText}>Tem carta sendo escrita…{'\n'}fica de olho por aqui.</Text>
          </View>
        )}

        {visible.map((letter, i) => {
          const unlockTs = letter.unlockAt ? new Date(letter.unlockAt).getTime() : 0;
          const locked = unlockTs > now;
          return (
            <Animated.View key={letter.id} entering={FadeInDown.delay(i * 100).duration(450)}>
              <Pressable
                onPress={() => {
                  if (locked) {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    return;
                  }
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setOpen(letter);
                }}
                style={({ pressed }) => [styles.envelope, locked && styles.envelopeLocked, pressed && { transform: [{ scale: 0.98 }] }]}>
                <View style={styles.flap} />
                <View style={[styles.seal, locked && { backgroundColor: colors.muted }]}>
                  <Ionicons name={locked ? 'lock-closed' : 'heart'} size={20} color="#fff" />
                </View>
                <Text style={styles.envTitle}>{letter.title}</Text>
                <Text style={styles.envMeta}>
                  {locked ? countdown(unlockTs - now) : letter.unlockAt ? formatLongDate(new Date(letter.unlockAt)) : 'Toque para abrir'}
                </Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </ScrollView>

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <View style={styles.backdrop}>
          {open && (
            <Animated.View entering={ZoomIn.springify().damping(16)} style={[styles.paper, { marginTop: insets.top + 30, marginBottom: insets.bottom + 30 }]}>
              <Pressable style={styles.close} onPress={() => setOpen(null)} hitSlop={12}>
                <Ionicons name="close" size={22} color={colors.muted} />
              </Pressable>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 28, paddingTop: 36 }}>
                <Text style={styles.paperTitle}>{open.title}</Text>
                {open.unlockAt ? (
                  <Text style={styles.paperDate}>
                    {formatLongDate(new Date(open.unlockAt))} · {formatTime(new Date(open.unlockAt))}
                  </Text>
                ) : null}
                <Text style={styles.paperBody}>{open.body}</Text>
                {open.signature ? <Text style={styles.signature}>{open.signature}</Text> : null}
              </ScrollView>
            </Animated.View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: 40 },
  emptyText: { fontFamily: fonts.titleItalic, fontSize: 18, color: colors.muted, textAlign: 'center', marginTop: 12, lineHeight: 26 },
  envelope: {
    ...shadow,
    marginHorizontal: 20,
    marginBottom: 18,
    height: 170,
    borderRadius: radius.md,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 22,
    overflow: 'hidden',
  },
  envelopeLocked: { opacity: 0.85 },
  flap: {
    position: 'absolute',
    top: -120,
    width: 240,
    height: 240,
    backgroundColor: colors.blush,
    transform: [{ rotate: '45deg' }],
    borderWidth: 1,
    borderColor: colors.line,
  },
  seal: {
    position: 'absolute',
    top: 70,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.wine,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.paper,
  },
  envTitle: { fontFamily: fonts.title, fontSize: 22, color: colors.text },
  envMeta: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.roseDeep, marginTop: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(58,31,43,0.55)', paddingHorizontal: 18 },
  paper: { ...shadow, flex: 1, backgroundColor: colors.paper, borderRadius: radius.md },
  close: { position: 'absolute', top: 12, right: 12, zIndex: 2 },
  paperTitle: { fontFamily: fonts.title, fontSize: 28, color: colors.wine },
  paperDate: { fontFamily: fonts.titleItalic, fontSize: 14, color: colors.gold, marginTop: 4, marginBottom: 22 },
  paperBody: { fontFamily: fonts.body, fontSize: 17, lineHeight: 28, color: colors.text, marginTop: 8 },
  signature: { fontFamily: fonts.titleItalic, fontSize: 20, color: colors.roseDeep, marginTop: 28, textAlign: 'right' },
});
