import { StyleSheet, useWindowDimensions } from 'react-native';
import { Image, type ImageProps } from 'expo-image';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { GestureDetector, useExclusiveGestures, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

type Props = {
  source: ImageProps['source'];
  placeholder?: ImageProps['placeholder'];
  onZoomChange?: (zoomed: boolean) => void;
  onTap?: () => void;
};

const MAX = 5;

export function ZoomableImage({ source, placeholder, onZoomChange, onTap }: Props) {
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);
  const zoomed = useSharedValue(false);

  const setZoomed = (z: boolean) => {
    'worklet';
    if (zoomed.value !== z) {
      zoomed.value = z;
      if (onZoomChange) scheduleOnRN(onZoomChange, z);
    }
  };

  const clampTranslation = (s: number) => {
    'worklet';
    const maxX = (width * (s - 1)) / 2;
    const maxY = (height * (s - 1)) / 2;
    tx.value = Math.min(maxX, Math.max(-maxX, tx.value));
    ty.value = Math.min(maxY, Math.max(-maxY, ty.value));
  };

  const reset = () => {
    'worklet';
    scale.value = withTiming(1);
    tx.value = withTiming(0);
    ty.value = withTiming(0);
    savedScale.value = 1;
    savedTx.value = 0;
    savedTy.value = 0;
    setZoomed(false);
  };

  const pinch = usePinchGesture({
    onUpdate: e => {
      'worklet';
      scale.value = Math.min(MAX, Math.max(0.8, savedScale.value * e.scale));
      if (scale.value > 1.01) setZoomed(true);
    },
    onDeactivate: () => {
      'worklet';
      if (scale.value <= 1.05) {
        reset();
      } else {
        savedScale.value = scale.value;
        clampTranslation(scale.value);
        savedTx.value = tx.value;
        savedTy.value = ty.value;
      }
    },
  });

  const pan = usePanGesture({
    enabled: zoomed,
    onUpdate: e => {
      'worklet';
      tx.value = savedTx.value + e.translationX;
      ty.value = savedTy.value + e.translationY;
    },
    onDeactivate: () => {
      'worklet';
      clampTranslation(scale.value);
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onDeactivate: e => {
      'worklet';
      if (e.canceled) return;
      if (scale.value > 1.05) {
        reset();
      } else {
        const s = 2.5;
        scale.value = withTiming(s);
        savedScale.value = s;
        // aproxima no ponto tocado
        const nx = (width / 2 - e.x) * (s - 1);
        const ny = (height / 2 - e.y) * (s - 1);
        const maxX = (width * (s - 1)) / 2;
        const maxY = (height * (s - 1)) / 2;
        const cx = Math.min(maxX, Math.max(-maxX, nx));
        const cy = Math.min(maxY, Math.max(-maxY, ny));
        tx.value = withTiming(cx);
        ty.value = withTiming(cy);
        savedTx.value = cx;
        savedTy.value = cy;
        setZoomed(true);
      }
    },
  });

  const singleTap = useTapGesture({
    numberOfTaps: 1,
    onDeactivate: e => {
      'worklet';
      if (!e.canceled && onTap) scheduleOnRN(onTap);
    },
  });

  const taps = useExclusiveGestures(doubleTap, singleTap);
  const gesture = useSimultaneousGestures(pinch, pan, taps);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[{ width, height }, style]}>
        <Image source={source} placeholder={placeholder} style={StyleSheet.absoluteFill} contentFit="contain" transition={200} />
      </Animated.View>
    </GestureDetector>
  );
}
