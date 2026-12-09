import { FileSystemUploadType, uploadAsync } from 'expo-file-system/legacy';
import { getAccessToken } from './google';
import { DRIVE_ROOT_NAME } from '../data/config';

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER = 'application/vnd.google-apps.folder';
const ROOT_PROP = "properties has { key='amorRoot' and value='1' }";

type Cover = { id: string; thumbnailLink?: string };
export type Album = { id: string; name: string; createdTime: string; coverId?: string; cover?: Cover };
export type Photo = {
  id: string;
  name: string;
  thumbnailLink?: string;
  createdTime: string;
  takenAt?: string;
  width?: number;
  height?: number;
};

export class DriveError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(url: string, init: RequestInit = {}, stale?: string): Promise<T> {
  const token = await getAccessToken(stale);
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
  });
  if (res.status === 401 && !stale) return request<T>(url, init, token);
  if (!res.ok) {
    let msg = `Erro ${res.status} no Google Drive`;
    try {
      const body = await res.json();
      msg = body?.error?.message ?? msg;
    } catch {}
    throw new DriveError(res.status, msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

function listUrl(params: Record<string, string>) {
  const search = new URLSearchParams({ supportsAllDrives: 'true', includeItemsFromAllDrives: 'true', ...params });
  return `${API}/files?${search.toString()}`;
}

/** Acha a pasta da galeria (no seu Drive ou compartilhada com você). */
export type Root = { id: string; name: string; ownedByMe: boolean; properties?: Record<string, string> };

export async function findRoot(): Promise<Root | null> {
  const res = await request<{ files: Root[] }>(
    listUrl({
      q: `mimeType='${FOLDER}' and ${ROOT_PROP} and trashed=false`,
      fields: 'files(id,name,ownedByMe,properties)',
      orderBy: 'createdTime',
      pageSize: '5',
    }),
  );
  return res.files[0] ?? null;
}

export async function createRoot() {
  return request<{ id: string; name: string }>(`${API}/files?fields=id,name`, {
    method: 'POST',
    body: JSON.stringify({ name: DRIVE_ROOT_NAME, mimeType: FOLDER, properties: { amorRoot: '1' } }),
  });
}

export async function shareRoot(rootId: string, email: string) {
  await request(`${API}/files/${rootId}/permissions?sendNotificationEmail=true`, {
    method: 'POST',
    body: JSON.stringify({ role: 'writer', type: 'user', emailAddress: email.trim() }),
  });
}

/** Capa escolhida (guardada na própria pasta) ou, se não houver, a primeira foto do álbum. */
async function coverOf(album: { id: string; properties?: Record<string, string> }): Promise<Cover | undefined> {
  const chosen = album.properties?.coverId;
  if (chosen) {
    const file = await request<Cover & { trashed?: boolean }>(`${API}/files/${chosen}?fields=id,thumbnailLink,trashed&supportsAllDrives=true`).catch(
      () => undefined,
    );
    if (file && !file.trashed) return { id: file.id, thumbnailLink: file.thumbnailLink };
  }
  const res = await request<{ files: Cover[] }>(
    listUrl({
      q: `'${album.id}' in parents and mimeType contains 'image/' and trashed=false`,
      fields: 'files(id,thumbnailLink)',
      orderBy: 'name',
      pageSize: '1',
    }),
  );
  return res.files[0];
}

export async function listAlbums(rootId: string): Promise<Album[]> {
  const res = await request<{ files: (Album & { properties?: Record<string, string> })[] }>(
    listUrl({
      q: `'${rootId}' in parents and mimeType='${FOLDER}' and trashed=false`,
      fields: 'files(id,name,createdTime,properties)',
      orderBy: 'createdTime desc',
      pageSize: '200',
    }),
  );
  return Promise.all(
    res.files.map(async ({ properties, ...a }) => ({
      ...a,
      coverId: properties?.coverId,
      cover: await coverOf({ id: a.id, properties }).catch(() => undefined),
    })),
  );
}

export async function getImage(id: string) {
  return request<{ id: string; thumbnailLink?: string; trashed?: boolean }>(
    `${API}/files/${id}?fields=id,thumbnailLink,trashed&supportsAllDrives=true`,
  );
}

/** Foto de nós dois da tela inicial, guardada na pasta da galeria (vale para os dois celulares). */
export async function setCouplePhoto(photoId: string) {
  const root = await findRoot();
  if (!root) throw new Error('Não achei a pasta da galeria.');
  await request(`${API}/files/${root.id}?fields=id&supportsAllDrives=true`, {
    method: 'PATCH',
    body: JSON.stringify({ properties: { couplePhotoId: photoId } }),
  });
}

/** Define a foto de capa do álbum (vale para os dois celulares). */
export async function setAlbumCover(albumId: string, photoId: string) {
  await request(`${API}/files/${albumId}?fields=id&supportsAllDrives=true`, {
    method: 'PATCH',
    body: JSON.stringify({ properties: { coverId: photoId } }),
  });
}

export async function createAlbum(rootId: string, name: string) {
  return request<Album>(`${API}/files?fields=id,name,createdTime`, {
    method: 'POST',
    body: JSON.stringify({ name: name.trim(), mimeType: FOLDER, parents: [rootId] }),
  });
}

export async function renameAlbum(id: string, name: string) {
  await request(`${API}/files/${id}?fields=id`, { method: 'PATCH', body: JSON.stringify({ name: name.trim() }) });
}

/** Manda para a lixeira do Drive (dá para recuperar por 30 dias). */
export async function trashFile(id: string) {
  await request(`${API}/files/${id}?fields=id`, { method: 'PATCH', body: JSON.stringify({ trashed: true }) });
}

export async function listPhotos(albumId: string, pageToken?: string) {
  const params: Record<string, string> = {
    q: `'${albumId}' in parents and mimeType contains 'image/' and trashed=false`,
    fields: 'nextPageToken,files(id,name,thumbnailLink,createdTime,imageMediaMetadata(time,width,height,rotation))',
    orderBy: 'createdTime desc',
    pageSize: '60',
  };
  if (pageToken) params.pageToken = pageToken;
  const res = await request<{
    nextPageToken?: string;
    files: (Photo & { imageMediaMetadata?: { time?: string; width?: number; height?: number; rotation?: number } })[];
  }>(listUrl(params));
  return {
    nextPageToken: res.nextPageToken,
    photos: res.files.map(({ imageMediaMetadata: m, ...f }) => {
      const rotated = m?.rotation === 1 || m?.rotation === 3;
      return { ...f, takenAt: m?.time, width: rotated ? m?.height : m?.width, height: rotated ? m?.width : m?.height };
    }) as Photo[],
  };
}

export async function uploadPhoto(albumId: string, file: { uri: string; mimeType?: string | null; fileName?: string | null }) {
  const mime = file.mimeType || 'image/jpeg';
  const name = file.fileName || `foto-${Date.now()}.jpg`;
  const token = await getAccessToken();
  const start = await fetch(`${UPLOAD}/files?uploadType=resumable&fields=id`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Upload-Content-Type': mime },
    body: JSON.stringify({ name, parents: [albumId] }),
  });
  const location = start.headers.get('location') ?? start.headers.get('Location');
  if (!start.ok || !location) throw new DriveError(start.status, 'Não consegui iniciar o envio da foto.');
  const res = await uploadAsync(location, file.uri, {
    httpMethod: 'PUT',
    uploadType: FileSystemUploadType.BINARY_CONTENT,
    headers: { 'Content-Type': mime },
  });
  if (res.status < 200 || res.status >= 300) throw new DriveError(res.status, 'Falha ao enviar a foto.');
}

/** Fonte de imagem autenticada para o expo-image, no tamanho pedido. */
export function photoSource(photo: { id: string; thumbnailLink?: string }, token: string, size: number) {
  const uri = photo.thumbnailLink
    ? photo.thumbnailLink.replace(/=s\d+$/, `=s${size}`)
    : `${API}/files/${photo.id}?alt=media`;
  return { uri, headers: { Authorization: `Bearer ${token}` }, cacheKey: `${photo.id}-${size}` };
}

