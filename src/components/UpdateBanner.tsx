import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, shadow } from '../theme';

type Props = { visible: boolean; onPress: () => void };

export function UpdateBanner({ visible, onPress }: Props) {
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <Animated.View
      entering={FadeInUp.springify()}
      exiting={FadeOutUp}
      style={[styles.wrap, { top: insets.top + 8 }]}>
      <Pressable onPress={onPress} style={styles.banner}>
        <Text style={styles.emoji}>💌</Text>
        <Text style={styles.text}>
          Tem novidade aqui pra você.{'\n'}
          <Text style={styles.cta}>Toque para ver</Text>
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, zIndex: 100 },
  banner: {
    ...shadow,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.wine,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  emoji: { fontSize: 26, marginRight: 12 },
  text: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, flex: 1 },
  cta: { color: colors.blush, fontFamily: fonts.body },
});
