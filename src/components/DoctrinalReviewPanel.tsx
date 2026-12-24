import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Plus,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  CONTENT_TAG_LABELS,
  ContentTag,
  DoctrinalClaim,
  DoctrinalSource,
  LessonPlan,
  NO_DOCTRINAL_GUARANTEE_NOTICE,
  PUBLIC_SHARING_CONSULTATION_NOTICE,
  REVIEW_CHECKLIST_LABELS,
  REVIEW_STATUS_LABELS,
  ReviewChecklist,
  ReviewStatus,
  TEACHER_APPROVAL_BUTTON_LABEL,
  TEACHER_APPROVAL_EXPLANATION,
} from '../types/lesson';
import {
  areAllChecklistItemsChecked,
  resolveClaimVerification,
  runAllDoctrinalChecks,
} from '../utils/doctrinalChecks';

interface DoctrinalReviewPanelProps {
  lesson: LessonPlan;
  sources: DoctrinalSource[];
  onUpdateLesson: (next: LessonPlan) => void;
  onAddSource: (source: DoctrinalSource) => void;
  onUpdateSource: (source: DoctrinalSource) => void;
  onDeleteSource: (id: string) => void;
}

const STATUS_STYLE: Record<ReviewStatus, string> = {
  wersja_robocza:
    'border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]',
  do_konsultacji:
    'border-[var(--color-border-hairline)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]',
  sprawdzony_przez_katechete:
    'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]',
  wycofany_do_poprawy:
    'border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]',
};

