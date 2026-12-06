import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

type Resource<T> = { loading: boolean; data: T | null; error: string };
export function useWorkspaceResource<T>(load: () => Promise<T>) {
  const generation = useRef(0);
  const [state, setState] = useState<Resource<T>>({ loading: true, data: null, error: '' });
  const refresh = useCallback(() => {
    const request = ++generation.current;
    setState({ loading: true, data: null, error: '' });
    Promise.resolve().then(load)
      .then((data) => { if (generation.current === request) setState({ loading: false, data, error: '' }); })
      .catch((error: unknown) => { if (generation.current === request) setState({ loading: false, data: null, error: error instanceof Error ? error.message : 'Não foi possível carregar os dados.' }); });
  }, [load]);
  useFocusEffect(useCallback(() => {
    refresh();
    return () => { generation.current++; };
  }, [refresh]));
  return { ...state, refresh };
}
