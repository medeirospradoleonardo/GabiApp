import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';
import { checkNativeRelease, type NativeRelease } from './nativeUpdate';

const NATIVE_CHECK_EVERY = 10 * 60 * 1000;

/**
 * Ao abrir o app e sempre que ele volta pro primeiro plano:
 * 1. procura uma versão nativa nova (APK no GitHub Releases) → `nativeRelease`;
 * 2. procura atualização pelo ar (EAS Update), baixa em segundo plano → `ready`.
 */
export function useAppUpdates() {
  const [ready, setReady] = useState(false);
  const [nativeRelease, setNativeRelease] = useState<NativeRelease | null>(null);
  const checking = useRef(false);
  const lastNativeCheck = useRef(0);
  const dismissed = useRef<string | null>(null);

  const check = useCallback(async () => {
    if (__DEV__ || checking.current) return;
    checking.current = true;
    try {
      if (Date.now() - lastNativeCheck.current > NATIVE_CHECK_EVERY) {
        lastNativeCheck.current = Date.now();
        const rel = await checkNativeRelease().catch(() => null);
        if (rel && rel.version !== dismissed.current) setNativeRelease(rel);
      }
      if (Updates.isEnabled) {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          const fetched = await Updates.fetchUpdateAsync();
          if (fetched.isNew) setReady(true);
        }
      }
    } catch {
      // sem internet ou servidor fora: tenta de novo na próxima abertura
    } finally {
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') check();
    });
    return () => sub.remove();
  }, [check]);

  const apply = useCallback(() => {
    Updates.reloadAsync().catch(() => {});
  }, []);

  const dismissNative = useCallback(() => {
    setNativeRelease(r => {
      dismissed.current = r?.version ?? null;
      return null;
    });
  }, []);

  return { ready, apply, nativeRelease, dismissNative };
}
