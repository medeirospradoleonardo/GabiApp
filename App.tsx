import { useEffect } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { PlayfairDisplay_400Regular_Italic, PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';
import { Nunito_400Regular, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from './src/screens/HomeScreen';
import { StoryScreen } from './src/screens/StoryScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { GalleryNavigator } from './src/screens/gallery/GalleryNavigator';
import { GoogleProvider } from './src/lib/google';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LettersScreen } from './src/screens/LettersScreen';
import { UpdateBanner } from './src/components/UpdateBanner';
import { NativeUpdateSheet } from './src/components/NativeUpdateSheet';
import { useAppUpdates } from './src/lib/useAppUpdates';
import { colors, fonts, shadow } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const Tab = createBottomTabNavigator();

const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
  Nós: ['heart', 'heart-outline'],
  História: ['map', 'map-outline'],
  Conversa: ['chatbubbles', 'chatbubbles-outline'],
  Momentos: ['images', 'images-outline'],
  Cartas: ['mail', 'mail-outline'],
};

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.roseDeep },
};

function Tabs() {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <>
      <NavigationContainer theme={navTheme}>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: colors.roseDeep,
            tabBarInactiveTintColor: colors.muted,
            tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 11, marginTop: 2 },
            tabBarStyle: {
              ...shadow,
              position: 'absolute',
              borderTopWidth: 0,
              backgroundColor: colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              height: 64 + bottom,
              paddingTop: 8,
              paddingBottom: bottom + 8,
            },
            tabBarIcon: ({ focused, color }) => {
              const [on, off] = ICONS[route.name];
              return <Ionicons name={focused ? on : off} size={24} color={color} />;
            },
          })}>
          <Tab.Screen name="Nós" component={HomeScreen} />
          <Tab.Screen name="História" component={StoryScreen} />
          <Tab.Screen name="Conversa" component={ChatScreen} />
          <Tab.Screen name="Momentos" component={GalleryNavigator} />
          <Tab.Screen name="Cartas" component={LettersScreen} />
        </Tab.Navigator>
      </NavigationContainer>
      {/* faixa atrás da barra de status, pro conteúdo não passar por baixo do relógio */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: 'rgba(255,247,245,0.94)' }}
      />
    </>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular_Italic,
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  const update = useAppUpdates();
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
    <GoogleProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Tabs />
        <UpdateBanner visible={update.ready && !update.nativeRelease} onPress={update.apply} />
        <NativeUpdateSheet release={update.nativeRelease} onDismiss={update.dismissNative} />
      </View>
    </GoogleProvider>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
