import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichAnmeldung, enrichTreffen } from '@/lib/enrich';
import type { EnrichedTreffen } from '@/types/enriched';
import type { Treffen, Skatespots, Anmeldung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl, extractRecordId } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { TreffenDialog } from '@/components/dialogs/TreffenDialog';
import { AnmeldungDialog } from '@/components/dialogs/AnmeldungDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle,
  IconPlus,
  IconPencil,
  IconTrash,
  IconCalendar,
  IconMapPin,
  IconUsers,
  IconFlag,
  IconClipboardList,
  IconStar,
  IconChevronRight,
} from '@tabler/icons-react';

export default function DashboardOverview() {
  const {
    anmeldung, skatespots, treffen,
    skatespotsMap, treffenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedAnmeldung = enrichAnmeldung(anmeldung, { treffenMap });
  const enrichedTreffen = enrichTreffen(treffen, { skatespotsMap });

  const [selectedTreffen, setSelectedTreffen] = useState<EnrichedTreffen | null>(null);
  const [treffenDialogOpen, setTreffenDialogOpen] = useState(false);
  const [editTreffen, setEditTreffen] = useState<EnrichedTreffen | null>(null);
  const [deleteTreffen, setDeleteTreffen] = useState<EnrichedTreffen | null>(null);
  const [anmeldungDialogOpen, setAnmeldungDialogOpen] = useState(false);
  const [editAnmeldung, setEditAnmeldung] = useState<Anmeldung | null>(null);
  const [deleteAnmeldung, setDeleteAnmeldung] = useState<Anmeldung | null>(null);

  const sortedTreffen = useMemo(() => {
    return [...enrichedTreffen].sort((a, b) => {
      const da = a.fields.datum_uhrzeit ?? '';
      const db = b.fields.datum_uhrzeit ?? '';
      return da.localeCompare(db);
    });
  }, [enrichedTreffen]);

  const now = new Date().toISOString().slice(0, 16);
  const upcomingTreffen = sortedTreffen.filter(t => (t.fields.datum_uhrzeit ?? '') >= now);
  const pastTreffen = sortedTreffen.filter(t => (t.fields.datum_uhrzeit ?? '') < now);

  const anmeldungenForSelected = useMemo(() => {
    const target = selectedTreffen ?? (upcomingTreffen[0] ?? sortedTreffen[0] ?? null);
    if (!target) return [];
    return enrichedAnmeldung.filter(a => {
      const id = extractRecordId(a.fields.treffen);
      return id === target.record_id;
    });
  }, [enrichedAnmeldung, selectedTreffen, upcomingTreffen, sortedTreffen]);

  const totalAnmeldungen = anmeldung.length;
  const totalSpots = skatespots.length;

  function getSpotForTreffen(t: EnrichedTreffen): Skatespots | undefined {
    const id = extractRecordId(t.fields.skatespot);
    if (!id) return undefined;
    return skatespotsMap.get(id);
  }

  const skillColor: Record<string, string> = {
    anfaenger: 'bg-emerald-100 text-emerald-700',
    fortgeschritten: 'bg-amber-100 text-amber-700',
    profi: 'bg-red-100 text-red-700',
    alle_level: 'bg-blue-100 text-blue-700',
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const displayTreffen = selectedTreffen ?? (upcomingTreffen[0] ?? sortedTreffen[0] ?? null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Skateboard Treffen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Upcoming sessions, spots & registrations</p>
        </div>
        <Button
          onClick={() => { setEditTreffen(null); setTreffenDialogOpen(true); }}
          className="shrink-0"
        >
          <IconPlus size={16} className="shrink-0 mr-1.5" />
          Neues Treffen
        </Button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Treffen gesamt"
          value={String(treffen.length)}
          description={`${upcomingTreffen.length} bevorstehend`}
          icon={<IconCalendar size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Skatespots"
          value={String(totalSpots)}
          description="Verfügbare Spots"
          icon={<IconMapPin size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Anmeldungen"
          value={String(totalAnmeldungen)}
          description="Gesamt"
          icon={<IconClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Vergangene"
          value={String(pastTreffen.length)}
          description="Abgeschlossene Events"
          icon={<IconFlag size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Main Layout: Event List + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Left: Treffen Timeline */}
        <div className="lg:col-span-2 space-y-3">
          {/* Upcoming */}
          {upcomingTreffen.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1 mb-2">Bevorstehend</p>
              <div className="space-y-2">
                {upcomingTreffen.map(t => {
                  const registrations = anmeldung.filter(a => extractRecordId(a.fields.treffen) === t.record_id).length;
                  const isSelected = displayTreffen?.record_id === t.record_id;
                  return (
                    <TreffenCard
                      key={t.record_id}
                      treffen={t}
                      registrations={registrations}
                      isSelected={isSelected}
                      skillColor={skillColor}
                      onClick={() => setSelectedTreffen(t)}
                      onEdit={() => { setEditTreffen(t); setTreffenDialogOpen(true); }}
                      onDelete={() => setDeleteTreffen(t)}
                    />
                  );
                })}
              </div>
            </div>
          )}
          {/* Past */}
          {pastTreffen.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1 mb-2">Vergangen</p>
              <div className="space-y-2">
                {pastTreffen.map(t => {
                  const registrations = anmeldung.filter(a => extractRecordId(a.fields.treffen) === t.record_id).length;
                  const isSelected = displayTreffen?.record_id === t.record_id;
                  return (
                    <TreffenCard
                      key={t.record_id}
                      treffen={t}
                      registrations={registrations}
                      isSelected={isSelected}
                      skillColor={skillColor}
                      isPast
                      onClick={() => setSelectedTreffen(t)}
                      onEdit={() => { setEditTreffen(t); setTreffenDialogOpen(true); }}
                      onDelete={() => setDeleteTreffen(t)}
                    />
                  );
                })}
              </div>
            </div>
          )}
          {treffen.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-2xl border border-dashed border-border">
              <IconCalendar size={48} className="text-muted-foreground" stroke={1.5} />
              <div className="text-center">
                <p className="font-medium text-foreground">Noch kein Treffen</p>
                <p className="text-sm text-muted-foreground">Erstelle das erste Skateboard-Event</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => { setEditTreffen(null); setTreffenDialogOpen(true); }}>
                <IconPlus size={14} className="mr-1.5" />
                Treffen erstellen
              </Button>
            </div>
          )}
        </div>

        {/* Right: Detail Panel */}
        <div className="lg:col-span-3">
          {displayTreffen ? (
            <DetailPanel
              treffen={displayTreffen}
              spot={getSpotForTreffen(displayTreffen)}
              anmeldungen={anmeldungenForSelected}
              skillColor={skillColor}
              onEditTreffen={() => { setEditTreffen(displayTreffen); setTreffenDialogOpen(true); }}
              onDeleteTreffen={() => setDeleteTreffen(displayTreffen)}
              onAddAnmeldung={() => { setEditAnmeldung(null); setAnmeldungDialogOpen(true); }}
              onEditAnmeldung={(a) => { setEditAnmeldung(a); setAnmeldungDialogOpen(true); }}
              onDeleteAnmeldung={(a) => setDeleteAnmeldung(a)}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-24 gap-3 rounded-2xl border border-dashed border-border">
              <IconStar size={48} className="text-muted-foreground" stroke={1.5} />
              <p className="text-muted-foreground text-sm">Treffen auswählen</p>
            </div>
          )}
        </div>
      </div>

      {/* Treffen Dialog */}
      <TreffenDialog
        open={treffenDialogOpen}
        onClose={() => { setTreffenDialogOpen(false); setEditTreffen(null); }}
        onSubmit={async (fields) => {
          if (editTreffen) {
            await LivingAppsService.updateTreffenEntry(editTreffen.record_id, fields as Treffen['fields']);
          } else {
            await LivingAppsService.createTreffenEntry(fields as Treffen['fields']);
          }
          fetchAll();
        }}
        defaultValues={editTreffen?.fields}
        skatespotsList={skatespots}
        enablePhotoScan={AI_PHOTO_SCAN['Treffen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Treffen']}
      />

      {/* Anmeldung Dialog */}
      <AnmeldungDialog
        open={anmeldungDialogOpen}
        onClose={() => { setAnmeldungDialogOpen(false); setEditAnmeldung(null); }}
        onSubmit={async (fields) => {
          if (editAnmeldung) {
            await LivingAppsService.updateAnmeldungEntry(editAnmeldung.record_id, fields as Anmeldung['fields']);
          } else {
            const treffenUrl = createRecordUrl(APP_IDS.TREFFEN, displayTreffen!.record_id);
            await LivingAppsService.createAnmeldungEntry({
              ...(fields as Anmeldung['fields']),
              treffen: treffenUrl,
            });
          }
          fetchAll();
        }}
        defaultValues={
          editAnmeldung
            ? editAnmeldung.fields
            : displayTreffen
              ? { treffen: createRecordUrl(APP_IDS.TREFFEN, displayTreffen.record_id) }
              : undefined
        }
        treffenList={treffen}
        enablePhotoScan={AI_PHOTO_SCAN['Anmeldung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Anmeldung']}
      />

      {/* Delete Treffen */}
      <ConfirmDialog
        open={!!deleteTreffen}
        title="Treffen löschen"
        description={`"${deleteTreffen?.fields.titel ?? 'Dieses Treffen'}" wirklich löschen?`}
        onConfirm={async () => {
          if (deleteTreffen) {
            await LivingAppsService.deleteTreffenEntry(deleteTreffen.record_id);
            if (selectedTreffen?.record_id === deleteTreffen.record_id) setSelectedTreffen(null);
            setDeleteTreffen(null);
            fetchAll();
          }
        }}
        onClose={() => setDeleteTreffen(null)}
      />

      {/* Delete Anmeldung */}
      <ConfirmDialog
        open={!!deleteAnmeldung}
        title="Anmeldung löschen"
        description="Diese Anmeldung wirklich löschen?"
        onConfirm={async () => {
          if (deleteAnmeldung) {
            await LivingAppsService.deleteAnmeldungEntry(deleteAnmeldung.record_id);
            setDeleteAnmeldung(null);
            fetchAll();
          }
        }}
        onClose={() => setDeleteAnmeldung(null)}
      />
    </div>
  );
}

// --- TreffenCard ---
interface TreffenCardProps {
  treffen: EnrichedTreffen;
  registrations: number;
  isSelected: boolean;
  skillColor: Record<string, string>;
  isPast?: boolean;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function TreffenCard({ treffen, registrations, isSelected, skillColor, isPast, onClick, onEdit, onDelete }: TreffenCardProps) {
  const t = treffen;
  const dateStr = t.fields.datum_uhrzeit ? formatDateTime(t.fields.datum_uhrzeit) : '—';
  const skill = t.fields.mindest_skill_level;

  return (
    <div
      className={`rounded-2xl border p-3 cursor-pointer transition-all ${
        isSelected
          ? 'border-primary bg-primary/5 shadow-sm'
          : 'border-border bg-card hover:border-primary/40 hover:bg-accent/30'
      } ${isPast ? 'opacity-60' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <p className={`font-semibold text-sm truncate ${isSelected ? 'text-primary' : 'text-foreground'}`}>
            {t.fields.titel ?? 'Treffen'}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
            <IconCalendar size={11} className="shrink-0" />
            <span className="truncate">{dateStr}</span>
          </p>
          {t.skatespotName && (
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <IconMapPin size={11} className="shrink-0" />
              <span className="truncate">{t.skatespotName}</span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center gap-0.5 text-xs text-muted-foreground">
            <IconUsers size={12} />
            <span>{registrations}</span>
            {t.fields.max_teilnehmer ? <span>/{t.fields.max_teilnehmer}</span> : null}
          </div>
          <IconChevronRight size={14} className={`text-muted-foreground transition-transform ${isSelected ? 'rotate-90' : ''}`} />
        </div>
      </div>
      {skill && (
        <div className="mt-2">
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${skillColor[skill.key] ?? 'bg-muted text-muted-foreground'}`}>
            {skill.label}
          </span>
        </div>
      )}
      <div className="flex gap-1 mt-2">
        <button
          onClick={e => { e.stopPropagation(); onEdit(); }}
          className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-primary/10 text-primary transition-colors"
          title="Bearbeiten"
        >
          <IconPencil size={13} />
        </button>
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
          title="Löschen"
        >
          <IconTrash size={13} />
        </button>
      </div>
    </div>
  );
}

