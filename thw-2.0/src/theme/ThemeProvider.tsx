import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { ThemePreference } from "../lib/types";

const defaults: ThemePreference = {
  theme: "default",
  mode: "glass",
  language: "en",
  movingColors: true,
  blobsEnabled: true,
};

const ThemeContext = createContext<ThemePreference>(defaults);

function apply(pref: ThemePreference) {
  const root = document.documentElement;
  root.setAttribute("data-theme", pref.theme);
  root.setAttribute("data-mode", pref.mode);
  root.setAttribute("lang", pref.language);
  root.classList.toggle("thw-still", !pref.movingColors);
  root.classList.toggle("thw-no-blobs", !pref.blobsEnabled);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPref] = useState<ThemePreference>(defaults);

  useEffect(() => {
    invoke<ThemePreference>("get_settings")
      .then((settings) => setPref(settings))
      .catch(() => apply(defaults));
  }, []);

  useEffect(() => apply(pref), [pref]);

  return <ThemeContext.Provider value={pref}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
