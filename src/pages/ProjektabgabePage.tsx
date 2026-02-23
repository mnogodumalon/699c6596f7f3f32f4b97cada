import { useState, useEffect } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { Projektabgabe, Projektdefinition } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { Pencil, Trash2, Plus, Search } from 'lucide-react';
import { ProjektabgabeDialog } from '@/components/dialogs/ProjektabgabeDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

export default function ProjektabgabePage() {
  const [records, setRecords] = useState<Projektabgabe[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Projektabgabe | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Projektabgabe | null>(null);
  const [projektdefinitionList, setProjektdefinitionList] = useState<Projektdefinition[]>([]);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [mainData, projektdefinitionData] = await Promise.all([
        LivingAppsService.getProjektabgabe(),
        LivingAppsService.getProjektdefinition(),
      ]);
      setRecords(mainData);
      setProjektdefinitionList(projektdefinitionData);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(fields: Projektabgabe['fields']) {
    await LivingAppsService.createProjektabgabeEntry(fields);
    await loadData();
    setDialogOpen(false);
  }

  async function handleUpdate(fields: Projektabgabe['fields']) {
    if (!editingRecord) return;
    await LivingAppsService.updateProjektabgabeEntry(editingRecord.record_id, fields);
    await loadData();
    setEditingRecord(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteProjektabgabeEntry(deleteTarget.record_id);
    setRecords(prev => prev.filter(r => r.record_id !== deleteTarget.record_id));
    setDeleteTarget(null);
  }

  function getProjektdefinitionDisplayName(url?: string) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return projektdefinitionList.find(r => r.record_id === id)?.fields.problem_beschreibung ?? '—';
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
      title="Projektabgabe"
      subtitle={`${records.length} Projektabgabe im System`}
      action={
        <Button onClick={() => setDialogOpen(true)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Projektabgabe suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Projekt</TableHead>
              <TableHead>Abgabedatum</TableHead>
              <TableHead>Projektdokumentation</TableHead>
              <TableHead>Präsentationsfolien</TableHead>
              <TableHead>Finales Business Model Canvas</TableHead>
              <TableHead>Zusätzliche Materialien</TableHead>
              <TableHead>Kurze Projektzusammenfassung</TableHead>
              <TableHead>Lessons Learned</TableHead>
              <TableHead className="w-24">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(record => (
              <TableRow key={record.record_id} className="hover:bg-muted/50 transition-colors">
                <TableCell>{getProjektdefinitionDisplayName(record.fields.projekt)}</TableCell>
                <TableCell className="text-muted-foreground">{formatDate(record.fields.abgabe_datum)}</TableCell>
                <TableCell>{record.fields.projektdokumentation ?? '—'}</TableCell>
                <TableCell>{record.fields.praesentation ?? '—'}</TableCell>
                <TableCell>{record.fields.business_model_canvas_final ?? '—'}</TableCell>
                <TableCell>{record.fields.zusaetzliche_materialien ?? '—'}</TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.projektzusammenfassung ?? '—'}</span></TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.lessons_learned ?? '—'}</span></TableCell>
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
                <TableCell colSpan={9} className="text-center py-16 text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine Projektabgabe. Jetzt hinzufügen!'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <ProjektabgabeDialog
        open={dialogOpen || !!editingRecord}
        onClose={() => { setDialogOpen(false); setEditingRecord(null); }}
        onSubmit={editingRecord ? handleUpdate : handleCreate}
        defaultValues={editingRecord?.fields}
        projektdefinitionList={projektdefinitionList}
        enablePhotoScan={AI_PHOTO_SCAN['Projektabgabe']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Projektabgabe löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />
    </PageShell>
  );
}