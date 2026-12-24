import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-4 left-4 right-4 sm:right-auto z-40 inline-flex items-center gap-2 rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] px-4 py-2.5 text-xs font-medium text-[var(--color-amber-ink)] shadow-sm"
    >
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Tryb offline — aplikacja i baza IndexedDB działają lokalnie bez internetu.</span>
    </div>
  );
}
