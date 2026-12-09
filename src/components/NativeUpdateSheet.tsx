import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { installRelease, installedVersion, type NativeRelease } from '../lib/nativeUpdate';
import { colors, fonts, radius, shadow } from '../theme';

type Props = { release: NativeRelease | null; onDismiss: () => void };

export function NativeUpdateSheet({ release, onDismiss }: Props) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!release) return null;
  const downloading = progress !== null;

  const start = async () => {
    setError(null);
    setProgress(0);
    try {
      await installRelease(release, setProgress);
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setProgress(null);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={downloading ? () => {} : onDismiss} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View entering={FadeInDown.springify().damping(18)} style={styles.card}>
          <Text style={styles.emoji}>🎁</Text>
          <Text style={styles.title}>Nova versão do app</Text>
          <Text style={styles.versions}>
            {installedVersion()} → <Text style={{ color: colors.roseDeep }}>{release.version}</Text> · {release.sizeMb} MB
          </Text>
          {release.notes ? (
            <ScrollView style={styles.notesBox} contentContainerStyle={{ padding: 14 }}>
              <Text style={styles.notes}>{release.notes}</Text>
            </ScrollView>
          ) : null}

          {downloading ? (
            <View style={{ width: '100%', marginTop: 18 }}>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
              <View style={styles.row}>
                <ActivityIndicator color={colors.roseDeep} size="small" />
                <Text style={styles.progressText}>Baixando… {Math.round(progress * 100)}%</Text>
              </View>
            </View>
          ) : (
            <>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Pressable style={styles.cta} onPress={start}>
                <Text style={styles.ctaText}>Atualizar agora</Text>
              </Pressable>
              <Pressable style={styles.later} onPress={onDismiss}>
                <Text style={styles.laterText}>Depois</Text>
              </Pressable>
              <Text style={styles.hint}>O Android vai pedir para confirmar a instalação. Na primeira vez, ele pede para permitir instalar apps dessa fonte: é só permitir.</Text>
            </>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(58,31,43,0.55)', justifyContent: 'center', padding: 24 },
  card: { ...shadow, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 24, alignItems: 'center' },
  emoji: { fontSize: 44 },
  title: { fontFamily: fonts.title, fontSize: 26, color: colors.text, marginTop: 6 },
  versions: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.muted, marginTop: 4 },
  notesBox: { maxHeight: 180, alignSelf: 'stretch', marginTop: 16, backgroundColor: colors.background, borderRadius: radius.sm },
  notes: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  cta: { alignSelf: 'stretch', marginTop: 20, backgroundColor: colors.roseDeep, paddingVertical: 15, borderRadius: 30, alignItems: 'center' },
  ctaText: { fontFamily: fonts.bodyBold, color: '#fff', fontSize: 16 },
  later: { marginTop: 10, padding: 8 },
  laterText: { fontFamily: fonts.bodyBold, color: colors.muted, fontSize: 15 },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 17 },
  error: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.roseDeep, textAlign: 'center', marginTop: 14 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.blush, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.roseDeep },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 },
  progressText: { fontFamily: fonts.bodyBold, color: colors.text, fontSize: 14 },
});
