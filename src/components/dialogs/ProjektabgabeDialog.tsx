import { useState, useEffect, useRef } from 'react';
import type { Projektabgabe, Projektdefinition } from '@/types/app';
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

interface ProjektabgabeDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Projektabgabe['fields']) => Promise<void>;
  defaultValues?: Projektabgabe['fields'];
  projektdefinitionList: Projektdefinition[];
  enablePhotoScan?: boolean;
}

export function ProjektabgabeDialog({ open, onClose, onSubmit, defaultValues, projektdefinitionList, enablePhotoScan = false }: ProjektabgabeDialogProps) {
  const [fields, setFields] = useState<Partial<Projektabgabe['fields']>>({});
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
      await onSubmit(fields as Projektabgabe['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    try {
      const uri = await fileToDataUri(file);
      const schema = `{\n  "projekt": string | null, // Name des Projektdefinition-Eintrags (z.B. "Jonas Schmidt")\n  "abgabe_datum": string | null, // YYYY-MM-DD // Abgabedatum\n  "projektdokumentation": string | null, // Projektdokumentation\n  "praesentation": string | null, // Präsentationsfolien\n  "business_model_canvas_final": string | null, // Finales Business Model Canvas\n  "zusaetzliche_materialien": string | null, // Zusätzliche Materialien\n  "projektzusammenfassung": string | null, // Kurze Projektzusammenfassung\n  "lessons_learned": string | null, // Lessons Learned\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["projekt"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null && (merged[k] == null || merged[k] === '')) merged[k] = v;
        }
        const projektName = raw['projekt'] as string | null;
        if (projektName && !merged['projekt']) {
          const projektMatch = projektdefinitionList.find(r => matchName(projektName!, [String(r.fields.problem_beschreibung ?? '')]));
          if (projektMatch) merged['projekt'] = createRecordUrl(APP_IDS.PROJEKTDEFINITION, projektMatch.record_id);
        }
        return merged as Partial<Projektabgabe['fields']>;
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
            <DialogTitle>{defaultValues ? 'Projektabgabe bearbeiten' : 'Projektabgabe hinzufügen'}</DialogTitle>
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
            <Label htmlFor="projekt">Projekt</Label>
            <Select
              value={extractRecordId(fields.projekt) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, projekt: v === 'none' ? undefined : createRecordUrl(APP_IDS.PROJEKTDEFINITION, v) }))}
            >
              <SelectTrigger id="projekt"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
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
            <Label htmlFor="abgabe_datum">Abgabedatum</Label>
            <Input
              id="abgabe_datum"
              type="date"
              value={fields.abgabe_datum ?? ''}
              onChange={e => setFields(f => ({ ...f, abgabe_datum: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="projektdokumentation">Projektdokumentation</Label>
            <Input
              id="projektdokumentation"
              value={fields.projektdokumentation ?? ''}
              onChange={e => setFields(f => ({ ...f, projektdokumentation: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="praesentation">Präsentationsfolien</Label>
            <Input
              id="praesentation"
              value={fields.praesentation ?? ''}
              onChange={e => setFields(f => ({ ...f, praesentation: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="business_model_canvas_final">Finales Business Model Canvas</Label>
            <Input
              id="business_model_canvas_final"
              value={fields.business_model_canvas_final ?? ''}
              onChange={e => setFields(f => ({ ...f, business_model_canvas_final: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zusaetzliche_materialien">Zusätzliche Materialien</Label>
            <Input
              id="zusaetzliche_materialien"
              value={fields.zusaetzliche_materialien ?? ''}
              onChange={e => setFields(f => ({ ...f, zusaetzliche_materialien: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="projektzusammenfassung">Kurze Projektzusammenfassung</Label>
            <Textarea
              id="projektzusammenfassung"
              value={fields.projektzusammenfassung ?? ''}
              onChange={e => setFields(f => ({ ...f, projektzusammenfassung: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lessons_learned">Lessons Learned</Label>
            <Textarea
              id="lessons_learned"
              value={fields.lessons_learned ?? ''}
              onChange={e => setFields(f => ({ ...f, lessons_learned: e.target.value }))}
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