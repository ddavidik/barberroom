import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useSfx } from "./useSfx";

export const HANDOFF_MS = 900;
export const isOrdinaryClick = (event: MouseEvent<HTMLAnchorElement>) =>
  !event.defaultPrevented &&
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey &&
  event.currentTarget.target !== "_blank";

export const useHandoff = () => {
  const [label, setLabel] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const play = useSfx();
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );
  const begin = (event: MouseEvent<HTMLAnchorElement>, nextLabel: string, complete: () => void) => {
    if (!isOrdinaryClick(event) || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    event.preventDefault();
    if (timer.current !== null) return;
    play("glitch");
    setLabel(nextLabel);
    timer.current = setTimeout(() => {
      timer.current = null;
      setLabel(null);
      complete();
    }, HANDOFF_MS);
  };
  return { label, begin };
};
