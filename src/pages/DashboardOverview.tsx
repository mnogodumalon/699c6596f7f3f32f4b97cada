import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichTeambildung, enrichProjektdefinition } from '@/lib/enrich';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { APP_IDS } from '@/types/app';
import type { Teambildung } from '@/types/app';
import { formatDate } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Users, ClipboardList, BookOpen, FileCheck, Mic, Plus, ChevronRight, CheckCircle2, Circle, Clock, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { TeambildungDialog } from '@/components/dialogs/TeambildungDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';

// Stage definitions for the pipeline
const STAGES = [
  { key: 'registered', label: 'Registriert', icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  { key: 'team', label: 'Team gebildet', icon: Users, color: 'text-indigo-500', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
  { key: 'projekt', label: 'Projekt definiert', icon: BookOpen, color: 'text-violet-500', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
  { key: 'abgabe', label: 'Abgabe', icon: FileCheck, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
  { key: 'pitch', label: 'Pitch', icon: Mic, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
] as const;

const BEWERTUNG_LABELS: Record<string, string> = {
  sehr_gut: 'Sehr gut (1)',
  gut: 'Gut (2)',
  befriedigend: 'Befriedigend (3)',
  ausreichend: 'Ausreichend (4)',
  mangelhaft: 'Mangelhaft (5)',
};

const BEWERTUNG_COLOR: Record<string, string> = {
  sehr_gut: 'bg-emerald-500/15 text-emerald-700',
  gut: 'bg-green-500/15 text-green-700',
  befriedigend: 'bg-amber-500/15 text-amber-700',
  ausreichend: 'bg-orange-500/15 text-orange-700',
  mangelhaft: 'bg-red-500/15 text-red-700',
};

const PROBLEMBEREICH_LABELS: Record<string, string> = {
  bildung: 'Bildung',
  umwelt_nachhaltigkeit: 'Umwelt & Nachhaltigkeit',
  gesundheitswesen: 'Gesundheitswesen',
  mobilitaet_transport: 'Mobilität & Transport',
  digitalisierung: 'Digitalisierung',
  soziale_probleme: 'Soziale Probleme',
  wirtschaft_finanzen: 'Wirtschaft & Finanzen',
  energie: 'Energie',
};

export default function DashboardOverview() {
  const {
    kurzregistrierung, teilnehmerregistrierung, teambildung, projektregistrierung, projektdefinition, projektabgabe, pitchPraesentation,
    teilnehmerregistrierungMap, teambildungMap, projektdefinitionMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [teamDialogOpen, setTeamDialogOpen] = useState(false);
  const [editTeam, setEditTeam] = useState<Teambildung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [activeStageFilter, setActiveStageFilter] = useState<string | null>(null);

  const enrichedTeams = enrichTeambildung(teambildung, { teilnehmerregistrierungMap });
  const enrichedProjektdefinition = enrichProjektdefinition(projektdefinition, { teambildungMap });

  // Build per-team pipeline status
  const teamPipelineData = useMemo(() => {
    return enrichedTeams.map(team => {
      const teamId = team.record_id;
      const projekt = projektdefinition.find(p => extractRecordId(p.fields.team) === teamId);
      const abgabe = projekt ? projektabgabe.find(a => extractRecordId(a.fields.projekt) === projekt.record_id) : undefined;
      const pitch = projekt ? pitchPraesentation.find(pp => extractRecordId(pp.fields.projekt_pitch) === projekt.record_id) : undefined;

      // Count members from teilnehmerregistrierung based on gruppe/team membership
      const memberCount = teilnehmerregistrierung.filter(t => {
        const leiterUrl = team.fields.teamleiter;
        const leiterNameMatch = team.teamleiterName;
        return t.fields.vorname && t.fields.nachname && `${t.fields.vorname} ${t.fields.nachname}`.trim() === leiterNameMatch;
      }).length;

      let stage = 'registered';
      if (pitch) stage = 'pitch';
      else if (abgabe) stage = 'abgabe';
      else if (projekt) stage = 'projekt';
      else stage = 'team';

      return { team, projekt, abgabe, pitch, stage, memberCount };
    });
  }, [enrichedTeams, projektdefinition, projektabgabe, pitchPraesentation, teilnehmerregistrierung]);

  // Standalone registrations (no team yet)
  const registeredCount = kurzregistrierung.length;
  const teilnehmerCount = teilnehmerregistrierung.length;
  const teamCount = teambildung.length;
  const pitchCount = pitchPraesentation.length;
  const abgabeCount = projektabgabe.length;
  const pitchedTeams = teamPipelineData.filter(t => t.stage === 'pitch');

  // Average pitch score
  const scoredPitches = pitchPraesentation.filter(p => p.fields.innovation_bewertung);

  const filteredTeams = activeStageFilter
    ? teamPipelineData.filter(t => t.stage === activeStageFilter)
    : teamPipelineData;

  const selectedPipelineData = selectedTeamId
    ? teamPipelineData.find(t => t.team.record_id === selectedTeamId)
    : null;

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Projektkurs Übersicht</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Teamfortschritt durch alle Phasen des Kurses</p>
        </div>
        <Button
          onClick={() => { setEditTeam(null); setTeamDialogOpen(true); }}
          className="gap-2"
          size="sm"
        >
          <Plus size={15} />
          Neues Team
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          title="Kurzregistrierungen"
          value={String(registeredCount)}
          description="Interessenten"
          icon={<ClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Teilnehmer"
          value={String(teilnehmerCount)}
          description="Vollständig registriert"
          icon={<Users size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Teams"
          value={String(teamCount)}
          description="Aktive Teams"
          icon={<Users size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Abgaben"
          value={String(abgabeCount)}
          description="Projekte eingereicht"
          icon={<FileCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Pitches"
          value={String(pitchCount)}
          description="Präsentiert"
          icon={<Mic size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Pipeline Stage Filter */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setActiveStageFilter(null)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
            activeStageFilter === null
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground'
          }`}
        >
          Alle ({teamPipelineData.length})
        </button>
        {STAGES.slice(1).map(stage => {
          const count = teamPipelineData.filter(t => t.stage === stage.key).length;
          return (
            <button
              key={stage.key}
              onClick={() => setActiveStageFilter(activeStageFilter === stage.key ? null : stage.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border flex items-center gap-1.5 ${
                activeStageFilter === stage.key
                  ? `${stage.bg} ${stage.color} ${stage.border}`
                  : 'bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground'
              }`}
            >
              <stage.icon size={12} />
              {stage.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Main Content: Team Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Team List */}
        <div className="lg:col-span-1 space-y-2">
          {filteredTeams.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 gap-3 bg-card border border-border rounded-2xl">
              <Users size={28} className="text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Keine Teams in dieser Phase</p>
              <Button size="sm" variant="outline" onClick={() => { setEditTeam(null); setTeamDialogOpen(true); }}>
                <Plus size={13} className="mr-1.5" /> Team erstellen
              </Button>
            </div>
          )}
          {filteredTeams.map(({ team, stage }) => {
            const stageInfo = STAGES.find(s => s.key === stage) || STAGES[1];
            const isSelected = selectedTeamId === team.record_id;
            return (
              <button
                key={team.record_id}
                onClick={() => setSelectedTeamId(isSelected ? null : team.record_id)}
                className={`w-full text-left rounded-2xl border p-4 transition-all group ${
                  isSelected
                    ? 'border-primary bg-primary/5 shadow-sm'
                    : 'border-border bg-card hover:border-primary/40 hover:shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-foreground truncate">
                      {team.fields.teamname || 'Unbenanntes Team'}
                    </p>
                    {team.teamleiterName && (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        Leiter: {team.teamleiterName}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${stageInfo.bg} ${stageInfo.color}`}>
                      {stageInfo.label}
                    </span>
                    <ChevronRight size={14} className={`text-muted-foreground transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                  </div>
                </div>
                {/* Mini progress bar */}
                <div className="mt-3 flex gap-1">
                  {STAGES.slice(1).map((s) => {
                    const stageOrder = ['team', 'projekt', 'abgabe', 'pitch'];
                    const currentIdx = stageOrder.indexOf(stage);
                    const isReached = stageOrder.indexOf(s.key as string) <= currentIdx;
                    return (
                      <div
                        key={s.key}
                        className={`h-1 flex-1 rounded-full transition-colors ${isReached ? 'bg-primary' : 'bg-muted'}`}
                      />
                    );
                  })}
                </div>
              </button>
            );
          })}

          {/* Add Team Button at bottom */}
          <button
            onClick={() => { setEditTeam(null); setTeamDialogOpen(true); }}
            className="w-full rounded-2xl border border-dashed border-border bg-muted/30 hover:bg-muted/60 hover:border-primary/40 transition-colors p-4 flex items-center justify-center gap-2 text-sm text-muted-foreground"
          >
            <Plus size={14} />
            Team hinzufügen
          </button>
        </div>

        {/* Team Detail Panel */}
        <div className="lg:col-span-2">
          {!selectedPipelineData ? (
            <div className="flex flex-col items-center justify-center h-full min-h-48 bg-card border border-border rounded-2xl gap-3 py-16">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
                <Users size={20} className="text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">Team auswählen für Details</p>
            </div>
          ) : (
            <TeamDetailPanel
              data={selectedPipelineData}
              onEditTeam={() => { setEditTeam(selectedPipelineData.team); setTeamDialogOpen(true); }}
              onDeleteTeam={() => setDeleteTarget(selectedPipelineData.team.record_id)}
            />
          )}
        </div>
      </div>

      {/* Pitch Leaderboard — only when pitches exist */}
      {pitchedTeams.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Star size={16} className="text-amber-500" />
            <h2 className="font-bold text-base">Pitch-Bewertungen</h2>
            <span className="text-xs text-muted-foreground ml-auto">{pitchedTeams.length} Teams bewertet</span>
          </div>
          <div className="space-y-3">
            {pitchedTeams.map(({ team, pitch, projekt }) => {
              if (!pitch) return null;
              const avgScore = [pitch.fields.innovation_bewertung, pitch.fields.umsetzbarkeit_bewertung, pitch.fields.praesentation_bewertung]
                .filter(Boolean)
                .map(v => { const map: Record<string, number> = { sehr_gut: 1, gut: 2, befriedigend: 3, ausreichend: 4, mangelhaft: 5 }; return map[v!] ?? 3; });
              const avg = avgScore.length > 0 ? (avgScore.reduce((a, b) => a + b, 0) / avgScore.length).toFixed(1) : null;
              return (
                <div key={team.record_id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/40">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Mic size={14} className="text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm truncate">{team.fields.teamname || 'Team'}</p>
                    {projekt?.fields.problembereich && (
                      <p className="text-xs text-muted-foreground">{PROBLEMBEREICH_LABELS[projekt.fields.problembereich] ?? projekt.fields.problembereich}</p>
                    )}
                  </div>
                  <div className="flex gap-2 items-center shrink-0">
                    {pitch.fields.innovation_bewertung && (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${BEWERTUNG_COLOR[pitch.fields.innovation_bewertung] ?? ''}`}>
                        I: {BEWERTUNG_LABELS[pitch.fields.innovation_bewertung]?.split(' ')[0]}
                      </span>
                    )}
                    {avg && (
                      <span className="font-bold text-base text-foreground">Ø {avg}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <TeambildungDialog
        open={teamDialogOpen}
        onClose={() => { setTeamDialogOpen(false); setEditTeam(null); }}
        onSubmit={async (fields) => {
          if (editTeam) {
            await LivingAppsService.updateTeambildungEntry(editTeam.record_id, fields);
          } else {
            await LivingAppsService.createTeambildungEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editTeam?.fields}
        teilnehmerregistrierungList={teilnehmerregistrierung}
        enablePhotoScan={AI_PHOTO_SCAN['Teambildung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Team löschen"
        description="Dieses Team wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={async () => {
          if (deleteTarget) {
            await LivingAppsService.deleteTeambildungEntry(deleteTarget);
            setDeleteTarget(null);
            if (selectedTeamId === deleteTarget) setSelectedTeamId(null);
            fetchAll();
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// Team Detail Panel
function TeamDetailPanel({
  data,
  onEditTeam,
  onDeleteTeam,
}: {
  data: {
    team: import('@/types/app').Teambildung & { teamleiterName: string; teammitgliederName: string };
    projekt?: import('@/types/app').Projektdefinition;
    abgabe?: import('@/types/app').Projektabgabe;
    pitch?: import('@/types/app').PitchPraesentation;
    stage: string;
  };
  onEditTeam: () => void;
  onDeleteTeam: () => void;
}) {
  const { team, projekt, abgabe, pitch, stage } = data;

  const stageOrder = ['team', 'projekt', 'abgabe', 'pitch'];
  const currentIdx = stageOrder.indexOf(stage);

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-base">{team.fields.teamname || 'Unbenanntes Team'}</h2>
          {team.teamleiterName && (
            <p className="text-xs text-muted-foreground mt-0.5">Teamleiter: {team.teamleiterName}</p>
          )}
          {team.fields.kontakt_email && (
            <p className="text-xs text-muted-foreground">{team.fields.kontakt_email}</p>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          <Button size="sm" variant="outline" onClick={onEditTeam}>Bearbeiten</Button>
          <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={onDeleteTeam}>Löschen</Button>
        </div>
      </div>

      {/* Pipeline Steps */}
      <div className="p-5 space-y-3">
        {/* Step: Team */}
        <PipelineStep
          label="Team gebildet"
          icon={<Users size={14} />}
          done={currentIdx >= 0}
          active={stage === 'team'}
        >
          {team.teammitgliederName && (
            <p className="text-xs text-muted-foreground">Mitglieder: {team.teammitgliederName}</p>
          )}
        </PipelineStep>

        {/* Step: Projektdefinition */}
        <PipelineStep
          label="Projektdefinition"
          icon={<BookOpen size={14} />}
          done={currentIdx >= 1}
          active={stage === 'projekt'}
        >
          {projekt ? (
            <div className="space-y-1">
              {projekt.fields.problembereich && (
                <span className="inline-block px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-700 text-xs font-medium">
                  {PROBLEMBEREICH_LABELS[projekt.fields.problembereich] ?? projekt.fields.problembereich}
                </span>
              )}
              {projekt.fields.problem_beschreibung && (
                <p className="text-xs text-muted-foreground line-clamp-2">{projekt.fields.problem_beschreibung}</p>
              )}
              {projekt.fields.loesung_beschreibung && (
                <p className="text-xs text-foreground/70 line-clamp-2"><span className="font-medium">Lösung:</span> {projekt.fields.loesung_beschreibung}</p>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground/60 italic">Noch nicht ausgefüllt</p>
          )}
        </PipelineStep>

        {/* Step: Projektabgabe */}
        <PipelineStep
          label="Projektabgabe"
          icon={<FileCheck size={14} />}
          done={currentIdx >= 2}
          active={stage === 'abgabe'}
        >
          {abgabe ? (
            <div className="space-y-1">
              {abgabe.fields.abgabe_datum && (
                <p className="text-xs text-muted-foreground">Eingereicht: {formatDate(abgabe.fields.abgabe_datum)}</p>
              )}
              {abgabe.fields.projektzusammenfassung && (
                <p className="text-xs text-muted-foreground line-clamp-2">{abgabe.fields.projektzusammenfassung}</p>
              )}
              <div className="flex gap-2 flex-wrap mt-1">
                {abgabe.fields.projektdokumentation && <FileLink label="Dokumentation" url={abgabe.fields.projektdokumentation} />}
                {abgabe.fields.praesentation && <FileLink label="Präsentation" url={abgabe.fields.praesentation} />}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground/60 italic">Noch nicht abgegeben</p>
          )}
        </PipelineStep>

        {/* Step: Pitch */}
        <PipelineStep
          label="Pitch-Präsentation"
          icon={<Mic size={14} />}
          done={currentIdx >= 3}
          active={stage === 'pitch'}
          last
        >
          {pitch ? (
            <div className="space-y-2">
              {pitch.fields.pitch_datum && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock size={11} /> {formatDate(pitch.fields.pitch_datum)}
                  {pitch.fields.pitch_dauer && ` · ${pitch.fields.pitch_dauer} Min.`}
                </p>
              )}
              <div className="grid grid-cols-3 gap-1.5">
                {pitch.fields.innovation_bewertung && (
                  <div className={`rounded-lg px-2 py-1.5 text-center ${BEWERTUNG_COLOR[pitch.fields.innovation_bewertung] ?? 'bg-muted'}`}>
                    <p className="text-xs font-semibold">Innovation</p>
                    <p className="text-xs">{BEWERTUNG_LABELS[pitch.fields.innovation_bewertung]?.split(' ')[0]}</p>
                  </div>
                )}
                {pitch.fields.umsetzbarkeit_bewertung && (
                  <div className={`rounded-lg px-2 py-1.5 text-center ${BEWERTUNG_COLOR[pitch.fields.umsetzbarkeit_bewertung] ?? 'bg-muted'}`}>
                    <p className="text-xs font-semibold">Umsetzb.</p>
                    <p className="text-xs">{BEWERTUNG_LABELS[pitch.fields.umsetzbarkeit_bewertung]?.split(' ')[0]}</p>
                  </div>
                )}
                {pitch.fields.praesentation_bewertung && (
                  <div className={`rounded-lg px-2 py-1.5 text-center ${BEWERTUNG_COLOR[pitch.fields.praesentation_bewertung] ?? 'bg-muted'}`}>
                    <p className="text-xs font-semibold">Präsent.</p>
                    <p className="text-xs">{BEWERTUNG_LABELS[pitch.fields.praesentation_bewertung]?.split(' ')[0]}</p>
                  </div>
                )}
              </div>
              {pitch.fields.feedback && (
                <div className="bg-muted/50 rounded-lg px-3 py-2">
                  <p className="text-xs font-medium mb-0.5">Feedback</p>
                  <p className="text-xs text-muted-foreground line-clamp-3">{pitch.fields.feedback}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground/60 italic">Noch nicht präsentiert</p>
          )}
        </PipelineStep>
      </div>
    </div>
  );
}

function PipelineStep({
  label,
  icon,
  done,
  active,
  last = false,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  done: boolean;
  active?: boolean;
  last?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
          done ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
        }`}>
          {done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
        </div>
        {!last && <div className={`w-0.5 flex-1 min-h-4 mt-1 ${done ? 'bg-primary/30' : 'bg-border'}`} />}
      </div>
      <div className={`flex-1 pb-4 ${last ? '' : ''}`}>
        <div className="flex items-center gap-1.5 mb-1">
          <span className={`text-xs ${done ? 'text-foreground' : 'text-muted-foreground'}`}>{icon}</span>
          <p className={`text-sm font-semibold ${done ? 'text-foreground' : 'text-muted-foreground'} ${active ? 'text-primary' : ''}`}>
            {label}
          </p>
          {active && <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />}
        </div>
        {children}
      </div>
    </div>
  );
}

function FileLink({ label, url }: { label: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
      onClick={e => e.stopPropagation()}
    >
      <FileCheck size={10} />
      {label}
    </a>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
