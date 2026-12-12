import { useEffect, useState } from "react";
import { fetchHealth } from "../services/healthService";
import { SystemHealth } from "../types";

export function useSystemHealth(pollMs = 60000) {
  const [health, setHealth] = useState<SystemHealth | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const data = await fetchHealth();
        if (mounted) setHealth(data);
      } catch {
        if (mounted) setHealth(null);
      }
    }
    load();
    const interval = setInterval(load, pollMs);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [pollMs]);

  return health;
}
