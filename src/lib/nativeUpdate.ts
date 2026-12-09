import { Linking, Platform } from 'react-native';
import * as Updates from 'expo-updates';
import { cacheDirectory, createDownloadResumable, deleteAsync, getContentUriAsync } from 'expo-file-system/legacy';
import { RELEASES_REPO } from '../data/config';

export type NativeRelease = { version: string; notes: string; apkUrl: string; sizeMb: number };

/** Versão nativa instalada (o runtimeVersion usa a política appVersion = "version" do app.json). */
export function installedVersion(): string | null {
  return Updates.runtimeVersion ?? null;
}

function parse(v: string) {
  return v
    .replace(/^v/i, '')
    .split('.')
    .map(n => parseInt(n, 10) || 0);
}

export function isNewer(candidate: string, current: string) {
  const a = parse(candidate);
  const b = parse(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

/** Procura no GitHub Releases um APK de versão maior que a instalada. */
export async function checkNativeRelease(): Promise<NativeRelease | null> {
  const current = installedVersion();
  if (Platform.OS !== 'android' || !current) return null;
  const res = await fetch(`https://api.github.com/repos/${RELEASES_REPO}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) return null;
  const rel = await res.json();
  const asset = (rel.assets ?? []).find((a: any) => String(a.name).endsWith('.apk'));
  if (!asset || !isNewer(String(rel.tag_name), current)) return null;
  return {
    version: String(rel.tag_name).replace(/^v/i, ''),
    notes: String(rel.body ?? '').trim(),
    apkUrl: asset.browser_download_url,
    sizeMb: Math.round(asset.size / 1024 / 1024),
  };
}

/** Carrega o expo-intent-launcher só se o APK instalado já tiver o módulo nativo (2.2.0+). */
function intentLauncher(): typeof import('expo-intent-launcher') | null {
  try {
    return require('expo-intent-launcher');
  } catch {
    return null;
  }
}

/**
 * Baixa o APK e abre o instalador do Android. Em APKs antigos (sem o módulo
 * nativo de instalação) abre o link no navegador, que baixa e oferece instalar.
 */
export async function installRelease(release: NativeRelease, onProgress: (fraction: number) => void) {
  const launcher = intentLauncher();
  if (!launcher || !cacheDirectory) {
    await Linking.openURL(release.apkUrl);
    return;
  }
  const target = `${cacheDirectory}amor-${release.version}.apk`;
  await deleteAsync(target, { idempotent: true });
  const task = createDownloadResumable(release.apkUrl, target, {}, p => {
    if (p.totalBytesExpectedToWrite > 0) onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
  });
  const result = await task.downloadAsync();
  if (!result || result.status !== 200) throw new Error('Não consegui baixar a nova versão.');
  const contentUri = await getContentUriAsync(result.uri);
  await launcher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  });
}
