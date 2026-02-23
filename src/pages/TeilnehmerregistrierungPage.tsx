import { useState, useEffect } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { Teilnehmerregistrierung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { Pencil, Trash2, Plus, Search } from 'lucide-react';
import { TeilnehmerregistrierungDialog } from '@/components/dialogs/TeilnehmerregistrierungDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN } from '@/config/ai-features';

export default function TeilnehmerregistrierungPage() {
  const [records, setRecords] = useState<Teilnehmerregistrierung[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Teilnehmerregistrierung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Teilnehmerregistrierung | null>(null);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      setRecords(await LivingAppsService.getTeilnehmerregistrierung());
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(fields: Teilnehmerregistrierung['fields']) {
    await LivingAppsService.createTeilnehmerregistrierungEntry(fields);
    await loadData();
    setDialogOpen(false);
  }

  async function handleUpdate(fields: Teilnehmerregistrierung['fields']) {
    if (!editingRecord) return;
    await LivingAppsService.updateTeilnehmerregistrierungEntry(editingRecord.record_id, fields);
    await loadData();
    setEditingRecord(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteTeilnehmerregistrierungEntry(deleteTarget.record_id);
    setRecords(prev => prev.filter(r => r.record_id !== deleteTarget.record_id));
    setDeleteTarget(null);
  }

  const filtered = records.filter(r => {
    if (!search) return true;
    const s = search.toLowerCase();
    return Object.values(r.fields).some(v =>
      String(v ?? '').toLowerCase().includes(s)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <PageShell
      title="Teilnehmerregistrierung"
      subtitle={`${records.length} Teilnehmerregistrierung im System`}
      action={
        <Button onClick={() => setDialogOpen(true)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Teilnehmerregistrierung suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vorname</TableHead>
              <TableHead>Nachname</TableHead>
              <TableHead>E-Mail-Adresse</TableHead>
              <TableHead>Telefonnummer</TableHead>
              <TableHead>Studiengang</TableHead>
              <TableHead>Fachsemester</TableHead>
              <TableHead>Matrikelnummer</TableHead>
              <TableHead>Vorerfahrung mit Projektarbeit</TableHead>
              <TableHead>Gruppe</TableHead>
              <TableHead>Gruppenzusammensetzung</TableHead>
              <TableHead>Ich bin noch aktiv</TableHead>
              <TableHead>Thema</TableHead>
              <TableHead>Abgegeben</TableHead>
              <TableHead>Studienarbeit</TableHead>
              <TableHead>Präsentation</TableHead>
              <TableHead>Link zum MVP</TableHead>
              <TableHead>Zusatzdatei 1</TableHead>
              <TableHead>Zusatzdatei 2</TableHead>
              <TableHead>Anmerkungen</TableHead>
              <TableHead>Zusätzliche Anmerkungen</TableHead>
              <TableHead className="w-24">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(record => (
              <TableRow key={record.record_id} className="hover:bg-muted/50 transition-colors">
                <TableCell className="font-medium">{record.fields.vorname ?? '—'}</TableCell>
                <TableCell>{record.fields.nachname ?? '—'}</TableCell>
                <TableCell>{record.fields.email ?? '—'}</TableCell>
                <TableCell>{record.fields.telefon ?? '—'}</TableCell>
                <TableCell>{record.fields.studiengang ?? '—'}</TableCell>
                <TableCell>{record.fields.semester ?? '—'}</TableCell>
                <TableCell>{record.fields.matrikelnummer ?? '—'}</TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.vorerfahrung ?? '—'}</span></TableCell>
                <TableCell>{record.fields.gruppe ?? '—'}</TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.gruppenzusammensetzung ?? '—'}</span></TableCell>
                <TableCell>{record.fields.ich_bin_noch_aktiv ?? '—'}</TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.thema ?? '—'}</span></TableCell>
                <TableCell>{record.fields.abgegeben ?? '—'}</TableCell>
                <TableCell>{record.fields.studienarbeit ?? '—'}</TableCell>
                <TableCell>{record.fields.praesenation ?? '—'}</TableCell>
                <TableCell>{record.fields.link_zum_mvp ?? '—'}</TableCell>
                <TableCell>{record.fields.zusatzdatei_1 ?? '—'}</TableCell>
                <TableCell>{record.fields.zusatzdatei_2 ?? '—'}</TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.anmerkungen ?? '—'}</span></TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.anmerkungen2 ?? '—'}</span></TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditingRecord(record)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(record)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={21} className="text-center py-16 text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine Teilnehmerregistrierung. Jetzt hinzufügen!'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <TeilnehmerregistrierungDialog
        open={dialogOpen || !!editingRecord}
        onClose={() => { setDialogOpen(false); setEditingRecord(null); }}
        onSubmit={editingRecord ? handleUpdate : handleCreate}
        defaultValues={editingRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Teilnehmerregistrierung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Teilnehmerregistrierung löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />
    </PageShell>
  );
}