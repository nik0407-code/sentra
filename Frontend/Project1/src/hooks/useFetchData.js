import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../utils/helpers';

export function useFetchData(
  fetcher,
  { initialData = null, errorMessage = 'Failed to load data.', enabled = true } = {}
) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;

    fetcher()
      .then((result) => {
        if (active) {
          setData(result);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err, errorMessage));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetcher, enabled, errorMessage, reloadTick]);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadTick((tick) => tick + 1);
  }, []);

  return { data, setData, loading, error, reload };
}

export default useFetchData;
