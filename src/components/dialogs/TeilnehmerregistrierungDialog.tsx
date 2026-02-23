import { useState, useEffect, useRef } from 'react';
import type { Teilnehmerregistrierung } from '@/types/app';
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
import { Camera, Loader2 } from 'lucide-react';
import { extractFromPhoto, fileToDataUri } from '@/lib/ai';

interface TeilnehmerregistrierungDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Teilnehmerregistrierung['fields']) => Promise<void>;
  defaultValues?: Teilnehmerregistrierung['fields'];
  enablePhotoScan?: boolean;
}

export function TeilnehmerregistrierungDialog({ open, onClose, onSubmit, defaultValues, enablePhotoScan = false }: TeilnehmerregistrierungDialogProps) {
  const [fields, setFields] = useState<Partial<Teilnehmerregistrierung['fields']>>({});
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
      await onSubmit(fields as Teilnehmerregistrierung['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    try {
      const uri = await fileToDataUri(file);
      const schema = `{\n  "vorname": string | null, // Vorname\n  "nachname": string | null, // Nachname\n  "email": string | null, // E-Mail-Adresse\n  "telefon": string | null, // Telefonnummer\n  "studiengang": string | null, // Studiengang\n  "semester": number | null, // Fachsemester\n  "matrikelnummer": string | null, // Matrikelnummer\n  "vorerfahrung": string | null, // Vorerfahrung mit Projektarbeit\n  "gruppe": string | null, // Gruppe\n  "gruppenzusammensetzung": string | null, // Gruppenzusammensetzung\n  "ich_bin_noch_aktiv": string | null, // Ich bin noch aktiv\n  "thema": string | null, // Thema\n  "abgegeben": string | null, // Abgegeben\n  "studienarbeit": string | null, // Studienarbeit\n  "praesenation": string | null, // Präsentation\n  "link_zum_mvp": string | null, // Link zum MVP\n  "zusatzdatei_1": string | null, // Zusatzdatei 1\n  "zusatzdatei_2": string | null, // Zusatzdatei 2\n  "anmerkungen": string | null, // Anmerkungen\n  "anmerkungen2": string | null, // Zusätzliche Anmerkungen\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        for (const [k, v] of Object.entries(raw)) {
          if (v != null && (merged[k] == null || merged[k] === '')) merged[k] = v;
        }
        return merged as Partial<Teilnehmerregistrierung['fields']>;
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
            <DialogTitle>{defaultValues ? 'Teilnehmerregistrierung bearbeiten' : 'Teilnehmerregistrierung hinzufügen'}</DialogTitle>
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
            <Label htmlFor="vorname">Vorname</Label>
            <Input
              id="vorname"
              value={fields.vorname ?? ''}
              onChange={e => setFields(f => ({ ...f, vorname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nachname">Nachname</Label>
            <Input
              id="nachname"
              value={fields.nachname ?? ''}
              onChange={e => setFields(f => ({ ...f, nachname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-Mail-Adresse</Label>
            <Input
              id="email"
              type="email"
              value={fields.email ?? ''}
              onChange={e => setFields(f => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="telefon">Telefonnummer</Label>
            <Input
              id="telefon"
              value={fields.telefon ?? ''}
              onChange={e => setFields(f => ({ ...f, telefon: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="studiengang">Studiengang</Label>
            <Input
              id="studiengang"
              value={fields.studiengang ?? ''}
              onChange={e => setFields(f => ({ ...f, studiengang: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="semester">Fachsemester</Label>
            <Input
              id="semester"
              type="number"
              value={fields.semester ?? ''}
              onChange={e => setFields(f => ({ ...f, semester: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="matrikelnummer">Matrikelnummer</Label>
            <Input
              id="matrikelnummer"
              value={fields.matrikelnummer ?? ''}
              onChange={e => setFields(f => ({ ...f, matrikelnummer: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vorerfahrung">Vorerfahrung mit Projektarbeit</Label>
            <Textarea
              id="vorerfahrung"
              value={fields.vorerfahrung ?? ''}
              onChange={e => setFields(f => ({ ...f, vorerfahrung: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gruppe">Gruppe</Label>
            <Input
              id="gruppe"
              value={fields.gruppe ?? ''}
              onChange={e => setFields(f => ({ ...f, gruppe: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gruppenzusammensetzung">Gruppenzusammensetzung</Label>
            <Textarea
              id="gruppenzusammensetzung"
              value={fields.gruppenzusammensetzung ?? ''}
              onChange={e => setFields(f => ({ ...f, gruppenzusammensetzung: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ich_bin_noch_aktiv">Ich bin noch aktiv</Label>
            <Input
              id="ich_bin_noch_aktiv"
              value={fields.ich_bin_noch_aktiv ?? ''}
              onChange={e => setFields(f => ({ ...f, ich_bin_noch_aktiv: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="thema">Thema</Label>
            <Textarea
              id="thema"
              value={fields.thema ?? ''}
              onChange={e => setFields(f => ({ ...f, thema: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="abgegeben">Abgegeben</Label>
            <Input
              id="abgegeben"
              value={fields.abgegeben ?? ''}
              onChange={e => setFields(f => ({ ...f, abgegeben: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="studienarbeit">Studienarbeit</Label>
            <Input
              id="studienarbeit"
              value={fields.studienarbeit ?? ''}
              onChange={e => setFields(f => ({ ...f, studienarbeit: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="praesenation">Präsentation</Label>
            <Input
              id="praesenation"
              value={fields.praesenation ?? ''}
              onChange={e => setFields(f => ({ ...f, praesenation: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="link_zum_mvp">Link zum MVP</Label>
            <Input
              id="link_zum_mvp"
              value={fields.link_zum_mvp ?? ''}
              onChange={e => setFields(f => ({ ...f, link_zum_mvp: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zusatzdatei_1">Zusatzdatei 1</Label>
            <Input
              id="zusatzdatei_1"
              value={fields.zusatzdatei_1 ?? ''}
              onChange={e => setFields(f => ({ ...f, zusatzdatei_1: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zusatzdatei_2">Zusatzdatei 2</Label>
            <Input
              id="zusatzdatei_2"
              value={fields.zusatzdatei_2 ?? ''}
              onChange={e => setFields(f => ({ ...f, zusatzdatei_2: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anmerkungen">Anmerkungen</Label>
            <Textarea
              id="anmerkungen"
              value={fields.anmerkungen ?? ''}
              onChange={e => setFields(f => ({ ...f, anmerkungen: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anmerkungen2">Zusätzliche Anmerkungen</Label>
            <Textarea
              id="anmerkungen2"
              value={fields.anmerkungen2 ?? ''}
              onChange={e => setFields(f => ({ ...f, anmerkungen2: e.target.value }))}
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