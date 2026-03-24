import type { EnrichedAnmeldung, EnrichedTreffen } from '@/types/enriched';
import type { Anmeldung, Skatespots, Treffen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface AnmeldungMaps {
  treffenMap: Map<string, Treffen>;
}

export function enrichAnmeldung(
  anmeldung: Anmeldung[],
  maps: AnmeldungMaps
): EnrichedAnmeldung[] {
  return anmeldung.map(r => ({
    ...r,
    treffenName: resolveDisplay(r.fields.treffen, maps.treffenMap, 'titel'),
  }));
}

interface TreffenMaps {
  skatespotsMap: Map<string, Skatespots>;
}

export function enrichTreffen(
  treffen: Treffen[],
  maps: TreffenMaps
): EnrichedTreffen[] {
  return treffen.map(r => ({
    ...r,
    skatespotName: resolveDisplay(r.fields.skatespot, maps.skatespotsMap, 'spot_name'),
  }));
}
