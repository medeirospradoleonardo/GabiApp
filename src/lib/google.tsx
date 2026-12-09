import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { GOOGLE_WEB_CLIENT_ID } from '../data/config';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';

GoogleSignin.configure({
  scopes: [DRIVE_SCOPE],
  webClientId: GOOGLE_WEB_CLIENT_ID || undefined,
});

export type GoogleUser = { email: string; name: string | null; photo: string | null };

type Ctx = {
  user: GoogleUser | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const GoogleContext = createContext<Ctx | null>(null);

let cachedToken: { value: string; at: number } | null = null;
let inflight: Promise<string> | null = null;

/**
 * Token de acesso válido para a API do Drive (o Google renova sozinho).
 * Passe `stale` com um token que voltou 401 para descartá-lo; pedidos simultâneos
 * compartilham a mesma renovação, para um não invalidar o token do outro.
 */
export async function getAccessToken(stale?: string): Promise<string> {
  if (cachedToken && cachedToken.value !== stale && Date.now() - cachedToken.at < 5 * 60 * 1000) return cachedToken.value;
  if (inflight) return inflight;
  inflight = (async () => {
    if (stale) await GoogleSignin.clearCachedAccessToken(stale).catch(() => {});
    const { accessToken } = await GoogleSignin.getTokens();
    cachedToken = { value: accessToken, at: Date.now() };
    return accessToken;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

export function GoogleProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        if (GoogleSignin.hasPreviousSignIn()) {
          const res = await GoogleSignin.signInSilently();
          if (res.type === 'success') {
            const u = res.data.user;
            setUser({ email: u.email, name: u.givenName ?? u.name, photo: u.photo });
          }
        }
      } catch {
        // sem sessão salva: mostra o botão de entrar
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signIn = useCallback(async () => {
    try {
      await GoogleSignin.hasPlayServices();
      const res = await GoogleSignin.signIn();
      if (isSuccessResponse(res)) {
        cachedToken = null;
        const u = res.data.user;
        setUser({ email: u.email, name: u.givenName ?? u.name, photo: u.photo });
      }
    } catch (e) {
      if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return;
      throw e;
    }
  }, []);

  const signOut = useCallback(async () => {
    cachedToken = null;
    await GoogleSignin.signOut();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, signOut }), [user, loading, signIn, signOut]);
  return <GoogleContext.Provider value={value}>{children}</GoogleContext.Provider>;
}

export function useGoogle() {
  const ctx = useContext(GoogleContext);
  if (!ctx) throw new Error('useGoogle fora do GoogleProvider');
  return ctx;
}
