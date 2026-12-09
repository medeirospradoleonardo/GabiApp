import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { story } from '../data/story';
import { DATING_START } from '../data/config';
import { formatLongDate } from '../lib/dates';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors, fonts, gradients, radius, shadow } from '../theme';

export function StoryScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      <ScreenHeader eyebrow="Nossa história" title="Os lugares de nós" subtitle="Cada lugar que levou a gente até o sim." />

      <View style={styles.timeline}>
        <View style={styles.line} />
        {story.map((step, i) => (
          <Animated.View key={step.place} entering={FadeInDown.delay(i * 120).duration(500)} style={styles.item}>
            <View style={styles.dot}>
              <Text style={styles.dotText}>{i + 1}</Text>
            </View>
            <View style={styles.card}>
              {step.image ? (
                <View style={styles.cover}>
                  <Image source={step.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
                  <LinearGradient colors={gradients.photoFade} style={styles.coverFade} />
                  <View style={styles.chip}>
                    <Text style={styles.chipText}>{step.chapter}</Text>
                  </View>
                  <Text style={styles.place}>{step.place}</Text>
                </View>
              ) : (
                <Text style={[styles.place, { color: colors.text, position: 'relative', padding: 16 }]}>{step.place}</Text>
              )}
              <View style={styles.body}>
                <Text style={styles.emoji}>{step.emoji}</Text>
                <Text style={styles.text}>{step.text}</Text>
              </View>
            </View>
          </Animated.View>
        ))}

        <Animated.View entering={FadeInDown.delay(story.length * 120).duration(500)} style={styles.item}>
          <View style={[styles.dot, styles.finalDot]}>
            <Text style={{ fontSize: 14 }}>❤️</Text>
          </View>
          <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, styles.finalCard]}>
            <Text style={styles.finalTitle}>E ela disse sim.</Text>
            <Text style={styles.finalDate}>{formatLongDate(DATING_START)}</Text>
          </LinearGradient>
        </Animated.View>
      </View>
    </ScrollView>
  );
}

const DOT = 30;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  timeline: { paddingLeft: 20, paddingRight: 20, marginTop: 8 },
  line: {
    position: 'absolute',
    left: 20 + DOT / 2 - 1,
    top: 10,
    bottom: 40,
    width: 2,
    backgroundColor: colors.line,
  },
  item: { flexDirection: 'row', marginBottom: 22 },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: colors.rose,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    marginTop: 8,
    borderWidth: 3,
    borderColor: colors.background,
  },
  dotText: { color: '#fff', fontFamily: fonts.bodyBlack, fontSize: 13 },
  finalDot: { backgroundColor: colors.wine },
  card: { ...shadow, flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden' },
  cover: { height: 170, justifyContent: 'flex-end' },
  coverFade: { ...StyleSheet.absoluteFill, top: '40%' },
  chip: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  chipText: { fontFamily: fonts.bodyBlack, fontSize: 11, color: colors.roseDeep, textTransform: 'uppercase', letterSpacing: 1 },
  place: { fontFamily: fonts.title, fontSize: 26, color: '#fff', paddingHorizontal: 16, paddingBottom: 12 },
  body: { flexDirection: 'row', padding: 16, alignItems: 'flex-start' },
  emoji: { fontSize: 20, marginRight: 10 },
  text: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  finalCard: { padding: 22, alignItems: 'center' },
  finalTitle: { fontFamily: fonts.title, fontSize: 26, color: '#fff' },
  finalDate: { fontFamily: fonts.titleItalic, fontSize: 15, color: colors.blush, marginTop: 4 },
});
