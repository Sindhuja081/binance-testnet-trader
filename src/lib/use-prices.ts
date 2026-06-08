import { useEffect, useRef, useState } from "react";
import { fetchPrices } from "./trading-api";

export function usePrices(symbols: string[], intervalMs = 10_000) {
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [prev, setPrev] = useState<Record<string, string>>({});
  const [error, setError] = useState(false);
  const prevRef = useRef<Record<string, string>>({});

  useEffect(() => {
    let active = true;

    const tick = async () => {
      try {
        const next = await fetchPrices(symbols);
        if (!active) return;
        setPrev(prevRef.current);
        prevRef.current = next;
        setPrices(next);
        setError(false);
      } catch {
        if (active) setError(true);
      }
    };

    tick();
    const id = window.setInterval(tick, intervalMs);
    return () => {
      active = false;
      window.clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbols.join(","), intervalMs]);

  return { prices, prev, error };
}
