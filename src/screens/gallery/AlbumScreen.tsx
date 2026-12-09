import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp, FadeOutDown } from 'react-native-reanimated';
import { listPhotos, photoSource, setAlbumCover, trashFile, uploadPhoto, type Photo } from '../../lib/drive';
import { useDriveToken } from '../../lib/useDriveToken';
import { PhotoViewer } from '../../components/PhotoViewer';
import { colors, fonts, radius, shadow } from '../../theme';
import type { GalleryStack } from './types';

const COLS = 3;
const GAP = 3;

export function AlbumScreen() {
  const { params } = useRoute<RouteProp<GalleryStack, 'Album'>>();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const token = useDriveToken();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [nextPage, setNextPage] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [upload, setUpload] = useState<{ done: number; total: number } | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [coverId, setCoverId] = useState(params.coverId);
  const selecting = selected.size > 0;
  const size = (width - GAP * (COLS - 1)) / COLS;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPhotos(params.id);
      setPhotos(res.photos);
      setNextPage(res.nextPageToken);
    } catch (e: any) {
      Alert.alert('Não consegui carregar as fotos', String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = async () => {
    if (!nextPage || loading) return;
    const res = await listPhotos(params.id, nextPage).catch(() => null);
    if (res) {
      setPhotos(p => [...p, ...res.photos.filter(n => !p.some(o => o.id === n.id))]);
      setNextPage(res.nextPageToken);
    }
  };

  const addPhotos = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Preciso de acesso às fotos', 'Libere o acesso às fotos nas configurações do celular.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 0,
      quality: 1,
      exif: false,
    });
    if (res.canceled || !res.assets.length) return;
    const failed: string[] = [];
    setUpload({ done: 0, total: res.assets.length });
    for (let i = 0; i < res.assets.length; i++) {
      const a = res.assets[i];
      try {
        await uploadPhoto(params.id, a);
      } catch {
        failed.push(a.fileName ?? `foto ${i + 1}`);
      }
      setUpload({ done: i + 1, total: res.assets.length });
    }
    setUpload(null);
    Haptics.notificationAsync(failed.length ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Success);
    if (failed.length) Alert.alert('Algumas fotos não foram', `${failed.length} de ${res.assets.length} falharam. Tente de novo com elas.`);
    load();
  };

  const toggle = (id: string) =>
    setSelected(s => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const deleteSelected = () => {
    const ids = [...selected];
    Alert.alert(`Excluir ${ids.length} ${ids.length === 1 ? 'foto' : 'fotos'}?`, 'Elas vão para a lixeira do Google Drive (dá para recuperar por 30 dias).', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          const results = await Promise.allSettled(ids.map(trashFile));
          const ok = ids.filter((_, i) => results[i].status === 'fulfilled');
          setPhotos(p => p.filter(x => !ok.includes(x.id)));
          setSelected(new Set());
          if (ok.length < ids.length) Alert.alert('Ops', `${ids.length - ok.length} não puderam ser excluídas.`);
        },
      },
    ]);
  };

  const makeCover = async (photo: Photo) => {
    await setAlbumCover(params.id, photo.id);
    setCoverId(photo.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const deleteOne = async (photo: Photo) => {
    await trashFile(photo.id);
    setPhotos(p => p.filter(x => x.id !== photo.id));
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => (selecting ? setSelected(new Set()) : nav.goBack())} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name={selecting ? 'close' : 'chevron-back'} size={24} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.title} numberOfLines={1}>
            {selecting ? `${selected.size} ${selected.size === 1 ? 'selecionada' : 'selecionadas'}` : params.name}
          </Text>
          {!selecting && <Text style={styles.subtitle}>{loading ? 'carregando…' : `${photos.length}${nextPage ? '+' : ''} fotos`}</Text>}
        </View>
        {selecting ? (
          <Pressable onPress={deleteSelected} hitSlop={10} style={[styles.iconBtn, { backgroundColor: colors.roseDeep }]}>
            <Ionicons name="trash-outline" size={20} color="#fff" />
          </Pressable>
        ) : (
          <Pressable onPress={addPhotos} disabled={!!upload} hitSlop={10} style={[styles.addBtn, upload && { opacity: 0.5 }]}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addText}>Fotos</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={photos}
        numColumns={COLS}
        keyExtractor={p => p.id}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{ gap: GAP, paddingBottom: 130 }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={loading && photos.length > 0} onRefresh={load} colors={[colors.roseDeep]} />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.roseDeep} size="large" style={{ marginTop: 60 }} />
          ) : (
            <View style={styles.empty}>
              <Text style={{ fontSize: 40 }}>🌅</Text>
              <Text style={styles.emptyText}>Álbum vazio. Toque em “Fotos” para adicionar.</Text>
            </View>
          )
        }
        renderItem={({ item, index }) => {
          const isSel = selected.has(item.id);
          return (
            <Pressable
              onPress={() => (selecting ? toggle(item.id) : setViewerIndex(index))}
              onLongPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                toggle(item.id);
              }}
              style={{ width: size, height: size, backgroundColor: colors.blush }}>
              {token && <Image source={photoSource(item, token, 400)} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} cachePolicy="disk" recyclingKey={item.id} />}
              {selecting && (
                <Animated.View entering={FadeIn} style={[StyleSheet.absoluteFill, isSel && styles.selOverlay]}>
                  <View style={[styles.check, isSel && styles.checkOn]}>{isSel && <Ionicons name="checkmark" size={16} color="#fff" />}</View>
                </Animated.View>
              )}
            </Pressable>
          );
        }}
      />

      {upload && (
        <Animated.View entering={FadeInUp} exiting={FadeOutDown} style={[styles.uploadBar, { bottom: insets.bottom + 90 }]}>
          <ActivityIndicator color="#fff" />
          <Text style={styles.uploadText}>
            Enviando {upload.done + 1 > upload.total ? upload.total : upload.done + 1} de {upload.total}…
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(upload.done / upload.total) * 100}%` }]} />
          </View>
        </Animated.View>
      )}

      {token && (
        <PhotoViewer photos={photos} startIndex={viewerIndex} token={token} onClose={() => setViewerIndex(null)} onDelete={deleteOne} coverId={coverId} onSetCover={makeCover} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingBottom: 12, backgroundColor: colors.background },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.blush, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.title, fontSize: 22, color: colors.text },
  subtitle: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.roseDeep, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22, gap: 4 },
  addText: { fontFamily: fonts.bodyBold, color: '#fff', fontSize: 14 },
  empty: { alignItems: 'center', marginTop: 70, paddingHorizontal: 40 },
  emptyText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, textAlign: 'center', marginTop: 10 },
  selOverlay: { backgroundColor: 'rgba(201,75,103,0.28)' },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'rgba(0,0,0,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.roseDeep, borderColor: colors.roseDeep },
  uploadBar: {
    ...shadow,
    position: 'absolute',
    left: 20,
    right: 20,
    backgroundColor: colors.wine,
    borderRadius: radius.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  uploadText: { fontFamily: fonts.bodyBold, color: '#fff', fontSize: 14 },
  track: { width: '100%', height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.gold },
});
