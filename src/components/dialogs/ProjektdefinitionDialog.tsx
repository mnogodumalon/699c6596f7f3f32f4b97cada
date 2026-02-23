import { useState, useEffect, useRef } from 'react';
import type { Projektdefinition, Teambildung } from '@/types/app';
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

interface ProjektdefinitionDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Projektdefinition['fields']) => Promise<void>;
  defaultValues?: Projektdefinition['fields'];
  teambildungList: Teambildung[];
  enablePhotoScan?: boolean;
}

export function ProjektdefinitionDialog({ open, onClose, onSubmit, defaultValues, teambildungList, enablePhotoScan = false }: ProjektdefinitionDialogProps) {
  const [fields, setFields] = useState<Partial<Projektdefinition['fields']>>({});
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
      await onSubmit(fields as Projektdefinition['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    try {
      const uri = await fileToDataUri(file);
      const schema = `{\n  "team": string | null, // Name des Teambildung-Eintrags (z.B. "Jonas Schmidt")\n  "problembereich": "gesundheitswesen" | "bildung" | "umwelt_nachhaltigkeit" | "mobilitaet_transport" | "digitalisierung" | "soziale_probleme" | "wirtschaft_finanzen" | "energie" | null, // Problembereich\n  "problem_beschreibung": string | null, // Spezifisches Problem\n  "loesung_beschreibung": string | null, // Lösungsansatz\n  "zielgruppe": string | null, // Zielgruppe\n  "marketingkonzept": string | null, // Marketingkonzept\n  "preismodell": string | null, // Preismodell\n  "business_model_canvas": string | null, // Business Model Canvas\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["team"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null && (merged[k] == null || merged[k] === '')) merged[k] = v;
        }
        const teamName = raw['team'] as string | null;
        if (teamName && !merged['team']) {
          const teamMatch = teambildungList.find(r => matchName(teamName!, [String(r.fields.teamname ?? '')]));
          if (teamMatch) merged['team'] = createRecordUrl(APP_IDS.TEAMBILDUNG, teamMatch.record_id);
        }
        return merged as Partial<Projektdefinition['fields']>;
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
            <DialogTitle>{defaultValues ? 'Projektdefinition bearbeiten' : 'Projektdefinition hinzufügen'}</DialogTitle>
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
            <Label htmlFor="team">Team</Label>
            <Select
              value={extractRecordId(fields.team) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, team: v === 'none' ? undefined : createRecordUrl(APP_IDS.TEAMBILDUNG, v) }))}
            >
              <SelectTrigger id="team"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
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
          <div className="space-y-2">
            <Label htmlFor="problembereich">Problembereich</Label>
            <Select
              value={fields.problembereich ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, problembereich: v === 'none' ? undefined : v as 'gesundheitswesen' | 'bildung' | 'umwelt_nachhaltigkeit' | 'mobilitaet_transport' | 'digitalisierung' | 'soziale_probleme' | 'wirtschaft_finanzen' | 'energie' }))}
            >
              <SelectTrigger id="problembereich"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="gesundheitswesen">Gesundheitswesen</SelectItem>
                <SelectItem value="bildung">Bildung</SelectItem>
                <SelectItem value="umwelt_nachhaltigkeit">Umwelt und Nachhaltigkeit</SelectItem>
                <SelectItem value="mobilitaet_transport">Mobilität und Transport</SelectItem>
                <SelectItem value="digitalisierung">Digitalisierung</SelectItem>
                <SelectItem value="soziale_probleme">Soziale Probleme</SelectItem>
                <SelectItem value="wirtschaft_finanzen">Wirtschaft und Finanzen</SelectItem>
                <SelectItem value="energie">Energie</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="problem_beschreibung">Spezifisches Problem</Label>
            <Textarea
              id="problem_beschreibung"
              value={fields.problem_beschreibung ?? ''}
              onChange={e => setFields(f => ({ ...f, problem_beschreibung: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="loesung_beschreibung">Lösungsansatz</Label>
            <Textarea
              id="loesung_beschreibung"
              value={fields.loesung_beschreibung ?? ''}
              onChange={e => setFields(f => ({ ...f, loesung_beschreibung: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zielgruppe">Zielgruppe</Label>
            <Textarea
              id="zielgruppe"
              value={fields.zielgruppe ?? ''}
              onChange={e => setFields(f => ({ ...f, zielgruppe: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="marketingkonzept">Marketingkonzept</Label>
            <Textarea
              id="marketingkonzept"
              value={fields.marketingkonzept ?? ''}
              onChange={e => setFields(f => ({ ...f, marketingkonzept: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="preismodell">Preismodell</Label>
            <Textarea
              id="preismodell"
              value={fields.preismodell ?? ''}
              onChange={e => setFields(f => ({ ...f, preismodell: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="business_model_canvas">Business Model Canvas</Label>
            <Input
              id="business_model_canvas"
              value={fields.business_model_canvas ?? ''}
              onChange={e => setFields(f => ({ ...f, business_model_canvas: e.target.value }))}
            />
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