import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { photoSource, type Photo } from '../lib/drive';
import { formatLongDate } from '../lib/dates';
import { chooseCouplePhoto } from '../lib/couplePhoto';
import { ZoomableImage } from './ZoomableImage';
import { colors, fonts } from '../theme';

type Props = {
  photos: Photo[];
  startIndex: number | null;
  token: string;
  onClose: () => void;
  onDelete: (photo: Photo) => Promise<void>;
  coverId?: string;
  onSetCover?: (photo: Photo) => Promise<void>;
};

function photoDate(p: Photo) {
  // imageMediaMetadata.time vem como "AAAA:MM:DD HH:MM:SS"
  if (p.takenAt) {
    const m = p.takenAt.match(/^(\d{4}):(\d{2}):(\d{2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  return new Date(p.createdTime);
}

export function PhotoViewer({ photos, startIndex, token, onClose, onDelete, coverId, onSetCover }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(startIndex ?? 0);
  const [zoomed, setZoomed] = useState(false);
  const [chrome, setChrome] = useState(true);
  const listRef = useRef<FlatList<Photo>>(null);

  useEffect(() => {
    if (startIndex !== null) {
      setIndex(startIndex);
      setChrome(true);
    }
  }, [startIndex]);

  useEffect(() => {
    if (startIndex !== null && photos.length === 0) onClose();
    else if (index >= photos.length && photos.length > 0) setIndex(photos.length - 1);
  }, [photos.length, index, startIndex, onClose]);

  const toggleChrome = useCallback(() => setChrome(c => !c), []);
  const current = photos[index];

  const confirmDelete = () => {
    if (!current) return;
    Alert.alert('Excluir foto?', 'Ela vai para a lixeira do Google Drive (dá para recuperar por 30 dias).', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => onDelete(current).catch(e => Alert.alert('Ops', String(e?.message ?? e))) },
    ]);
  };

  const isCover = !!current && current.id === coverId;
  const fail = (e: any) => Alert.alert('Ops', String(e?.message ?? e));
  const openMenu = () => {
    if (!current) return;
    const photo = current;
    Alert.alert('Esta foto', undefined, [
      ...(onSetCover && !isCover ? [{ text: 'Usar como capa do álbum', onPress: () => onSetCover(photo).catch(fail) }] : []),
      {
        text: 'Usar como foto de nós dois',
        onPress: () =>
          chooseCouplePhoto(photo)
            .then(() => Alert.alert('Pronto 💗', 'Essa é a nova foto da tela inicial, nos dois celulares.'))
            .catch(fail),
      },
      { text: 'Cancelar', style: 'cancel' as const },
    ]);
  };

  return (
    <Modal visible={startIndex !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.root}>
        <FlatList
          ref={listRef}
          data={photos}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          initialScrollIndex={startIndex ?? 0}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          keyExtractor={p => p.id}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={e => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          windowSize={3}
          renderItem={({ item }) => (
            <ZoomableImage
              source={photoSource(item, token, 2048)}
              placeholder={photoSource(item, token, 400)}
              onZoomChange={setZoomed}
              onTap={toggleChrome}
            />
          )}
        />

        {chrome && (
          <>
            <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
              <Pressable onPress={onClose} hitSlop={12} style={styles.iconBtn}>
                <Ionicons name="close" size={26} color="#fff" />
              </Pressable>
              <Text style={[styles.counter, { top: insets.top + 8 }]} pointerEvents="none">
                {photos.length ? `${index + 1} de ${photos.length}` : ''}
              </Text>
              <View style={styles.actions}>
                {isCover && (
                  <View style={styles.coverBadge}>
                    <Ionicons name="bookmark" size={14} color={colors.wine} />
                    <Text style={styles.coverText}>Capa</Text>
                  </View>
                )}
                <Pressable onPress={openMenu} hitSlop={12} style={styles.iconBtn}>
                  <Ionicons name="ellipsis-horizontal" size={22} color="#fff" />
                </Pressable>
                <Pressable onPress={confirmDelete} hitSlop={12} style={styles.iconBtn}>
                  <Ionicons name="trash-outline" size={22} color="#fff" />
                </Pressable>
              </View>
            </View>
            {current && (
              <View style={[styles.bottom, { paddingBottom: insets.bottom + 18 }]}>
                <Text style={styles.date}>{formatLongDate(photoDate(current))}</Text>
              </View>
            )}
          </>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#120809' },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10,
    backgroundColor: 'rgba(18,8,9,0.45)',
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  coverBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 15,
    backgroundColor: colors.gold,
  },
  coverText: { fontFamily: fonts.bodyBold, color: colors.wine, fontSize: 13 },
  counter: { position: 'absolute', left: 0, right: 0, lineHeight: 42, textAlign: 'center', fontFamily: fonts.bodyBold, color: '#fff', fontSize: 15 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', paddingTop: 14, backgroundColor: 'rgba(18,8,9,0.45)' },
  date: { fontFamily: fonts.titleItalic, color: colors.gold, fontSize: 16 },
});
