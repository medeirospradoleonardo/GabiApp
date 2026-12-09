import { useCallback, useEffect, useState } from 'react';
import { documentDirectory, readAsStringAsync, writeAsStringAsync } from 'expo-file-system/legacy';
import { findRoot, getImage, photoSource, setCouplePhoto as saveOnDrive } from './drive';
import { useGoogle } from './google';
import { useDriveToken } from './useDriveToken';

/**
 * Foto de nós dois da tela inicial. A escolha fica na pasta da galeria do Drive
 * (os dois celulares veem a mesma) e uma cópia local deixa ela aparecer na hora,
 * mesmo antes do login carregar.
 */
type Saved = { id: string; thumbnailLink?: string };

const FILE = `${documentDirectory}couple-photo.json`;
const SIZE = 600;
const listeners = new Set<(p: Saved | null) => void>();
let current: Saved | null | undefined;

async function readSaved(): Promise<Saved | null> {
  if (current !== undefined) return current;
  try {
    current = JSON.parse(await readAsStringAsync(FILE));
  } catch {
    current = null;
  }
  return current ?? null;
}

function publish(p: Saved | null) {
  current = p;
  writeAsStringAsync(FILE, JSON.stringify(p)).catch(() => {});
  listeners.forEach(l => l(p));
}

export async function chooseCouplePhoto(photo: { id: string; thumbnailLink?: string }) {
  await saveOnDrive(photo.id);
  publish({ id: photo.id, thumbnailLink: photo.thumbnailLink });
}

export function useCouplePhoto() {
  const { user } = useGoogle();
  const token = useDriveToken(!!user);
  const [photo, setPhoto] = useState<Saved | null>(current ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    readSaved().then(setPhoto);
    const l = (p: Saved | null) => {
      setFailed(false);
      setPhoto(p);
    };
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  // confere no Drive se a outra pessoa trocou a foto
  useEffect(() => {
    if (!user) return;
    (async () => {
      const root = await findRoot();
      const id = root?.properties?.couplePhotoId;
      if (!id) return;
      const saved = await readSaved();
      if (saved?.id === id && saved.thumbnailLink) return;
      const file = await getImage(id);
      if (!file.trashed) publish({ id: file.id, thumbnailLink: file.thumbnailLink });
    })().catch(() => {});
  }, [user]);

  // só desiste da miniatura quando já havia token (sem token, o erro é só falta de cache)
  const onError = useCallback(() => {
    if (token) setFailed(true);
  }, [token]);

  if (!photo) return { source: null, key: 'default', onError };
  const src = photoSource(failed ? { id: photo.id } : photo, token ?? '', SIZE);
  return {
    source: { ...src, cacheKey: `couple-${photo.id}` },
    // remonta a imagem quando o token chega ou quando cai para a foto original
    key: `${photo.id}-${token ? 1 : 0}-${failed ? 1 : 0}`,
    onError,
  };
}
