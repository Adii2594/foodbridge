import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../services/api";

// Runs an async loader on mount and exposes { data, loading, error, reload }.
// Pass a stable function (the services below are module-level, so they are).
export default function useAsync(loader) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });

  const run = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      setState({ data: await loader(), loading: false, error: "" });
    } catch (err) {
      setState({ data: null, loading: false, error: getErrorMessage(err) });
    }
  }, [loader]);

  useEffect(() => { run(); }, [run]);
  return { ...state, reload: run };
}
