import { useEffect, useState } from 'react';
import { getAccessToken } from './google';

/** Token atual para carregar imagens do Drive; renova a cada 20 minutos. */
export function useDriveToken(enabled = true) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const load = () =>
      getAccessToken()
        .then(t => alive && setToken(t))
        .catch(() => {});
    load();
    const id = setInterval(load, 20 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [enabled]);
  return token;
}
