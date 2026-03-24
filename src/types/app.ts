// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Anmeldung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    treffen?: string; // applookup -> URL zu 'Treffen' Record
    teilnehmer?: string; // applookup -> URL zu 'UnknownApp' Record
    anmeldedatum?: string; // Format: YYYY-MM-DD oder ISO String
    notizen?: string;
  };
}

export interface Skatespots {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    spot_name?: string;
    strasse?: string;
    hausnummer?: string;
    postleitzahl?: string;
    stadt?: string;
    beschreibung?: string;
    schwierigkeitsgrad?: LookupValue;
    features?: LookupValue[];
    standort?: GeoLocation; // { lat, long, info }
  };
}

export interface Treffen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    datum_uhrzeit?: string; // Format: YYYY-MM-DD oder ISO String
    skatespot?: string; // applookup -> URL zu 'Skatespots' Record
    beschreibung?: string;
    max_teilnehmer?: number;
    mindest_skill_level?: LookupValue;
  };
}

export const APP_IDS = {
  ANMELDUNG: '69aeb3363f2437309f366816',
  SKATESPOTS: '69aeb327071a660da50f3dbd',
  TREFFEN: '69aeb33410e9ac532e65786e',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  skatespots: {
    schwierigkeitsgrad: [{ key: "anfaenger", label: "Anfänger" }, { key: "fortgeschritten", label: "Fortgeschritten" }, { key: "profi", label: "Profi" }, { key: "alle_level", label: "Alle Level" }],
    features: [{ key: "halfpipe", label: "Halfpipe" }, { key: "quarter", label: "Quarter" }, { key: "rail", label: "Rail" }, { key: "stairs", label: "Stairs" }, { key: "ledges", label: "Ledges" }, { key: "bowl", label: "Bowl" }, { key: "flatground", label: "Flatground" }, { key: "manual_pad", label: "Manual Pad" }],
  },
  treffen: {
    mindest_skill_level: [{ key: "anfaenger", label: "Anfänger" }, { key: "fortgeschritten", label: "Fortgeschritten" }, { key: "profi", label: "Profi" }, { key: "alle_level", label: "Alle Level willkommen" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'anmeldung': {
    'treffen': 'applookup/select',
    'teilnehmer': 'applookup/select',
    'anmeldedatum': 'date/date',
    'notizen': 'string/textarea',
  },
  'skatespots': {
    'spot_name': 'string/text',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'stadt': 'string/text',
    'beschreibung': 'string/textarea',
    'schwierigkeitsgrad': 'lookup/select',
    'features': 'multiplelookup/checkbox',
    'standort': 'geo',
  },
  'treffen': {
    'titel': 'string/text',
    'datum_uhrzeit': 'date/datetimeminute',
    'skatespot': 'applookup/select',
    'beschreibung': 'string/textarea',
    'max_teilnehmer': 'number',
    'mindest_skill_level': 'lookup/select',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateAnmeldung = StripLookup<Anmeldung['fields']>;
export type CreateSkatespots = StripLookup<Skatespots['fields']>;
export type CreateTreffen = StripLookup<Treffen['fields']>;