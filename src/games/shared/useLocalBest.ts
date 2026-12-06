import { useEffect, useState } from "react";

const records = new Map<string, number>();

export const useLocalBest = (key: string, score: number, finished: boolean) => {
  const [best, setBest] = useState(0);

  useEffect(() => {
    let stored = 0;
    try {
      stored = Number(localStorage.getItem(key));
    } catch {}
    const current = Math.max(records.get(key) ?? 0, Number.isFinite(stored) ? stored : 0);
    records.set(key, current);
    setBest(current);
  }, [key]);

  useEffect(() => {
    if (!finished) return;
    const current = Math.max(records.get(key) ?? 0, score);
    records.set(key, current);
    setBest(current);
    try {
      localStorage.setItem(key, String(current));
    } catch {}
  }, [key, score, finished]);

  return best;
};
