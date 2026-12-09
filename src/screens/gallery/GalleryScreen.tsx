import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useGoogle } from '../../lib/google';
import { useDriveToken } from '../../lib/useDriveToken';
import { createAlbum, createRoot, findRoot, listAlbums, photoSource, renameAlbum, shareRoot, trashFile, type Album } from '../../lib/drive';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TextPrompt } from '../../components/TextPrompt';
import { colors, fonts, gradients, radius, shadow } from '../../theme';
import type { GalleryStack } from './types';

type Root = { id: string; name: string; ownedByMe: boolean };
type Prompt = { kind: 'create' } | { kind: 'rename'; album: Album } | { kind: 'share' } | null;

const GAP = 14;

export function GalleryScreen() {
  const nav = useNavigation<NativeStackNavigationProp<GalleryStack>>();
  const { width } = useWindowDimensions();
  const { user, loading: authLoading, signIn, signOut } = useGoogle();
  const token = useDriveToken(!!user);
  const [root, setRoot] = useState<Root | null | undefined>(undefined);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(false);
  const [prompt, setPrompt] = useState<Prompt>(null);
  const [thumbFailed, setThumbFailed] = useState<Set<string>>(new Set());
  const tile = (width - 20 * 2 - GAP) / 2;

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const r = await findRoot();
      setRoot(r);
      setAlbums(r ? await listAlbums(r.id) : []);
    } catch (e: any) {
      Alert.alert('Não consegui falar com o Google Drive', String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setRoot(undefined);
      setAlbums([]);
    }
  }, [user]);

  // recarrega ao voltar de um álbum (capa pode ter mudado)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await load();
    } catch (e: any) {
      Alert.alert('Ops', String(e?.message ?? e));
    }
  };

  const albumMenu = (album: Album) => {
    Alert.alert(album.name, undefined, [
      { text: 'Renomear', onPress: () => setPrompt({ kind: 'rename', album }) },
      {
        text: 'Excluir álbum',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Excluir o álbum inteiro?', `"${album.name}" e todas as fotos dele vão para a lixeira do Google Drive.`, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Excluir', style: 'destructive', onPress: () => run(() => trashFile(album.id)) },
          ]),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const accountMenu = () => {
    const opts: any[] = [];
    if (root) opts.push({ text: 'Compartilhar a galeria', onPress: () => setPrompt({ kind: 'share' }) });
    opts.push({ text: 'Sair da conta Google', style: 'destructive', onPress: () => signOut() });
    opts.push({ text: 'Cancelar', style: 'cancel' });
    Alert.alert(user?.email ?? 'Conta', root ? `Pasta no Drive: ${root.name}` : undefined, opts);
  };

  // ---------- estados sem álbuns ----------
  if (authLoading) return <Centered><ActivityIndicator color={colors.roseDeep} size="large" /></Centered>;

  if (!user) {
    return (
      <View style={styles.screen}>
        <ScreenHeader eyebrow="Galeria" title="Nossos momentos" subtitle="Nossas fotos ficam guardadas no Google Drive, separadas por álbum." />
        <View style={styles.emptyBox}>
          <Text style={{ fontSize: 48 }}>📸</Text>
          <Text style={styles.emptyText}>Entre com sua conta Google para ver e organizar os álbuns.</Text>
          <Pressable style={styles.cta} onPress={() => signIn().catch(e => Alert.alert('Não deu para entrar', String(e?.message ?? e)))}>
            <Ionicons name="logo-google" size={18} color="#fff" />
            <Text style={styles.ctaText}>Entrar com Google</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const header = (
    <View>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <ScreenHeader eyebrow="Galeria" title="Nossos momentos" />
        </View>
        <Pressable onPress={accountMenu} style={styles.avatarBtn} hitSlop={8}>
          {user.photo ? <Image source={{ uri: user.photo }} style={styles.avatar} /> : <Ionicons name="person-circle" size={38} color={colors.rose} />}
        </Pressable>
      </View>
      {root && (
        <Pressable style={styles.newAlbum} onPress={() => setPrompt({ kind: 'create' })}>
          <Ionicons name="add" size={22} color={colors.roseDeep} />
          <Text style={styles.newAlbumText}>Novo álbum</Text>
        </Pressable>
      )}
    </View>
  );

  if (root === null) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.emptyBox}>
          <Text style={{ fontSize: 44 }}>🗂️</Text>
          <Text style={styles.emptyText}>
            Ainda não achei a pasta da galeria no seu Drive.{'\n\n'}Se ela já existe no Drive da outra pessoa, peça para compartilhar com {user.email} e toque em
            “Procurar de novo”.
          </Text>
          <Pressable style={styles.cta} onPress={() => run(createRoot)}>
            <Ionicons name="folder-open" size={18} color="#fff" />
            <Text style={styles.ctaText}>Criar a pasta no meu Drive</Text>
          </Pressable>
          <Pressable style={styles.secondary} onPress={load}>
            <Text style={styles.secondaryText}>Procurar de novo</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={albums}
        numColumns={2}
        keyExtractor={a => a.id}
        ListHeaderComponent={header}
        columnWrapperStyle={{ gap: GAP, paddingHorizontal: 20 }}
        contentContainerStyle={{ paddingBottom: 130, gap: GAP }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} colors={[colors.roseDeep]} />}
        ListEmptyComponent={
          root === undefined || loading ? undefined : (
            <View style={styles.emptyBox}>
              <Text style={{ fontSize: 40 }}>✈️</Text>
              <Text style={styles.emptyText}>Crie o primeiro álbum, tipo “Viagem para a Bahia”.</Text>
            </View>
          )
        }
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 60).duration(400)}>
            <Pressable
              onPress={() => nav.navigate('Album', { id: item.id, name: item.name, coverId: item.coverId })}
              onLongPress={() => albumMenu(item)}
              style={({ pressed }) => [styles.album, { width: tile, height: tile * 1.2 }, pressed && { transform: [{ scale: 0.97 }] }]}>
              {item.cover && token ? (
                <Image
                  // se a miniatura do Drive falhar, baixa a própria foto
                  source={photoSource(thumbFailed.has(item.cover.id) ? { id: item.cover.id } : item.cover, token, 600)}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={250}
                  cachePolicy="disk"
                  onError={() => setThumbFailed(s => new Set(s).add(item.cover!.id))}
                />
              ) : (
                <LinearGradient colors={gradients.soft} style={[StyleSheet.absoluteFill, styles.noCover]}>
                  <Ionicons name="images-outline" size={36} color={colors.rose} />
                </LinearGradient>
              )}
              <LinearGradient colors={gradients.photoFade} style={styles.fade} />
              <Text style={styles.albumName} numberOfLines={2}>
                {item.name}
              </Text>
            </Pressable>
          </Animated.View>
        )}
      />

      <TextPrompt
        visible={prompt?.kind === 'create' || prompt?.kind === 'rename'}
        title={prompt?.kind === 'rename' ? 'Renomear álbum' : 'Novo álbum'}
        placeholder="Ex.: Viagem para Campos"
        initialValue={prompt?.kind === 'rename' ? prompt.album.name : ''}
        confirmLabel={prompt?.kind === 'rename' ? 'Salvar' : 'Criar'}
        onCancel={() => setPrompt(null)}
        onConfirm={name => {
          const p = prompt;
          setPrompt(null);
          if (p?.kind === 'rename') run(() => renameAlbum(p.album.id, name));
          else if (root) run(() => createAlbum(root.id, name));
        }}
      />
      <TextPrompt
        visible={prompt?.kind === 'share'}
        title="Compartilhar com"
        placeholder="email@gmail.com"
        keyboardType="email-address"
        confirmLabel="Compartilhar"
        onCancel={() => setPrompt(null)}
        onConfirm={email => {
          setPrompt(null);
          if (root)
            shareRoot(root.id, email)
              .then(() => Alert.alert('Pronto 💌', `${email.trim()} agora pode ver e editar a galeria.`))
              .catch(e => Alert.alert('Ops', String(e?.message ?? e)));
        }}
      />
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View style={[styles.screen, { alignItems: 'center', justifyContent: 'center' }]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end' },
  avatarBtn: { marginRight: 22, marginBottom: 18 },
  avatar: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: colors.blush },
  newAlbum: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginBottom: 4,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.rose,
    backgroundColor: colors.surface,
  },
  newAlbumText: { fontFamily: fonts.bodyBold, color: colors.roseDeep, fontSize: 15, marginLeft: 6 },
  album: { ...shadow, borderRadius: radius.md, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: colors.blush },
  noCover: { alignItems: 'center', justifyContent: 'center' },
  fade: { ...StyleSheet.absoluteFill, top: '45%' },
  albumName: { fontFamily: fonts.title, fontSize: 18, color: '#fff', padding: 12 },
  emptyBox: { alignItems: 'center', paddingHorizontal: 36, marginTop: 40 },
  emptyText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: 'center', marginTop: 12 },
  cta: {
    ...shadow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    backgroundColor: colors.roseDeep,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 30,
  },
  ctaText: { fontFamily: fonts.bodyBold, color: '#fff', fontSize: 16 },
  secondary: { marginTop: 14, padding: 8 },
  secondaryText: { fontFamily: fonts.bodyBold, color: colors.roseDeep, fontSize: 15 },
});
