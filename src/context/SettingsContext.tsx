import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type Settings = {
  sound: boolean;
  /** Only "cs" is functional — EN is a Phase-MVP+ stub */
  lang: "cs";
};

type SettingsContextValue = Settings & {
  setSound: (on: boolean) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

const SOUND_KEY = "br.sound";

// SSR-safe lazy read — localStorage only touched on the client
const readInitial = (): Settings => ({
  sound: typeof window === "undefined" || localStorage.getItem(SOUND_KEY) !== "off",
  lang: "cs",
});

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<Settings>(readInitial);

  const setSound = useCallback((on: boolean) => {
    setSettings((s) => ({ ...s, sound: on }));
    if (typeof window !== "undefined") {
      localStorage.setItem(SOUND_KEY, on ? "on" : "off");
    }
  }, []);

  const value = useMemo(() => ({ ...settings, setSound }), [settings, setSound]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export const useSettings = (): SettingsContextValue => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
};
