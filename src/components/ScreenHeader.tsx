import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';

type Props = { eyebrow?: string; title: string; subtitle?: string };

export function ScreenHeader({ eyebrow, title, subtitle }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 18 }]}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 24, paddingBottom: 14 },
  eyebrow: {
    fontFamily: fonts.bodyBlack,
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: colors.rose,
    marginBottom: 4,
  },
  title: { fontFamily: fonts.title, fontSize: 32, color: colors.text },
  subtitle: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, marginTop: 6, lineHeight: 21 },
});
