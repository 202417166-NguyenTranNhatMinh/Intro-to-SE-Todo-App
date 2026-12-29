import { useLayoutEffect, useState } from "react";

export type Theme = "light" | "dark";

function readTheme(key: string): Theme {
  try { return localStorage.getItem(key) === "dark" ? "dark" : "light"; }
  catch { return "light"; }
}

export function useTheme(userId?: string) {
  const key = "pulseflow:theme:" + (userId ?? "guest");
  const [theme, setTheme] = useState(() => readTheme(key));
  const [storageError, setStorageError] = useState(false);

  useLayoutEffect(() => {
    setTheme(readTheme(key));
    setStorageError(false);
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) setTheme(readTheme(key));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function chooseTheme(next: Theme) {
    setTheme(next);
    try { localStorage.setItem(key, next); setStorageError(false); }
    catch { setStorageError(true); }
  }
  return { theme, chooseTheme, storageError };
}
