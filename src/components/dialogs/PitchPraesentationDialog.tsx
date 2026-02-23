import { useState, useEffect, useRef } from 'react';
import type { PitchPraesentation, Projektdefinition } from '@/types/app';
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

interface PitchPraesentationDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: PitchPraesentation['fields']) => Promise<void>;
  defaultValues?: PitchPraesentation['fields'];
  projektdefinitionList: Projektdefinition[];
  enablePhotoScan?: boolean;
}

export function PitchPraesentationDialog({ open, onClose, onSubmit, defaultValues, projektdefinitionList, enablePhotoScan = false }: PitchPraesentationDialogProps) {
  const [fields, setFields] = useState<Partial<PitchPraesentation['fields']>>({});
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
      await onSubmit(fields as PitchPraesentation['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    try {
      const uri = await fileToDataUri(file);
      const schema = `{\n  "projekt_pitch": string | null, // Name des Projektdefinition-Eintrags (z.B. "Jonas Schmidt")\n  "pitch_datum": string | null, // YYYY-MM-DDTHH:MM // Pitch-Termin\n  "pitch_dauer": number | null, // Präsentationsdauer (Minuten)\n  "pitch_folien": string | null, // Pitch-Folien\n  "demo_material": string | null, // Demo-Material\n  "innovation_bewertung": "sehr_gut" | "gut" | "befriedigend" | "ausreichend" | "mangelhaft" | null, // Innovation\n  "umsetzbarkeit_bewertung": "sehr_gut" | "gut" | "befriedigend" | "ausreichend" | "mangelhaft" | null, // Umsetzbarkeit\n  "praesentation_bewertung": "ausreichend" | "mangelhaft" | "sehr_gut" | "gut" | "befriedigend" | null, // Präsentationsqualität\n  "feedback": string | null, // Feedback\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["projekt_pitch"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null && (merged[k] == null || merged[k] === '')) merged[k] = v;
        }
        const projekt_pitchName = raw['projekt_pitch'] as string | null;
        if (projekt_pitchName && !merged['projekt_pitch']) {
          const projekt_pitchMatch = projektdefinitionList.find(r => matchName(projekt_pitchName!, [String(r.fields.problem_beschreibung ?? '')]));
          if (projekt_pitchMatch) merged['projekt_pitch'] = createRecordUrl(APP_IDS.PROJEKTDEFINITION, projekt_pitchMatch.record_id);
        }
        return merged as Partial<PitchPraesentation['fields']>;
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
            <DialogTitle>{defaultValues ? 'Pitch-Präsentation bearbeiten' : 'Pitch-Präsentation hinzufügen'}</DialogTitle>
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
            <Label htmlFor="projekt_pitch">Projekt</Label>
            <Select
              value={extractRecordId(fields.projekt_pitch) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, projekt_pitch: v === 'none' ? undefined : createRecordUrl(APP_IDS.PROJEKTDEFINITION, v) }))}
            >
              <SelectTrigger id="projekt_pitch"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {projektdefinitionList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.problem_beschreibung ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pitch_datum">Pitch-Termin</Label>
            <Input
              id="pitch_datum"
              type="datetime-local"
              step="60"
              value={fields.pitch_datum ?? ''}
              onChange={e => setFields(f => ({ ...f, pitch_datum: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pitch_dauer">Präsentationsdauer (Minuten)</Label>
            <Input
              id="pitch_dauer"
              type="number"
              value={fields.pitch_dauer ?? ''}
              onChange={e => setFields(f => ({ ...f, pitch_dauer: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pitch_folien">Pitch-Folien</Label>
            <Input
              id="pitch_folien"
              value={fields.pitch_folien ?? ''}
              onChange={e => setFields(f => ({ ...f, pitch_folien: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="demo_material">Demo-Material</Label>
            <Input
              id="demo_material"
              value={fields.demo_material ?? ''}
              onChange={e => setFields(f => ({ ...f, demo_material: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="innovation_bewertung">Innovation</Label>
            <Select
              value={fields.innovation_bewertung ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, innovation_bewertung: v === 'none' ? undefined : v as 'sehr_gut' | 'gut' | 'befriedigend' | 'ausreichend' | 'mangelhaft' }))}
            >
              <SelectTrigger id="innovation_bewertung"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="sehr_gut">Sehr gut (1)</SelectItem>
                <SelectItem value="gut">Gut (2)</SelectItem>
                <SelectItem value="befriedigend">Befriedigend (3)</SelectItem>
                <SelectItem value="ausreichend">Ausreichend (4)</SelectItem>
                <SelectItem value="mangelhaft">Mangelhaft (5)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="umsetzbarkeit_bewertung">Umsetzbarkeit</Label>
            <Select
              value={fields.umsetzbarkeit_bewertung ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, umsetzbarkeit_bewertung: v === 'none' ? undefined : v as 'sehr_gut' | 'gut' | 'befriedigend' | 'ausreichend' | 'mangelhaft' }))}
            >
              <SelectTrigger id="umsetzbarkeit_bewertung"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="sehr_gut">Sehr gut (1)</SelectItem>
                <SelectItem value="gut">Gut (2)</SelectItem>
                <SelectItem value="befriedigend">Befriedigend (3)</SelectItem>
                <SelectItem value="ausreichend">Ausreichend (4)</SelectItem>
                <SelectItem value="mangelhaft">Mangelhaft (5)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="praesentation_bewertung">Präsentationsqualität</Label>
            <Select
              value={fields.praesentation_bewertung ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, praesentation_bewertung: v === 'none' ? undefined : v as 'ausreichend' | 'mangelhaft' | 'sehr_gut' | 'gut' | 'befriedigend' }))}
            >
              <SelectTrigger id="praesentation_bewertung"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="ausreichend">Ausreichend (4)</SelectItem>
                <SelectItem value="mangelhaft">Mangelhaft (5)</SelectItem>
                <SelectItem value="sehr_gut">Sehr gut (1)</SelectItem>
                <SelectItem value="gut">Gut (2)</SelectItem>
                <SelectItem value="befriedigend">Befriedigend (3)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="feedback">Feedback</Label>
            <Textarea
              id="feedback"
              value={fields.feedback ?? ''}
              onChange={e => setFields(f => ({ ...f, feedback: e.target.value }))}
              rows={3}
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