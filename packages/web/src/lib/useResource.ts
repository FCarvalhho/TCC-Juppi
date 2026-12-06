import { useEffect, useState } from 'react';

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, key: string) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>({ key: '' });
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ key, error: error instanceof Error ? error.message : 'Não foi possível carregar os dados.' });
    });
    return () => controller.abort();
  }, [load, key]);
  return result.key === key ? { data: result.data, error: result.error, loading: false } : { loading: true, data: undefined, error: undefined };
}
