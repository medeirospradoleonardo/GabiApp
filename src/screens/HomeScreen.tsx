import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { DATING_START, NAMES } from '../data/config';
import { elapsedSince, formatLongDate, formatShortDate, relativeDays, upcomingEvents } from '../lib/dates';
import { PulsingHeart } from '../components/PulsingHeart';
import { useCouplePhoto } from '../lib/couplePhoto';
import { colors, fonts, gradients, radius, shadow } from '../theme';

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const now = useNow();
  const e = elapsedSince(DATING_START, now);
  const events = upcomingEvents(DATING_START, now);
  const couple = useCouplePhoto();

  const units = [
    { value: e.years, label: e.years === 1 ? 'ano' : 'anos' },
    { value: e.months, label: e.months === 1 ? 'mês' : 'meses' },
    { value: e.days, label: e.days === 1 ? 'dia' : 'dias' },
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 24 }]}>
        <Animated.View entering={FadeInDown.duration(600)} style={styles.photoRing}>
          <Image
            key={couple.key}
            source={couple.source ?? require('../../assets/images/gabiAndLeo.jpg')}
            placeholder={require('../../assets/images/gabiAndLeo.jpg')}
            style={styles.photo}
            contentFit="cover"
            cachePolicy="disk"
            transition={300}
            onError={couple.onError}
          />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(150).duration(600)} style={styles.namesRow}>
          <Text style={styles.names}>{NAMES.me}</Text>
          <View style={{ marginHorizontal: 12 }}>
            <PulsingHeart size={24} />
          </View>
          <Text style={styles.names}>{NAMES.her}</Text>
        </Animated.View>
        <Text style={styles.since}>juntos desde {formatLongDate(DATING_START)}</Text>
      </LinearGradient>

      <Animated.View entering={FadeInDown.delay(300).duration(600)} style={[styles.card, styles.counterCard]}>
        <Text style={styles.cardEyebrow}>Estamos juntos há</Text>
        <View style={styles.unitsRow}>
          {units.map(u => (
            <View key={u.label} style={styles.unit}>
              <Text style={styles.unitValue}>{u.value}</Text>
              <Text style={styles.unitLabel}>{u.label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.clock}>
          <Text style={styles.clockText}>
            {pad(e.hours)}
            <Text style={styles.clockSep}>h </Text>
            {pad(e.minutes)}
            <Text style={styles.clockSep}>m </Text>
            {pad(e.seconds)}
            <Text style={styles.clockSep}>s</Text>
          </Text>
        </View>
        <Text style={styles.totalDays}>
          São <Text style={styles.totalDaysStrong}>{e.totalDays.toLocaleString('pt-BR')} dias</Text> ao seu lado.
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(450).duration(600)}>
        <Text style={styles.sectionTitle}>Próximas datas</Text>
        {events.map(ev => {
          const soon = ev.days <= 3;
          return (
            <View key={ev.key} style={[styles.card, styles.eventRow, soon && styles.eventSoon]}>
              <View style={[styles.eventIcon, soon && { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Text style={{ fontSize: 22 }}>{ev.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.eventTitle, soon && { color: '#fff' }]}>{ev.title}</Text>
                <Text style={[styles.eventDate, soon && { color: colors.blush }]}>{formatShortDate(ev.date)}</Text>
              </View>
              <Text style={[styles.eventWhen, soon && { color: '#fff' }]}>{relativeDays(ev.days)}</Text>
            </View>
          );
        })}
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  hero: {
    alignItems: 'center',
    paddingBottom: 70,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  photoRing: {
    width: 156,
    height: 156,
    borderRadius: 78,
    padding: 5,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  photo: { width: '100%', height: '100%', borderRadius: 78 },
  namesRow: { flexDirection: 'row', alignItems: 'center', marginTop: 18 },
  names: { fontFamily: fonts.title, fontSize: 34, color: '#fff' },
  since: { fontFamily: fonts.titleItalic, fontSize: 16, color: colors.blush, marginTop: 4 },
  card: {
    ...shadow,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginHorizontal: 20,
  },
  counterCard: { marginTop: -46, padding: 22, alignItems: 'center' },
  cardEyebrow: {
    fontFamily: fonts.bodyBlack,
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: colors.rose,
  },
  unitsRow: { flexDirection: 'row', marginTop: 14, gap: 10 },
  unit: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.blush,
    borderRadius: radius.md,
    paddingVertical: 14,
  },
  unitValue: { fontFamily: fonts.title, fontSize: 40, color: colors.wine, lineHeight: 46 },
  unitLabel: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.roseDeep },
  clock: { marginTop: 16 },
  clockText: { fontFamily: fonts.bodyBlack, fontSize: 26, color: colors.text, fontVariant: ['tabular-nums'] },
  clockSep: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  totalDays: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, marginTop: 10 },
  totalDaysStrong: { fontFamily: fonts.bodyBlack, color: colors.wine },
  sectionTitle: {
    fontFamily: fonts.title,
    fontSize: 22,
    color: colors.text,
    marginHorizontal: 24,
    marginTop: 30,
    marginBottom: 12,
  },
  eventRow: { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 12, borderRadius: radius.md },
  eventSoon: { backgroundColor: colors.roseDeep },
  eventIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  eventTitle: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  eventDate: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  eventWhen: { fontFamily: fonts.bodyBlack, fontSize: 14, color: colors.roseDeep },
});
