import { useCallback, useEffect, useState } from 'react';

// Runs a loading function and keeps track of data, error and "still loading"
export function useLoad(load) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    load()
      .then((data) => !ignore && setState({ data, error: '', loading: false }))
      .catch((error) => !ignore && setState({ data: null, error: error.message, loading: false }));
    // ignore the answer if the page has changed in the meantime
    return () => {
      ignore = true;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}
