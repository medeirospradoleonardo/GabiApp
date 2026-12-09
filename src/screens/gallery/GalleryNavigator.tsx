import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GalleryScreen } from './GalleryScreen';
import { AlbumScreen } from './AlbumScreen';
import { colors } from '../../theme';
import type { GalleryStack } from './types';

const Stack = createNativeStackNavigator<GalleryStack>();

export function GalleryNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right' }}>
      <Stack.Screen name="Albums" component={GalleryScreen} />
      <Stack.Screen name="Album" component={AlbumScreen} />
    </Stack.Navigator>
  );
}
