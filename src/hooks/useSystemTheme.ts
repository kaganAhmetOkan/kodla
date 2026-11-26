import { useState, useEffect } from "react";

type Theme = "light" | "dark";

const query = "(prefers-color-scheme: dark)";

export function useSystemTheme(): Theme {
  const [theme, setTheme] = useState<Theme>(() =>
    window.matchMedia(query).matches ? "dark" : "light",
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const syncTheme = (event: MediaQueryListEvent) => {
      setTheme(() => (event.matches ? "dark" : "light"));
    };

    media.addEventListener("change", syncTheme);

    return () => {
      media.removeEventListener("change", syncTheme);
    };
  }, []);

  return theme;
}
