import type { EnrichedPitchPraesentation, EnrichedProjektabgabe, EnrichedProjektdefinition, EnrichedProjektregistrierung, EnrichedTeambildung } from '@/types/enriched';
import type { PitchPraesentation, Projektabgabe, Projektdefinition, Projektregistrierung, Teambildung, Teilnehmerregistrierung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: string | undefined, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface TeambildungMaps {
  teilnehmerregistrierungMap: Map<string, Teilnehmerregistrierung>;
}

export function enrichTeambildung(
  teambildung: Teambildung[],
  maps: TeambildungMaps
): EnrichedTeambildung[] {
  return teambildung.map(r => ({
    ...r,
    teammitgliederName: resolveDisplay(r.fields.teammitglieder, maps.teilnehmerregistrierungMap, 'vorname', 'nachname'),
    teamleiterName: resolveDisplay(r.fields.teamleiter, maps.teilnehmerregistrierungMap, 'vorname', 'nachname'),
  }));
}

interface ProjektregistrierungMaps {
  teambildungMap: Map<string, Teambildung>;
}

export function enrichProjektregistrierung(
  projektregistrierung: Projektregistrierung[],
  maps: ProjektregistrierungMaps
): EnrichedProjektregistrierung[] {
  return projektregistrierung.map(r => ({
    ...r,
    team_auswahlName: resolveDisplay(r.fields.team_auswahl, maps.teambildungMap, 'teamname'),
  }));
}

interface ProjektdefinitionMaps {
  teambildungMap: Map<string, Teambildung>;
}

export function enrichProjektdefinition(
  projektdefinition: Projektdefinition[],
  maps: ProjektdefinitionMaps
): EnrichedProjektdefinition[] {
  return projektdefinition.map(r => ({
    ...r,
    teamName: resolveDisplay(r.fields.team, maps.teambildungMap, 'teamname'),
  }));
}

interface ProjektabgabeMaps {
  projektdefinitionMap: Map<string, Projektdefinition>;
}

export function enrichProjektabgabe(
  projektabgabe: Projektabgabe[],
  maps: ProjektabgabeMaps
): EnrichedProjektabgabe[] {
  return projektabgabe.map(r => ({
    ...r,
    projektName: resolveDisplay(r.fields.projekt, maps.projektdefinitionMap, 'problem_beschreibung'),
  }));
}

interface PitchPraesentationMaps {
  projektdefinitionMap: Map<string, Projektdefinition>;
}

export function enrichPitchPraesentation(
  pitchPraesentation: PitchPraesentation[],
  maps: PitchPraesentationMaps
): EnrichedPitchPraesentation[] {
  return pitchPraesentation.map(r => ({
    ...r,
    projekt_pitchName: resolveDisplay(r.fields.projekt_pitch, maps.projektdefinitionMap, 'problem_beschreibung'),
  }));
}
