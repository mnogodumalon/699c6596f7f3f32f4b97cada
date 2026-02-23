import { useState, useEffect, useRef } from 'react';
import type { Teambildung, Teilnehmerregistrierung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Camera, Loader2 } from 'lucide-react';
import { extractFromPhoto, fileToDataUri } from '@/lib/ai';

interface TeambildungDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Teambildung['fields']) => Promise<void>;
  defaultValues?: Teambildung['fields'];
  teilnehmerregistrierungList: Teilnehmerregistrierung[];
  enablePhotoScan?: boolean;
}

export function TeambildungDialog({ open, onClose, onSubmit, defaultValues, teilnehmerregistrierungList, enablePhotoScan = false }: TeambildungDialogProps) {
  const [fields, setFields] = useState<Partial<Teambildung['fields']>>({});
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
      await onSubmit(fields as Teambildung['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    try {
      const uri = await fileToDataUri(file);
      const schema = `{\n  "teamname": string | null, // Teamname\n  "teammitglieder": string | null, // Vor- und Nachname (z.B. "Jonas Schmidt")\n  "teamleiter": string | null, // Vor- und Nachname (z.B. "Jonas Schmidt")\n  "kontakt_email": string | null, // Team-Kontakt E-Mail\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["teammitglieder", "teamleiter"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null && (merged[k] == null || merged[k] === '')) merged[k] = v;
        }
        const teammitgliederName = raw['teammitglieder'] as string | null;
        if (teammitgliederName && !merged['teammitglieder']) {
          const teammitgliederMatch = teilnehmerregistrierungList.find(r => matchName(teammitgliederName!, [[r.fields.vorname ?? '', r.fields.nachname ?? ''].filter(Boolean).join(' ')]));
          if (teammitgliederMatch) merged['teammitglieder'] = createRecordUrl(APP_IDS.TEILNEHMERREGISTRIERUNG, teammitgliederMatch.record_id);
        }
        const teamleiterName = raw['teamleiter'] as string | null;
        if (teamleiterName && !merged['teamleiter']) {
          const teamleiterMatch = teilnehmerregistrierungList.find(r => matchName(teamleiterName!, [[r.fields.vorname ?? '', r.fields.nachname ?? ''].filter(Boolean).join(' ')]));
          if (teamleiterMatch) merged['teamleiter'] = createRecordUrl(APP_IDS.TEILNEHMERREGISTRIERUNG, teamleiterMatch.record_id);
        }
        return merged as Partial<Teambildung['fields']>;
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
            <DialogTitle>{defaultValues ? 'Teambildung bearbeiten' : 'Teambildung hinzufügen'}</DialogTitle>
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
            <Label htmlFor="teamname">Teamname</Label>
            <Input
              id="teamname"
              value={fields.teamname ?? ''}
              onChange={e => setFields(f => ({ ...f, teamname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="teammitglieder">Teammitglieder</Label>
            <Select
              value={extractRecordId(fields.teammitglieder) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, teammitglieder: v === 'none' ? undefined : createRecordUrl(APP_IDS.TEILNEHMERREGISTRIERUNG, v) }))}
            >
              <SelectTrigger id="teammitglieder"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {teilnehmerregistrierungList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.vorname ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teamleiter">Teamleiter</Label>
            <Select
              value={extractRecordId(fields.teamleiter) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, teamleiter: v === 'none' ? undefined : createRecordUrl(APP_IDS.TEILNEHMERREGISTRIERUNG, v) }))}
            >
              <SelectTrigger id="teamleiter"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {teilnehmerregistrierungList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.vorname ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="kontakt_email">Team-Kontakt E-Mail</Label>
            <Input
              id="kontakt_email"
              type="email"
              value={fields.kontakt_email ?? ''}
              onChange={e => setFields(f => ({ ...f, kontakt_email: e.target.value }))}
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