import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Anmeldung, Skatespots, Treffen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [anmeldung, setAnmeldung] = useState<Anmeldung[]>([]);
  const [skatespots, setSkatespots] = useState<Skatespots[]>([]);
  const [treffen, setTreffen] = useState<Treffen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [anmeldungData, skatespotsData, treffenData] = await Promise.all([
        LivingAppsService.getAnmeldung(),
        LivingAppsService.getSkatespots(),
        LivingAppsService.getTreffen(),
      ]);
      setAnmeldung(anmeldungData);
      setSkatespots(skatespotsData);
      setTreffen(treffenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [anmeldungData, skatespotsData, treffenData] = await Promise.all([
          LivingAppsService.getAnmeldung(),
          LivingAppsService.getSkatespots(),
          LivingAppsService.getTreffen(),
        ]);
        setAnmeldung(anmeldungData);
        setSkatespots(skatespotsData);
        setTreffen(treffenData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const skatespotsMap = useMemo(() => {
    const m = new Map<string, Skatespots>();
    skatespots.forEach(r => m.set(r.record_id, r));
    return m;
  }, [skatespots]);

  const treffenMap = useMemo(() => {
    const m = new Map<string, Treffen>();
    treffen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [treffen]);

  return { anmeldung, setAnmeldung, skatespots, setSkatespots, treffen, setTreffen, loading, error, fetchAll, skatespotsMap, treffenMap };
}