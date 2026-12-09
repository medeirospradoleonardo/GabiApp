import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export function PulsingHeart({ size = 22 }: { size?: number }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.22, { duration: 180, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 180 }),
        withTiming(1.14, { duration: 160 }),
        withTiming(1, { duration: 700 }),
      ),
      -1,
    );
  }, [scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={style}>
      <Text style={{ fontSize: size }}>❤️</Text>
    </Animated.View>
  );
}