// --- DetailPanel ---
interface DetailPanelProps {
  treffen: EnrichedTreffen;
  spot?: Skatespots;
  anmeldungen: ReturnType<typeof enrichAnmeldung>;
  skillColor: Record<string, string>;
  onEditTreffen: () => void;
  onDeleteTreffen: () => void;
  onAddAnmeldung: () => void;
  onEditAnmeldung: (a: Anmeldung) => void;
  onDeleteAnmeldung: (a: Anmeldung) => void;
}

function DetailPanel({
  treffen, spot, anmeldungen, skillColor,
  onEditTreffen, onDeleteTreffen, onAddAnmeldung, onEditAnmeldung, onDeleteAnmeldung,
}: DetailPanelProps) {
  const t = treffen;
  const skill = t.fields.mindest_skill_level;
  const dateStr = t.fields.datum_uhrzeit ? formatDateTime(t.fields.datum_uhrzeit) : '—';
  const features = spot?.fields.features ?? [];
  const now = new Date().toISOString().slice(0, 16);
  const isUpcoming = (t.fields.datum_uhrzeit ?? '') >= now;

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="bg-primary/5 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-foreground truncate">{t.fields.titel ?? 'Treffen'}</h2>
              {isUpcoming ? (
                <Badge className="bg-emerald-100 text-emerald-700 border-0 text-xs">Bevorstehend</Badge>
              ) : (
                <Badge variant="secondary" className="text-xs">Vergangen</Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-3 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <IconCalendar size={14} className="shrink-0" />
                {dateStr}
              </span>
              {t.skatespotName && (
                <span className="flex items-center gap-1.5">
                  <IconMapPin size={14} className="shrink-0" />
                  {t.skatespotName}
                </span>
              )}
              {t.fields.max_teilnehmer && (
                <span className="flex items-center gap-1.5">
                  <IconUsers size={14} className="shrink-0" />
                  Max. {t.fields.max_teilnehmer} Teilnehmer
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <Button variant="outline" size="sm" onClick={onEditTreffen}>
              <IconPencil size={14} className="mr-1" />
              <span className="hidden sm:inline">Bearbeiten</span>
            </Button>
            <Button variant="outline" size="sm" onClick={onDeleteTreffen} className="text-destructive hover:bg-destructive/10 border-destructive/30">
              <IconTrash size={14} />
            </Button>
          </div>
        </div>
        {skill && (
          <div className="mt-2">
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${skillColor[skill.key] ?? 'bg-muted text-muted-foreground'}`}>
              <IconStar size={11} className="mr-1" />
              {skill.label}
            </span>
          </div>
        )}
      </div>

      <div className="p-5 space-y-5">
        {/* Description */}
        {t.fields.beschreibung && (
          <p className="text-sm text-muted-foreground leading-relaxed">{t.fields.beschreibung}</p>
        )}

        {/* Spot Info */}
        {spot && (
          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Skatespot</p>
            <p className="font-semibold text-foreground">{spot.fields.spot_name}</p>
            {(spot.fields.strasse || spot.fields.stadt) && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {[spot.fields.strasse, spot.fields.hausnummer, spot.fields.postleitzahl, spot.fields.stadt].filter(Boolean).join(' ')}
              </p>
            )}
            {spot.fields.schwierigkeitsgrad && (
              <div className="mt-2">
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${skillColor[spot.fields.schwierigkeitsgrad.key] ?? 'bg-muted text-muted-foreground'}`}>
                  {spot.fields.schwierigkeitsgrad.label}
                </span>
              </div>
            )}
            {features.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {features.map(f => (
                  <span key={f.key} className="inline-flex items-center rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs font-medium">
                    {f.label}
                  </span>
                ))}
              </div>
            )}
            {spot.fields.beschreibung && (
              <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{spot.fields.beschreibung}</p>
            )}
          </div>
        )}

        {/* Anmeldungen */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-foreground">Anmeldungen</p>
              <span className="inline-flex items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold w-5 h-5">
                {anmeldungen.length}
              </span>
              {t.fields.max_teilnehmer && (
                <span className="text-xs text-muted-foreground">/ {t.fields.max_teilnehmer}</span>
              )}
            </div>
            <Button size="sm" variant="outline" onClick={onAddAnmeldung}>
              <IconPlus size={14} className="mr-1" />
              Anmelden
            </Button>
          </div>

          {anmeldungen.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2 rounded-xl border border-dashed border-border">
              <IconUsers size={32} className="text-muted-foreground" stroke={1.5} />
              <p className="text-sm text-muted-foreground">Noch keine Anmeldungen</p>
              <Button size="sm" variant="ghost" onClick={onAddAnmeldung}>
                <IconPlus size={14} className="mr-1" />
                Erste Anmeldung
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {anmeldungen.map(a => (
                <div key={a.record_id} className="flex items-start justify-between gap-2 rounded-xl border border-border bg-background p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-foreground truncate">
                        {a.treffenName || 'Teilnehmer'}
                      </p>
                      {a.fields.anmeldedatum && (
                        <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                          <IconCalendar size={11} />
                          {formatDate(a.fields.anmeldedatum)}
                        </span>
                      )}
                    </div>
                    {a.fields.notizen && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{a.fields.notizen}</p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => onEditAnmeldung(a)}
                      className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-primary/10 text-primary transition-colors"
                    >
                      <IconPencil size={13} />
                    </button>
                    <button
                      onClick={() => onDeleteAnmeldung(a)}
                      className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                    >
                      <IconTrash size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Helpers ---
function formatDateTime(s: string): string {
  if (!s) return '—';
  try {
    const [datePart, timePart] = s.split('T');
    const [year, month, day] = datePart.split('-');
    if (timePart) {
      const [hh, mm] = timePart.split(':');
      return `${day}.${month}.${year}, ${hh}:${mm} Uhr`;
    }
    return `${day}.${month}.${year}`;
  } catch {
    return s;
  }
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
