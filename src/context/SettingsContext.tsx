import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";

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
      setSettings((s) => ({ ...s, sound: storedSound }));
    } catch {}
  }, []);

  const setSound = useCallback((on: boolean) => {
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
