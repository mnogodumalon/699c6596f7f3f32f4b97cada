// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS } from '@/types/app';
import type { Kurzregistrierung, Teilnehmerregistrierung, Teambildung, Projektregistrierung, Projektdefinition, Projektabgabe, PitchPraesentation } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: string | null | undefined): string | null {
  if (!url) return null;
  // Extrahiere die letzten 24 Hex-Zeichen mit Regex
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

export class LivingAppsService {
  // --- KURZREGISTRIERUNG ---
  static async getKurzregistrierung(): Promise<Kurzregistrierung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURZREGISTRIERUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getKurzregistrierungEntry(id: string): Promise<Kurzregistrierung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURZREGISTRIERUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createKurzregistrierungEntry(fields: Kurzregistrierung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.KURZREGISTRIERUNG}/records`, { fields });
  }
  static async updateKurzregistrierungEntry(id: string, fields: Partial<Kurzregistrierung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.KURZREGISTRIERUNG}/records/${id}`, { fields });
  }
  static async deleteKurzregistrierungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.KURZREGISTRIERUNG}/records/${id}`);
  }

  // --- TEILNEHMERREGISTRIERUNG ---
  static async getTeilnehmerregistrierung(): Promise<Teilnehmerregistrierung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.TEILNEHMERREGISTRIERUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getTeilnehmerregistrierungEntry(id: string): Promise<Teilnehmerregistrierung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.TEILNEHMERREGISTRIERUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createTeilnehmerregistrierungEntry(fields: Teilnehmerregistrierung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.TEILNEHMERREGISTRIERUNG}/records`, { fields });
  }
  static async updateTeilnehmerregistrierungEntry(id: string, fields: Partial<Teilnehmerregistrierung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.TEILNEHMERREGISTRIERUNG}/records/${id}`, { fields });
  }
  static async deleteTeilnehmerregistrierungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.TEILNEHMERREGISTRIERUNG}/records/${id}`);
  }

  // --- TEAMBILDUNG ---
  static async getTeambildung(): Promise<Teambildung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.TEAMBILDUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getTeambildungEntry(id: string): Promise<Teambildung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.TEAMBILDUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createTeambildungEntry(fields: Teambildung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.TEAMBILDUNG}/records`, { fields });
  }
  static async updateTeambildungEntry(id: string, fields: Partial<Teambildung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.TEAMBILDUNG}/records/${id}`, { fields });
  }
  static async deleteTeambildungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.TEAMBILDUNG}/records/${id}`);
  }

  // --- PROJEKTREGISTRIERUNG ---
  static async getProjektregistrierung(): Promise<Projektregistrierung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.PROJEKTREGISTRIERUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getProjektregistrierungEntry(id: string): Promise<Projektregistrierung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.PROJEKTREGISTRIERUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createProjektregistrierungEntry(fields: Projektregistrierung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.PROJEKTREGISTRIERUNG}/records`, { fields });
  }
  static async updateProjektregistrierungEntry(id: string, fields: Partial<Projektregistrierung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.PROJEKTREGISTRIERUNG}/records/${id}`, { fields });
  }
  static async deleteProjektregistrierungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.PROJEKTREGISTRIERUNG}/records/${id}`);
  }

  // --- PROJEKTDEFINITION ---
  static async getProjektdefinition(): Promise<Projektdefinition[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.PROJEKTDEFINITION}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getProjektdefinitionEntry(id: string): Promise<Projektdefinition | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.PROJEKTDEFINITION}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createProjektdefinitionEntry(fields: Projektdefinition['fields']) {
    return callApi('POST', `/apps/${APP_IDS.PROJEKTDEFINITION}/records`, { fields });
  }
  static async updateProjektdefinitionEntry(id: string, fields: Partial<Projektdefinition['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.PROJEKTDEFINITION}/records/${id}`, { fields });
  }
  static async deleteProjektdefinitionEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.PROJEKTDEFINITION}/records/${id}`);
  }

  // --- PROJEKTABGABE ---
  static async getProjektabgabe(): Promise<Projektabgabe[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.PROJEKTABGABE}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getProjektabgabeEntry(id: string): Promise<Projektabgabe | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.PROJEKTABGABE}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createProjektabgabeEntry(fields: Projektabgabe['fields']) {
    return callApi('POST', `/apps/${APP_IDS.PROJEKTABGABE}/records`, { fields });
  }
  static async updateProjektabgabeEntry(id: string, fields: Partial<Projektabgabe['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.PROJEKTABGABE}/records/${id}`, { fields });
  }
  static async deleteProjektabgabeEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.PROJEKTABGABE}/records/${id}`);
  }

  // --- PITCH_PRAESENTATION ---
  static async getPitchPraesentation(): Promise<PitchPraesentation[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.PITCH_PRAESENTATION}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getPitchPraesentationEntry(id: string): Promise<PitchPraesentation | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.PITCH_PRAESENTATION}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createPitchPraesentationEntry(fields: PitchPraesentation['fields']) {
    return callApi('POST', `/apps/${APP_IDS.PITCH_PRAESENTATION}/records`, { fields });
  }
  static async updatePitchPraesentationEntry(id: string, fields: Partial<PitchPraesentation['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.PITCH_PRAESENTATION}/records/${id}`, { fields });
  }
  static async deletePitchPraesentationEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.PITCH_PRAESENTATION}/records/${id}`);
  }

}