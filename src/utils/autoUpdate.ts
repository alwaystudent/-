import { registerSW } from 'virtual:pwa-register';

const APP_CHUNKS_CACHE = 'app-chunks-cache';
const LAST_RELOAD_AT_KEY = 'quran_app_last_auto_reload_at';
const RELOADED_BUILD_KEY = 'quran_app_reloaded_build_id';
const RELOAD_COOLDOWN_MS = 20_000;
const CHECK_THROTTLE_MS = 30_000;
const CHECK_INTERVAL_MS = 10 * 60 * 1000;

export const APP_BUILD_ID: string =
  typeof __APP_BUILD_ID__ !== 'undefined' && __APP_BUILD_ID__ ? __APP_BUILD_ID__ : 'dev';

let isReloading = false;
let isChecking = false;
let lastCheckAt = 0;
let initialized = false;
let activeRegistration: ServiceWorkerRegistration | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

function canAutoReload(targetBuildId?: string): boolean {
  if (isReloading) return false;
  try {
    const now = Date.now();
    const lastAt = Number(window.sessionStorage.getItem(LAST_RELOAD_AT_KEY) || '0');
    if (lastAt > 0 && now - lastAt < RELOAD_COOLDOWN_MS) {
      return false;
    }
    if (targetBuildId) {
      const alreadyTried = window.sessionStorage.getItem(RELOADED_BUILD_KEY);
      if (alreadyTried === targetBuildId) {
        return false;
      }
    }
  } catch {
    // If sessionStorage is unavailable, allow one in-memory reload only
  }
  return true;
}

function markAutoReload(targetBuildId?: string): void {
  try {
    window.sessionStorage.setItem(LAST_RELOAD_AT_KEY, String(Date.now()));
    if (targetBuildId) {
      window.sessionStorage.setItem(RELOADED_BUILD_KEY, targetBuildId);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Deletes only the cached app JS chunk bucket so users keep offline Quran text,
 * Mushaf pages, fonts, Tafsir catalog, and all localStorage/IndexedDB data intact.
 */
export async function clearAppChunkCache(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    await window.caches.delete(APP_CHUNKS_CACHE);
  } catch {
    // ignore cache deletion errors on restricted WebViews
  }
}

export async function triggerSafeReload(targetBuildId?: string): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!canAutoReload(targetBuildId)) return;

  isReloading = true;
  markAutoReload(targetBuildId);

  await clearAppChunkCache();
  window.location.reload();
}

export async function forceRefreshForError(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update().catch(() => {});
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
    }
  } catch {
    // ignore SW errors
  }
  await clearAppChunkCache();
  window.location.reload();
}

function isDynamicImportError(reason: unknown): boolean {
  const msg =
    reason instanceof Error
      ? `${reason.name} ${reason.message}`
      : typeof reason === 'string'
        ? reason
        : '';
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError/i.test(
    msg
  );
}

async function waitForWorkerReady(reg: ServiceWorkerRegistration, timeoutMs = 1500): Promise<void> {
  const pending = reg.installing || reg.waiting;
  if (!pending) return;

  if (reg.waiting) {
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
  }

  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, timeoutMs);
    const onStateChange = () => {
      if (pending.state === 'activated' || pending.state === 'redundant') {
        window.clearTimeout(timer);
        pending.removeEventListener('statechange', onStateChange);
        resolve();
      }
    };
    pending.addEventListener('statechange', onStateChange);
  });
}

async function checkRemoteVersion(): Promise<string | null> {
  try {
    const res = await window.fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { buildId?: unknown };
    if (typeof data?.buildId === 'string' && data.buildId.trim().length > 0) {
      return data.buildId.trim();
    }
  } catch {
    // Offline or transient network error — keep using current cached version silently
  }
  return null;
}

export async function checkForAppUpdate(force = false): Promise<void> {
  if (!import.meta.env.PROD || typeof window === 'undefined' || isReloading || isChecking) {
    return;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }

  const now = Date.now();
  if (!force && now - lastCheckAt < CHECK_THROTTLE_MS) {
    return;
  }

  isChecking = true;
  lastCheckAt = now;

  try {
    const reg = activeRegistration;
    if (reg) {
      await reg.update().catch(() => {});
      if (reg.waiting && updateSWFn) {
        await updateSWFn(true).catch(() => {});
      }
    }

    const remoteBuildId = await checkRemoteVersion();
    if (remoteBuildId && APP_BUILD_ID !== 'dev' && remoteBuildId !== APP_BUILD_ID) {
      if (reg) {
        await reg.update().catch(() => {});
        await waitForWorkerReady(reg);
      }
      await triggerSafeReload(remoteBuildId);
    }
  } finally {
    isChecking = false;
  }
}

export function initAutoUpdate(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  // Recover automatically if a lazy-loaded chunk from an older deploy fails to load
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    void triggerSafeReload(`preload-${Date.now()}`);
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isDynamicImportError(event.reason)) {
      void triggerSafeReload(`chunk-${Date.now()}`);
    }
  });

  if (!import.meta.env.PROD) {
    return;
  }

  const attachCheckTriggers = () => {
    const triggerCheck = () => {
      void checkForAppUpdate(false);
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        triggerCheck();
      }
    });
    window.addEventListener('focus', triggerCheck);
    window.addEventListener('online', () => {
      void checkForAppUpdate(true);
    });
    window.setInterval(triggerCheck, CHECK_INTERVAL_MS);
  };

  attachCheckTriggers();

  const hasSW =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    window.isSecureContext !== false;

  if (!hasSW) {
    window.setTimeout(() => {
      void checkForAppUpdate(true);
    }, 800);
    return;
  }

  // Ignore only the very first SW activation; reload on any subsequent controller update
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    void triggerSafeReload();
  });

  const startRegistration = () => {
    try {
      updateSWFn = registerSW({
        immediate: true,
        onNeedRefresh() {
          if (updateSWFn) {
            void updateSWFn(true).catch(() => triggerSafeReload());
          } else {
            void triggerSafeReload();
          }
        },
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            activeRegistration = registration;
          }
          window.setTimeout(() => {
            void checkForAppUpdate(true);
          }, 500);
        },
        onRegisterError() {
          // Fall back to version.json check even when SW registration is unavailable
          window.setTimeout(() => {
            void checkForAppUpdate(true);
          }, 1200);
        },
      });
    } catch {
      window.setTimeout(() => {
        void checkForAppUpdate(true);
      }, 1200);
    }
  };

  if (document.readyState === 'complete') {
    window.setTimeout(startRegistration, 400);
  } else {
    window.addEventListener(
      'load',
      () => {
        window.setTimeout(startRegistration, 400);
      },
      { once: true }
    );
  }
}