function formatDatePl(iso?: string): string {
  if (!iso) return 'brak';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('pl-PL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DoctrinalReviewPanel({
  lesson,
  sources,
  onUpdateLesson,
  onAddSource,
  onUpdateSource,
  onDeleteSource,
}: DoctrinalReviewPanelProps) {
  const [expandedSourceClaimIds, setExpandedSourceClaimIds] = useState<Record<string, boolean>>({});
  const [newClaimText, setNewClaimText] = useState('');
  const [newClaimKind, setNewClaimKind] = useState<ContentTag>('parafraza');
  const [newClaimSourceId, setNewClaimSourceId] = useState('');

  // Formularz nowego źródła
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [srcTitle, setSrcTitle] = useState('');
  const [srcAuthor, setSrcAuthor] = useState('');
  const [srcLocation, setSrcLocation] = useState('');
  const [srcEdition, setSrcEdition] = useState('');
  const [srcText, setSrcText] = useState('');
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  const [panelFeedback, setPanelFeedback] = useState<string | null>(null);

  const findings = useMemo(
    () => runAllDoctrinalChecks(lesson, sources),
    [lesson, sources]
  );

  const checklistComplete = areAllChecklistItemsChecked(lesson.reviewChecklist);

  const setReviewStatus = (status: ReviewStatus, summary: string) => {
    const usedSourceTitles = lesson.doctrinalClaims
      .map((c) => sources.find((s) => s.id === c.sourceId)?.title)
      .filter((t): t is string => Boolean(t));

    const nowIso = new Date().toISOString();
    const nextVersion =
      status === 'sprawdzony_przez_katechete'
        ? lesson.reviewVersion || 1
        : lesson.reviewVersion || 1;

    onUpdateLesson({
      ...lesson,
      reviewStatus: status,
      reviewVersion: nextVersion,
      lastReviewedAt:
        status === 'sprawdzony_przez_katechete' ? nowIso : lesson.lastReviewedAt,
      reviewHistory: [
        {
          id: `hist-${Date.now()}`,
          version: nextVersion,
          date: nowIso,
          status,
          summary,
          usedSourceTitles: Array.from(new Set(usedSourceTitles)),
        },
        ...(lesson.reviewHistory ?? []),
      ],
    });
  };

  const handleTeacherApprove = () => {
    if (!checklistComplete) {
      setPanelFeedback(
        'Zaznacz wszystkie 7 punktów listy kontrolnej przed potwierdzeniem sprawdzenia materiału.'
      );
      return;
    }
    setReviewStatus(
      'sprawdzony_przez_katechete',
      'Katecheta potwierdził sprawdzenie materiału do wykorzystania na własnej lekcji (nie jest to zatwierdzenie kościelne).'
    );
    setPanelFeedback('Zapisano status: Sprawdzony przez katechetę.');
  };

  const handleAddClaim = () => {
    if (!newClaimText.trim()) {
      setPanelFeedback('Wpisz treść twierdzenia religijnego, aby je dodać.');
      return;
    }
    const claim: DoctrinalClaim = {
      id: `claim-${Date.now()}`,
      statement: newClaimText.trim(),
      contentKind: newClaimKind,
      sourceId: newClaimSourceId || undefined,
    };
    onUpdateLesson({
      ...lesson,
      doctrinalClaims: [...lesson.doctrinalClaims, claim],
    });
    setNewClaimText('');
    setNewClaimSourceId('');
    setPanelFeedback('Dodano twierdzenie do przeglądu zgodności.');
  };

  const handleSaveSource = () => {
    if (!srcTitle.trim() || !srcAuthor.trim()) {
      setPanelFeedback('Uzupełnij co najmniej tytuł oraz autora lub instytucję źródła.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (editingSourceId) {
      const existing = sources.find((s) => s.id === editingSourceId);
      if (existing) {
        onUpdateSource({
          ...existing,
          title: srcTitle.trim(),
          authorOrInstitution: srcAuthor.trim(),
          location: srcLocation.trim(),
          editionOrVersion: srcEdition.trim(),
          sourceText: srcText.trim(),
          updatedAt: today,
        });
        setPanelFeedback('Zaktualizowano wpis w rejestrze źródeł.');
      }
    } else {
      onAddSource({
        id: `src-${Date.now()}`,
        title: srcTitle.trim(),
        authorOrInstitution: srcAuthor.trim(),
        location: srcLocation.trim(),
        editionOrVersion: srcEdition.trim(),
        sourceText: srcText.trim(),
        updatedAt: today,
        origin: 'uzytkownik',
      });
      setPanelFeedback('Dodano nowe źródło do rejestru źródeł.');
    }
    setSrcTitle('');
    setSrcAuthor('');
    setSrcLocation('');
    setSrcEdition('');
    setSrcText('');
    setEditingSourceId(null);
    setShowSourceForm(false);
  };

  const startEditSource = (src: DoctrinalSource) => {
    setEditingSourceId(src.id);
    setSrcTitle(src.title);
    setSrcAuthor(src.authorOrInstitution);
    setSrcLocation(src.location);
    setSrcEdition(src.editionOrVersion);
    setSrcText(src.sourceText);
    setShowSourceForm(true);
  };

  const toggleChecklist = (
    key: Exclude<keyof ReviewChecklist, 'additionalConsultationNote'>
  ) => {
    onUpdateLesson({
      ...lesson,
      reviewChecklist: {
        ...lesson.reviewChecklist,
        [key]: !lesson.reviewChecklist[key],
      },
    });
  };

  return (
    <div className="space-y-8">
      {/* Ostrzeżenia ogólne */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-5 space-y-1.5 text-sm text-[var(--color-amber-ink)]">
          <p className="font-semibold inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ważne zastrzeżenie merytoryczne</span>
          </p>
          <p className="text-xs leading-relaxed">{NO_DOCTRINAL_GUARANTEE_NOTICE}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 space-y-1.5 text-sm text-[var(--color-ink)]">
          <p className="font-semibold inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
            <span>Udostępnianie poza własną klasą</span>
          </p>
          <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            {PUBLIC_SHARING_CONSULTATION_NOTICE}
          </p>
        </div>
      </div>

      {/* Status materiału i wersja */}
      <section className={`rounded-xl border p-6 space-y-4 ${STATUS_STYLE[lesson.reviewStatus]}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium opacity-85 tabular-nums">
              Status materiału · Wersja {lesson.reviewVersion || 1}
              {lesson.lastReviewedAt
                ? ` · Ostatnie sprawdzenie: ${formatDatePl(lesson.lastReviewedAt)}`
                : ''}
            </p>
            <h2 className="font-serif text-2xl font-semibold">
              {REVIEW_STATUS_LABELS[lesson.reviewStatus]}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setReviewStatus('wersja_robocza', 'Przywrócono status: Wersja robocza.');
                setPanelFeedback('Zmieniono status na: Wersja robocza.');
              }}
              className="px-3.5 py-2 rounded-lg border border-current/30 bg-white/80 text-xs font-semibold cursor-pointer min-h-[38px]"
            >
              Wersja robocza
            </button>
            <button
              type="button"
              onClick={() => {
                setReviewStatus(
                  'do_konsultacji',
                  'Materiał oznaczono do dodatkowej konsultacji merytorycznej.'
                );
                setPanelFeedback('Zmieniono status na: Do konsultacji.');
              }}
              className="px-3.5 py-2 rounded-lg border border-current/30 bg-white/80 text-xs font-semibold cursor-pointer min-h-[38px]"
            >
              Do konsultacji
            </button>
            <button
              type="button"
              onClick={() => {
                setReviewStatus(
                  'wycofany_do_poprawy',
                  'Materiał wycofano do poprawy przed użyciem na lekcji.'
                );
                setPanelFeedback('Zmieniono status na: Wycofany do poprawy.');
              }}
              className="px-3.5 py-2 rounded-lg border border-current/30 bg-white/80 text-xs font-semibold cursor-pointer min-h-[38px]"
            >
              Wycofaj do poprawy
            </button>
          </div>
        </div>

        <p className="text-xs leading-relaxed">
          Każda zmiana merytorycznej treści lekcji po jej sprawdzeniu automatycznie przywraca status <strong>„Wersja robocza”</strong>, zwiększa numer wersji i zapisuje informację w historii.
        </p>
      </section>

      {panelFeedback && (
        <div
          role="status"
          className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-ink)] flex items-center justify-between gap-3"
        >
          <span>{panelFeedback}</span>
          <button
            type="button"
            onClick={() => setPanelFeedback(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Ukryj
          </button>
        </div>
      )}

      {/* Wynik pomocniczych sprawdzeń automatycznych */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
            Automatyczna kontrola pomocnicza
          </h3>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Sprawdza podstawowe zasady: oznaczenie cytatu i parafrazy, istnienie pełnego tekstu źródłowego, niezweryfikowane numery punktów Katechizmu, oczywiste błędy o Eucharystii i chrzcie oraz status prezentacji. Nie zastępuje oceny katechety.
          </p>
        </div>

        <ul className="space-y-2.5">
          {findings.map((f) => (
            <li
              key={f.id}
              className={`rounded-lg border p-3.5 text-sm leading-relaxed flex items-start gap-2.5 ${
                f.severity === 'error'
                  ? 'border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]'
                  : f.severity === 'warning'
                  ? 'border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]'
                  : 'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]'
              }`}
            >
              {f.severity === 'error' ? (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : f.severity === 'warning' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{f.message}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Oznaczanie treści i istotne twierdzenia religijne */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
            Istotne twierdzenia religijne i oznaczanie treści
          </h3>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Każde twierdzenie oznacza się osobno jako tekst źródłowy, parafrazę, komentarz/propozycję dydaktyczną lub treść wymagającą sprawdzenia. Sam numer źródła bez tekstu nie jest dowodem poprawności.
          </p>
        </div>

        <div className="space-y-3">
          {lesson.doctrinalClaims.map((claim) => {
            const check = resolveClaimVerification(claim, sources);
            const expanded = Boolean(expandedSourceClaimIds[claim.id]);
            return (
              <div
                key={claim.id}
                className="rounded-lg border border-[var(--color-border-hairline)] p-4 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                      <span>{CONTENT_TAG_LABELS[claim.contentKind]}</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          check.verified
                            ? 'text-[var(--color-sage-ink)] font-semibold'
                            : 'text-[var(--color-amber-ink)] font-semibold'
                        }
                      >
                        {check.label}
                      </span>
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--color-ink)]">
                      {claim.statement}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLesson({
                        ...lesson,
                        doctrinalClaims: lesson.doctrinalClaims.filter(
                          (c) => c.id !== claim.id
                        ),
                      })
                    }
                    aria-label="Usuń twierdzenie"
                    className="p-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] cursor-pointer shrink-0 self-start"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {check.source && (
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSourceClaimIds((prev) => ({
                          ...prev,
                          [claim.id]: !expanded,
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
                    >
                      {expanded ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Ukryj tekst źródłowy</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Zapoznaj się z tekstem źródłowym</span>
                        </>
                      )}
                    </button>

                    {expanded && (
                      <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-3.5 text-xs leading-relaxed space-y-1">
                        <p className="font-semibold text-[var(--color-ink)]">
                          {check.source.title} · {check.source.authorOrInstitution}
                          {check.source.location ? ` · ${check.source.location}` : ''}
                        </p>
                        {check.source.editionOrVersion && (
                          <p className="text-[var(--color-ink-muted)]">
                            Wydanie/wersja: {check.source.editionOrVersion} · Aktualizacja: {check.source.updatedAt}
                          </p>
                        )}
                        <p className="text-[var(--color-ink)] whitespace-pre-line pt-1">
                          {check.source.sourceText ||
                            'Brak wprowadzonego tekstu źródłowego. Uzupełnij go w rejestrze źródeł poniżej.'}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Dodawanie nowego twierdzenia */}
        <div className="border-t border-[var(--color-border-hairline)] pt-4 space-y-3">
          <p className="text-xs font-semibold text-[var(--color-ink)]">
            Dodaj twierdzenie religijne do weryfikacji
          </p>
          <textarea
            rows={2}
            value={newClaimText}
            onChange={(e) => setNewClaimText(e.target.value)}
            placeholder="Wpisz twierdzenie, cytat lub parafrazę do oznaczenia i powiązania ze źródłem…"
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              aria-label="Rodzaj oznaczenia treści"
              value={newClaimKind}
              onChange={(e) => setNewClaimKind(e.target.value as ContentTag)}
              className="min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
            >
              {(Object.keys(CONTENT_TAG_LABELS) as ContentTag[]).map((k) => (
                <option key={k} value={k}>
                  {CONTENT_TAG_LABELS[k]}
                </option>
              ))}
            </select>
            <select
              aria-label="Powiązane źródło"
              value={newClaimSourceId}
              onChange={(e) => setNewClaimSourceId(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
            >
              <option value="">— bez przypisanego źródła —</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} {s.location ? `(${s.location})` : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddClaim}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Dodaj twierdzenie</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rejestr źródeł */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
              Rejestr źródeł ({sources.length})
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Wyłącznie źródła wprowadzone przez katechetę lub administratora — aplikacja nie wymyśla cytatów ani numerów punktów dokumentów.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingSourceId(null);
              setSrcTitle('');
              setSrcAuthor('');
              setSrcLocation('');
              setSrcEdition('');
              setSrcText('');
              setShowSourceForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--color-accent)] text-[var(--color-accent)] text-xs font-semibold hover:bg-[var(--color-accent-soft)] cursor-pointer min-h-[40px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showSourceForm ? 'Zamknij formularz' : 'Dodaj źródło'}</span>
          </button>
        </div>

        {showSourceForm && (
          <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-5 space-y-3">
            <p className="text-sm font-semibold text-[var(--color-ink)]">
              {editingSourceId ? 'Edycja źródła' : 'Nowe źródło'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={srcTitle}
                onChange={(e) => setSrcTitle(e.target.value)}
                placeholder="Tytuł źródła *"
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
              <input
                type="text"
                value={srcAuthor}
                onChange={(e) => setSrcAuthor(e.target.value)}
                placeholder="Autor lub instytucja *"
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
              <input
                type="text"
                value={srcLocation}
                onChange={(e) => setSrcLocation(e.target.value)}
                placeholder="Numer punktu, rozdziału lub innego miejsca"
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
              <input
                type="text"
                value={srcEdition}
                onChange={(e) => setSrcEdition(e.target.value)}
                placeholder="Wydanie lub wersja (jeśli znane)"
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
            </div>
            <textarea
              rows={4}
              value={srcText}
              onChange={(e) => setSrcText(e.target.value)}
              placeholder="Dokładny tekst źródłowy z posiadanego wydania (bez pełnego tekstu źródło będzie oznaczane jako wymagające sprawdzenia)."
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
            />
            <button
              type="button"
              onClick={handleSaveSource}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-xs font-semibold cursor-pointer"
            >
              {editingSourceId ? 'Zapisz zmiany w źródle' : 'Zapisz źródło'}
            </button>
          </div>
        )}

        <div className="space-y-3">
          {sources.map((src) => (
            <div
              key={src.id}
              className="rounded-lg border border-[var(--color-border-hairline)] p-4 space-y-1.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[var(--color-ink)]">{src.title}</p>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    <span>{src.authorOrInstitution}</span>
                    {src.location && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{src.location}</span>
                      </>
                    )}
                    {src.editionOrVersion && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{src.editionOrVersion}</span>
                      </>
                    )}
                    <span aria-hidden="true"> · </span>
                    <span>Aktualizacja: {src.updatedAt}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditSource(src)}
                    className="px-3 py-1.5 rounded-md border border-[var(--color-border-hairline)] text-xs font-medium cursor-pointer hover:bg-[var(--color-surface-subtle)]"
                  >
                    Edytuj / wklej tekst
                  </button>
                  {src.id !== 'src-lk-10-25-37' && (
                    <button
                      type="button"
                      onClick={() => onDeleteSource(src.id)}
                      aria-label={`Usuń źródło ${src.title}`}
                      className="p-1.5 rounded-md border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                {src.sourceText
                  ? src.sourceText.slice(0, 260) + (src.sourceText.length > 260 ? '…' : '')
                  : 'Brak wprowadzonego tekstu źródłowego (Wymaga sprawdzenia — brak potwierdzonego źródła).'}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Lista kontrolna i przycisk zatwierdzenia katechety */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="font-serif text-xl font-semibold text-[var(--color-ink)] inline-flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <span>Lista kontrolna przeglądu przez katechetę</span>
          </h3>
        </div>

        <div className="space-y-2.5">
          {REVIEW_CHECKLIST_LABELS.map((item) => (
            <label
              key={item.key}
              className={`flex items-center gap-3 p-3 rounded-lg border text-sm cursor-pointer transition-colors ${
                lesson.reviewChecklist[item.key]
                  ? 'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)] font-medium'
                  : 'border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
              }`}
            >
              <input
                type="checkbox"
                checked={lesson.reviewChecklist[item.key]}
                onChange={() => toggleChecklist(item.key)}
                className="w-4 h-4 accent-[#1c5741]"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="consultation-note"
            className="block text-xs font-semibold text-[var(--color-ink)]"
          >
            Notatka dotycząca ewentualnej konsultacji (opcjonalnie)
          </label>
          <textarea
            id="consultation-note"
            rows={2}
            value={lesson.reviewChecklist.additionalConsultationNote}
            onChange={(e) =>
              onUpdateLesson({
                ...lesson,
                reviewChecklist: {
                  ...lesson.reviewChecklist,
                  additionalConsultationNote: e.target.value,
                },
              })
            }
            placeholder="np. skonsultować sformułowanie z wydziałem katechetycznym lub proboszczem"
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
        </div>

        <div className="pt-2 space-y-2.5">
          <button
            type="button"
            onClick={handleTeacherApprove}
            className="min-h-[48px] px-6 py-3 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors cursor-pointer"
          >
            {TEACHER_APPROVAL_BUTTON_LABEL}
          </button>
          <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
            {TEACHER_APPROVAL_EXPLANATION}
          </p>
        </div>
      </section>

      {/* Historia zmian i przeglądów */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
        <h3 className="font-serif text-xl font-semibold text-[var(--color-ink)] inline-flex items-center gap-2">
          <History className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
          <span>Historia zmian i przeglądów</span>
        </h3>

        <ol className="divide-y divide-[var(--color-border-hairline)] text-sm">
          {(lesson.reviewHistory ?? []).map((entry) => (
            <li key={entry.id} className="py-3 space-y-1">
              <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                <span>Wersja {entry.version}</span>
                <span aria-hidden="true"> · </span>
                <span>{formatDatePl(entry.date)}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-semibold text-[var(--color-ink)]">
                  {REVIEW_STATUS_LABELS[entry.status]}
                </span>
              </p>
              <p className="text-[var(--color-ink)]">{entry.summary}</p>
              {entry.usedSourceTitles.length > 0 && (
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Użyte źródła: {entry.usedSourceTitles.join(', ')}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
