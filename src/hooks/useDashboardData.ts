import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kurzregistrierung, Teilnehmerregistrierung, Teambildung, Projektregistrierung, Projektdefinition, Projektabgabe, PitchPraesentation } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kurzregistrierung, setKurzregistrierung] = useState<Kurzregistrierung[]>([]);
  const [teilnehmerregistrierung, setTeilnehmerregistrierung] = useState<Teilnehmerregistrierung[]>([]);
  const [teambildung, setTeambildung] = useState<Teambildung[]>([]);
  const [projektregistrierung, setProjektregistrierung] = useState<Projektregistrierung[]>([]);
  const [projektdefinition, setProjektdefinition] = useState<Projektdefinition[]>([]);
  const [projektabgabe, setProjektabgabe] = useState<Projektabgabe[]>([]);
  const [pitchPraesentation, setPitchPraesentation] = useState<PitchPraesentation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kurzregistrierungData, teilnehmerregistrierungData, teambildungData, projektregistrierungData, projektdefinitionData, projektabgabeData, pitchPraesentationData] = await Promise.all([
        LivingAppsService.getKurzregistrierung(),
        LivingAppsService.getTeilnehmerregistrierung(),
        LivingAppsService.getTeambildung(),
        LivingAppsService.getProjektregistrierung(),
        LivingAppsService.getProjektdefinition(),
        LivingAppsService.getProjektabgabe(),
        LivingAppsService.getPitchPraesentation(),
      ]);
      setKurzregistrierung(kurzregistrierungData);
      setTeilnehmerregistrierung(teilnehmerregistrierungData);
      setTeambildung(teambildungData);
      setProjektregistrierung(projektregistrierungData);
      setProjektdefinition(projektdefinitionData);
      setProjektabgabe(projektabgabeData);
      setPitchPraesentation(pitchPraesentationData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const teilnehmerregistrierungMap = useMemo(() => {
    const m = new Map<string, Teilnehmerregistrierung>();
    teilnehmerregistrierung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [teilnehmerregistrierung]);

  const teambildungMap = useMemo(() => {
    const m = new Map<string, Teambildung>();
    teambildung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [teambildung]);

  const projektdefinitionMap = useMemo(() => {
    const m = new Map<string, Projektdefinition>();
    projektdefinition.forEach(r => m.set(r.record_id, r));
    return m;
  }, [projektdefinition]);

  return { kurzregistrierung, setKurzregistrierung, teilnehmerregistrierung, setTeilnehmerregistrierung, teambildung, setTeambildung, projektregistrierung, setProjektregistrierung, projektdefinition, setProjektdefinition, projektabgabe, setProjektabgabe, pitchPraesentation, setPitchPraesentation, loading, error, fetchAll, teilnehmerregistrierungMap, teambildungMap, projektdefinitionMap };
}