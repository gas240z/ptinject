import { useEffect, useState } from 'react';

/**
 * Streams text word-by-word smoothly on the client side without external APIs.
 */
export function useWordStream(fullText: string, active: boolean, wordsPerTick = 1, intervalMs = 34) {
  const [displayed, setDisplayed] = useState(active ? '' : fullText);
  const [isDone, setIsDone] = useState(!active);

  useEffect(() => {
    if (!active) {
      setDisplayed(fullText);
      setIsDone(true);
      return;
    }

    const tokens = fullText.match(/\S+\s*/g) ?? [];
    if (tokens.length === 0) {
      setDisplayed('');
      setIsDone(true);
      return;
    }

    setDisplayed('');
    setIsDone(false);
    let idx = 0;

    const timer = window.setInterval(() => {
      idx += wordsPerTick;
      if (idx >= tokens.length) {
        setDisplayed(fullText);
        setIsDone(true);
        window.clearInterval(timer);
      } else {
        setDisplayed(tokens.slice(0, idx).join(''));
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [fullText, active, wordsPerTick, intervalMs]);

  return { displayed, isDone };
}
