import { useEffect, useState } from 'react';

type AsyncStatus<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

export const useAsyncData = <T,>(loader: () => Promise<T>, deps: unknown[] = []): AsyncStatus<T> => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const payload = await loader();
      setData(payload);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Unable to load data at the moment.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, refresh: fetchData };
};


