import { useEffect } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  APP_BUILD_DATE,
  APP_VERSION,
  CHANGE_CATEGORY_LABELS,
  CHANGELOG,
  ChangeCategory,
  compareVersions,
} from '../data/appVersion';
import type { UpdateCheckStatus } from '../hooks/useAppUpdate';

interface VersionModalProps {
  highlightedSinceVersion?: string | null;
  updateAvailable: boolean;
  checkStatus: UpdateCheckStatus;
  checkMessage: string | null;
  lastCheckedAt: string | null;
  onCheckForUpdate: () => Promise<void>;
  onApplyUpdate: () => void;
  onClose: () => void;
}

const CATEGORY_STYLES: Record<ChangeCategory, string> = {
  nowosc:
    'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]',
  bezpieczenstwo:
    'border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]',
  poprawka:
    'border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] text-[var(--color-ink)]',
  zmiana:
    'border-[var(--color-border-hairline)] bg-[var(--color-canvas)] text-[var(--color-ink-muted)]',
};

export function VersionModal({
  highlightedSinceVersion,
  updateAvailable,
  checkStatus,
  checkMessage,
  lastCheckedAt,
  onCheckForUpdate,
  onApplyUpdate,
  onClose,
}: VersionModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isChecking = checkStatus === 'checking';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 md:p-8 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border-hairline)] pb-4">
          <div className="space-y-1">
            <h2
              id="version-modal-title"
              className="font-serif text-2xl font-semibold text-[var(--color-ink)]"
            >
              Wersja programu i historia zmian
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Aktualna wersja:{' '}
              <strong className="text-[var(--color-ink)] tabular-nums">
                {APP_VERSION}
              </strong>{' '}
              · Data kompilacji:{' '}
              <span className="tabular-nums">{APP_BUILD_DATE}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno wersji i zmian"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sekcja sprawdzania aktualizacji */}
        <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="font-serif text-base font-semibold text-[var(--color-ink)]">
                Aktualizacje aplikacji
              </h3>
              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                Aktualizacja programu zachowuje materiały zapisane lokalnie w bazie przeglądarki (IndexedDB).
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                disabled={isChecking}
                onClick={() => void onCheckForUpdate()}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-accent-soft)] transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isChecking ? 'Sprawdzam…' : 'Sprawdź aktualizacje'}</span>
              </button>

              {updateAvailable && (
                <button
                  type="button"
                  onClick={onApplyUpdate}
                  className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-xs font-semibold hover:bg-[var(--color-accent-hover)] transition-colors cursor-pointer"
                >
                  <span>Odśwież teraz</span>
                </button>
              )}
            </div>
          </div>

          {checkMessage && (
            <div
              role="status"
              className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                checkStatus === 'update_found'
                  ? 'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]'
                  : checkStatus === 'offline' || checkStatus === 'error'
                    ? 'border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]'
                    : 'border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]'
              }`}
            >
              {checkMessage}
              {lastCheckedAt && checkStatus !== 'checking' && checkStatus !== 'offline' && (
                <span className="ml-1 opacity-80">(ostatnie sprawdzenie: {lastCheckedAt})</span>
              )}
            </div>
          )}
        </section>

        {/* Lista zmian */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
              Historia zmian
            </h3>
            {highlightedSinceVersion && (
              <span className="text-xs text-[var(--color-ink-muted)]">
                Wyróżniono zmiany od wersji {highlightedSinceVersion}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {CHANGELOG.map((entry) => {
              const isNewSinceSeen = Boolean(
                highlightedSinceVersion &&
                  compareVersions(entry.version, highlightedSinceVersion) > 0
              );
              const isCurrent = entry.version === APP_VERSION;

              return (
                <article
                  key={entry.version}
                  className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
                    isNewSinceSeen
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]/35'
                      : 'border-[var(--color-border-hairline)] bg-[var(--color-surface)]'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-base font-semibold text-[var(--color-ink)] tabular-nums">
                        Wersja {entry.version}
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] text-[var(--color-ink)]">
                          Aktualna
                        </span>
                      )}
                      {isNewSinceSeen && !isCurrent && (
                        <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]">
                          Nowa od ostatniej wizyty
                        </span>
                      )}
                    </div>
                    <time
                      dateTime={entry.date}
                      className="text-xs text-[var(--color-ink-muted)] tabular-nums"
                    >
                      {entry.date}
                    </time>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-[var(--color-ink)]">
                      {entry.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      {entry.summary}
                    </p>
                  </div>

                  <ul className="space-y-1.5 pt-1">
                    {entry.changes.map((item, idx) => (
                      <li
                        key={`${entry.version}-${idx}`}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--color-ink)]"
                      >
                        <span
                          className={`shrink-0 mt-0.5 px-1.5 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wide ${CATEGORY_STYLES[item.category]}`}
                        >
                          {CHANGE_CATEGORY_LABELS[item.category]}
                        </span>
                        <span>{item.text}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        <div className="pt-2 border-t border-[var(--color-border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[var(--color-ink-muted)]">
            Pełny dziennik zmian znajduje się również w pliku <code>CHANGELOG.md</code> w repozytorium.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer shrink-0"
          >
            Zamknij
          </button>
        </div>
      </div>
    </div>
  );
}
