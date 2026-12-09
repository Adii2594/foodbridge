import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../services/api";

// Runs an async loader on mount and whenever `deps` change; exposes { data, loading, error, reload }.
// The loader may be an inline function: it is read through a ref, so only `deps` trigger a refetch.
export default function useAsync(loader, deps = []) {
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const [state, setState] = useState({ data: null, loading: true, error: "" });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      setState({ data: await loaderRef.current(), loading: false, error: "" });
    } catch (err) {
      setState({ data: null, loading: false, error: getErrorMessage(err) });
    }
  }, deps);

  useEffect(() => { run(); }, [run]);
  return { ...state, reload: run };
}
