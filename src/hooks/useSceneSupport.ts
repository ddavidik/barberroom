import { useEffect, useState } from "react";

type NavigatorWithMemory = Navigator & { deviceMemory?: number };

// WebGL context probe — throws / returns null on blocked or missing support
const detectWebGL = (): boolean => {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
};

/**
 * True when the 3D scene layer is safe to render.
 * SSR-safe: defaults to false (CSS carousel) and only upgrades after mount,
 * so the prerendered HTML always matches the first client render.
 */
export const useSceneSupport = (): boolean => {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as NavigatorWithMemory;
    const lowEnd =
      (nav.deviceMemory !== undefined && nav.deviceMemory < 4) || nav.hardwareConcurrency < 4;

    const webgl = !lowEnd && detectWebGL();
    const update = () => setSupported(!reducedMotion.matches && webgl);
    update();
    reducedMotion.addEventListener("change", update);
    return () => reducedMotion.removeEventListener("change", update);
  }, []);

  return supported;
};
