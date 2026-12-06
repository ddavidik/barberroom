import { useCallback, useEffect, useRef } from "react";
import { playSfx, type SfxName } from "~/audio/sfx";

export const useSfx = () => {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return useCallback((name: SfxName) => playSfx(name, () => mounted.current), []);
};
