"use client";

import { useState } from "react";

/** Tracks which keys show their value. Everything starts hidden. */
export function useRevealed(keys: string[]) {
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());
  const allRevealed = keys.length > 0 && keys.every((key) => revealed.has(key));

  return {
    allRevealed,
    isRevealed: (key: string) => revealed.has(key),
    toggle: (key: string) =>
      setRevealed((current) => {
        const next = new Set(current);
        if (!next.delete(key)) next.add(key);
        return next;
      }),
    toggleAll: () => setRevealed(new Set(allRevealed ? [] : keys)),
  };
}
