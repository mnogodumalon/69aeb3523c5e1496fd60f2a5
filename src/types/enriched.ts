import type { Anmeldung, Treffen } from './app';

export type EnrichedAnmeldung = Anmeldung & {
  treffenName: string;
};

export type EnrichedTreffen = Treffen & {
  skatespotName: string;
};
