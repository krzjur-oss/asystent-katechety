import { useCallback, useEffect, useRef, useState } from 'react';

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'update_found'
  | 'offline'
  | 'unavailable'
  | 'error';

export interface AppUpdateState {
  updateAvailable: boolean;
  updateDismissed: boolean;
  checkStatus: UpdateCheckStatus;
  checkMessage: string | null;
  lastCheckedAt: string | null;
  checkForUpdate: () => Promise<void>;
  applyUpdate: () => void;
  dismissUpdateBanner: () => void;
}

const CHECK_MESSAGES: Record<Exclude<UpdateCheckStatus, 'idle'>, string> = {
  checking: 'Sprawdzam dostępność nowszej wersji…',
  up_to_date: 'Korzystasz z najnowszej dostępnej wersji aplikacji na tym urządzeniu.',
  update_found: 'Wykryto nowszą wersję aplikacji. Odśwież stronę, aby ją wczytać.',
  offline: 'Brak połączenia z internetem. Sprawdzanie aktualizacji wymaga sieci.',
  unavailable:
    'Automatyczne sprawdzanie aktualizacji (Service Worker) jest niedostępne w tym trybie uruchomienia.',
  error:
    'Nie udało się sprawdzić aktualizacji. Spróbuj ponownie później lub odśwież stronę ręcznie.',
};

function formatCheckTime(date: Date): string {
  return date.toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function useAppUpdate(): AppUpdateState {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [checkStatus, setCheckStatus] = useState<UpdateCheckStatus>('idle');
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const hadControllerRef = useRef<boolean>(false);

  const markUpdateAvailable = useCallback(() => {
    setUpdateAvailable(true);
    setUpdateDismissed(false);
    setCheckStatus('update_found');
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let cancelled = false;
    let attachedRegistration: ServiceWorkerRegistration | null = null;
    hadControllerRef.current = Boolean(navigator.serviceWorker.controller);

    const handleInstallingWorker = (worker: ServiceWorker) => {
      const onStateChange = () => {
        if (
          worker.state === 'installed' &&
          navigator.serviceWorker.controller &&
          !cancelled
        ) {
          markUpdateAvailable();
        }
      };
      worker.addEventListener('statechange', onStateChange);
    };

    const onUpdateFound = () => {
      const installing = attachedRegistration?.installing;
      if (installing) {
        handleInstallingWorker(installing);
      }
    };

    const onControllerChange = () => {
      if (hadControllerRef.current && !cancelled) {
        markUpdateAvailable();
      } else {
        hadControllerRef.current = true;
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (cancelled || !reg) return;
        registrationRef.current = reg;
        attachedRegistration = reg;

        if (reg.waiting && navigator.serviceWorker.controller) {
          markUpdateAvailable();
        }

        if (reg.installing) {
          handleInstallingWorker(reg.installing);
        }

        reg.addEventListener('updatefound', onUpdateFound);
      })
      .catch(() => {
        // Środowisko bez aktywnego Service Workera — ignorujemy bez błędu w konsoli.
      });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      if (attachedRegistration) {
        attachedRegistration.removeEventListener('updatefound', onUpdateFound);
      }
    };
  }, [markUpdateAvailable]);

  const checkForUpdate = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setCheckStatus('offline');
      return;
    }

    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      setCheckStatus('unavailable');
      return;
    }

    setCheckStatus('checking');

    try {
      const reg =
        registrationRef.current ?? (await navigator.serviceWorker.getRegistration());
      if (!reg) {
        setCheckStatus('unavailable');
        return;
      }
      registrationRef.current = reg;

      if (reg.waiting && navigator.serviceWorker.controller) {
        setLastCheckedAt(formatCheckTime(new Date()));
        markUpdateAvailable();
        return;
      }

      await reg.update();

      const hasPendingUpdate = Boolean(
        (reg.waiting && navigator.serviceWorker.controller) || reg.installing
      );

      setLastCheckedAt(formatCheckTime(new Date()));

      if (hasPendingUpdate) {
        markUpdateAvailable();
      } else {
        setCheckStatus((prev) => (prev === 'update_found' ? 'update_found' : 'up_to_date'));
      }
    } catch {
      setCheckStatus('error');
    }
  }, [markUpdateAvailable]);

  const applyUpdate = useCallback(() => {
    const reg = registrationRef.current;
    if (reg?.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  }, []);

  const dismissUpdateBanner = useCallback(() => {
    setUpdateDismissed(true);
  }, []);

  return {
    updateAvailable,
    updateDismissed,
    checkStatus,
    checkMessage: checkStatus === 'idle' ? null : CHECK_MESSAGES[checkStatus],
    lastCheckedAt,
    checkForUpdate,
    applyUpdate,
    dismissUpdateBanner,
  };
}
