// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface Kurzregistrierung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    nachname?: string;
    email?: string;
    vorname?: string;
  };
}

export interface Teilnehmerregistrierung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    studiengang?: string;
    semester?: number;
    matrikelnummer?: string;
    vorerfahrung?: string;
    gruppe?: string;
    gruppenzusammensetzung?: string;
    ich_bin_noch_aktiv?: string;
    thema?: string;
    abgegeben?: string;
    studienarbeit?: string;
    praesenation?: string;
    link_zum_mvp?: string;
    zusatzdatei_1?: string;
    zusatzdatei_2?: string;
    anmerkungen?: string;
    anmerkungen2?: string;
  };
}

export interface Teambildung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    teamname?: string;
    teammitglieder?: string;
    teamleiter?: string; // applookup -> URL zu 'Teilnehmerregistrierung' Record
    kontakt_email?: string;
  };
}

export interface Projektregistrierung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    projekt_problembereich?: 'bildung' | 'umwelt_nachhaltigkeit' | 'gesundheitswesen' | 'mobilitaet_transport' | 'digitalisierung' | 'soziale_probleme' | 'wirtschaft_finanzen' | 'energie';
    projekt_problem?: string;
    projekt_loesung?: string;
    projekt_zielgruppe?: string;
    team_auswahl?: string; // applookup -> URL zu 'Teambildung' Record
  };
}

export interface Projektdefinition {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    team?: string; // applookup -> URL zu 'Teambildung' Record
    problembereich?: 'gesundheitswesen' | 'bildung' | 'umwelt_nachhaltigkeit' | 'mobilitaet_transport' | 'digitalisierung' | 'soziale_probleme' | 'wirtschaft_finanzen' | 'energie';
    problem_beschreibung?: string;
    loesung_beschreibung?: string;
    zielgruppe?: string;
    marketingkonzept?: string;
    preismodell?: string;
    business_model_canvas?: string;
  };
}

export interface Projektabgabe {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    projekt?: string; // applookup -> URL zu 'Projektdefinition' Record
    abgabe_datum?: string; // Format: YYYY-MM-DD oder ISO String
    projektdokumentation?: string;
    praesentation?: string;
    business_model_canvas_final?: string;
    zusaetzliche_materialien?: string;
    projektzusammenfassung?: string;
    lessons_learned?: string;
  };
}

export interface PitchPraesentation {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    projekt_pitch?: string; // applookup -> URL zu 'Projektdefinition' Record
    pitch_datum?: string; // Format: YYYY-MM-DD oder ISO String
    pitch_dauer?: number;
    pitch_folien?: string;
    demo_material?: string;
    innovation_bewertung?: 'sehr_gut' | 'gut' | 'befriedigend' | 'ausreichend' | 'mangelhaft';
    umsetzbarkeit_bewertung?: 'sehr_gut' | 'gut' | 'befriedigend' | 'ausreichend' | 'mangelhaft';
    praesentation_bewertung?: 'ausreichend' | 'mangelhaft' | 'sehr_gut' | 'gut' | 'befriedigend';
    feedback?: string;
  };
}

export const APP_IDS = {
  KURZREGISTRIERUNG: '699c653eb3723d09e88738f6',
  TEILNEHMERREGISTRIERUNG: '699c6552572cb23a0709bec2',
  TEAMBILDUNG: '699c6553d29a535722a2eaca',
  PROJEKTREGISTRIERUNG: '699c6553e28c680d95c7a8ec',
  PROJEKTDEFINITION: '699c6554365748d70c54de62',
  PROJEKTABGABE: '699c655521b90fee553e795c',
  PITCH_PRAESENTATION: '699c6556bcef9ab869c45d9b',
} as const;

// Helper Types for creating new records
export type CreateKurzregistrierung = Kurzregistrierung['fields'];
export type CreateTeilnehmerregistrierung = Teilnehmerregistrierung['fields'];
export type CreateTeambildung = Teambildung['fields'];
export type CreateProjektregistrierung = Projektregistrierung['fields'];
export type CreateProjektdefinition = Projektdefinition['fields'];
export type CreateProjektabgabe = Projektabgabe['fields'];
export type CreatePitchPraesentation = PitchPraesentation['fields'];