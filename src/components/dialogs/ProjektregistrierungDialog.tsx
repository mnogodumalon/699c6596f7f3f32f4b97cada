import { useState, useEffect, useRef } from 'react';
import type { Projektregistrierung, Teambildung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Camera, Loader2 } from 'lucide-react';
import { extractFromPhoto, fileToDataUri } from '@/lib/ai';

interface ProjektregistrierungDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Projektregistrierung['fields']) => Promise<void>;
  defaultValues?: Projektregistrierung['fields'];
  teambildungList: Teambildung[];
  enablePhotoScan?: boolean;
}

export function ProjektregistrierungDialog({ open, onClose, onSubmit, defaultValues, teambildungList, enablePhotoScan = false }: ProjektregistrierungDialogProps) {
  const [fields, setFields] = useState<Partial<Projektregistrierung['fields']>>({});
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setFields(defaultValues ?? {});
  }, [open, defaultValues]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(fields as Projektregistrierung['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    try {
      const uri = await fileToDataUri(file);
      const schema = `{\n  "projekt_problembereich": "bildung" | "umwelt_nachhaltigkeit" | "gesundheitswesen" | "mobilitaet_transport" | "digitalisierung" | "soziale_probleme" | "wirtschaft_finanzen" | "energie" | null, // Problembereich\n  "projekt_problem": string | null, // Konkretes Problem\n  "projekt_loesung": string | null, // Eure Lösung\n  "projekt_zielgruppe": string | null, // Zielgruppe\n  "team_auswahl": string | null, // Name des Teambildung-Eintrags (z.B. "Jonas Schmidt")\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["team_auswahl"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null && (merged[k] == null || merged[k] === '')) merged[k] = v;
        }
        const team_auswahlName = raw['team_auswahl'] as string | null;
        if (team_auswahlName && !merged['team_auswahl']) {
          const team_auswahlMatch = teambildungList.find(r => matchName(team_auswahlName!, [String(r.fields.teamname ?? '')]));
          if (team_auswahlMatch) merged['team_auswahl'] = createRecordUrl(APP_IDS.TEAMBILDUNG, team_auswahlMatch.record_id);
        }
        return merged as Partial<Projektregistrierung['fields']>;
      });
    } catch (err) {
      console.error('Scan fehlgeschlagen:', err);
    } finally {
      setScanning(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>{defaultValues ? 'Projektregistrierung bearbeiten' : 'Projektregistrierung hinzufügen'}</DialogTitle>
            {enablePhotoScan && (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) handlePhotoScan(f);
                    e.target.value = '';
                  }}
                />
                <Button type="button" variant="outline" size="sm" disabled={scanning} onClick={() => fileInputRef.current?.click()}>
                  {scanning ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Camera className="h-4 w-4 mr-1" />}
                  {scanning ? 'Wird erkannt...' : 'Foto scannen'}
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="projekt_problembereich">Problembereich</Label>
            <Select
              value={fields.projekt_problembereich ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, projekt_problembereich: v === 'none' ? undefined : v as 'bildung' | 'umwelt_nachhaltigkeit' | 'gesundheitswesen' | 'mobilitaet_transport' | 'digitalisierung' | 'soziale_probleme' | 'wirtschaft_finanzen' | 'energie' }))}
            >
              <SelectTrigger id="projekt_problembereich"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="bildung">Bildung</SelectItem>
                <SelectItem value="umwelt_nachhaltigkeit">Umwelt und Nachhaltigkeit</SelectItem>
                <SelectItem value="gesundheitswesen">Gesundheitswesen</SelectItem>
                <SelectItem value="mobilitaet_transport">Mobilität und Transport</SelectItem>
                <SelectItem value="digitalisierung">Digitalisierung</SelectItem>
                <SelectItem value="soziale_probleme">Soziale Probleme</SelectItem>
                <SelectItem value="wirtschaft_finanzen">Wirtschaft und Finanzen</SelectItem>
                <SelectItem value="energie">Energie</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="projekt_problem">Konkretes Problem</Label>
            <Textarea
              id="projekt_problem"
              value={fields.projekt_problem ?? ''}
              onChange={e => setFields(f => ({ ...f, projekt_problem: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="projekt_loesung">Eure Lösung</Label>
            <Textarea
              id="projekt_loesung"
              value={fields.projekt_loesung ?? ''}
              onChange={e => setFields(f => ({ ...f, projekt_loesung: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="projekt_zielgruppe">Zielgruppe</Label>
            <Textarea
              id="projekt_zielgruppe"
              value={fields.projekt_zielgruppe ?? ''}
              onChange={e => setFields(f => ({ ...f, projekt_zielgruppe: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="team_auswahl">Mein Team</Label>
            <Select
              value={extractRecordId(fields.team_auswahl) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, team_auswahl: v === 'none' ? undefined : createRecordUrl(APP_IDS.TEAMBILDUNG, v) }))}
            >
              <SelectTrigger id="team_auswahl"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {teambildungList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.teamname ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Speichern...' : defaultValues ? 'Speichern' : 'Erstellen'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}