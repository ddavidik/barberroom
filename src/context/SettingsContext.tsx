import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { disposeSfx, setSfxEnabled } from "~/audio/sfx";

type Settings = {
  sound: boolean;
  lang: "cs";
};

type SettingsContextValue = Settings & {
  setSound: (on: boolean) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

const SOUND_KEY = "br.sound";

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<Settings>({ sound: false, lang: "cs" });
  useEffect(() => {
    try {
      const storedSound = localStorage.getItem(SOUND_KEY) === "on";
      setSfxEnabled(storedSound);
      setSettings((s) => ({ ...s, sound: storedSound }));
    } catch {}
    return disposeSfx;
  }, []);

  const setSound = useCallback((on: boolean) => {
    setSfxEnabled(on, true);
    setSettings((s) => ({ ...s, sound: on }));
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(SOUND_KEY, on ? "on" : "off");
      } catch {}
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
