interface ScreenWakeLockSentinel {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: 'release', listener: () => void) => void;
  removeEventListener: (type: 'release', listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<ScreenWakeLockSentinel>;
  };
  mediaSession?: {
    playbackState?: 'none' | 'paused' | 'playing';
  };
}

const activeReasons = new Set<string>();
let currentSentinel: ScreenWakeLockSentinel | null = null;
let isRequesting = false;
let listenersAttached = false;

function getWakeLockApi() {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as unknown as NavigatorWithWakeLock).wakeLock;
}

function handleSentinelRelease() {
  currentSentinel = null;
}

async function requestLockInternal(): Promise<void> {
  if (activeReasons.size === 0) return;
  if (typeof document === 'undefined' || document.visibilityState !== 'visible') return;
  if (currentSentinel && !currentSentinel.released) return;
  if (isRequesting) return;

  const wakeLock = getWakeLockApi();
  if (!wakeLock || typeof wakeLock.request !== 'function') return;

  isRequesting = true;
  try {
    const sentinel = await wakeLock.request('screen');
    // If all reasons were cleared while awaiting, release immediately
    if (activeReasons.size === 0) {
      sentinel.release().catch(() => {});
      return;
    }
    if (currentSentinel && currentSentinel !== sentinel) {
      currentSentinel.removeEventListener('release', handleSentinelRelease);
    }
    currentSentinel = sentinel;
    sentinel.addEventListener('release', handleSentinelRelease);
  } catch {
    // Low-battery mode, browser policy, or pre-gesture rejection — retry on next gesture/focus
  } finally {
    isRequesting = false;
  }
}

async function releaseLockInternal(): Promise<void> {
  const sentinel = currentSentinel;
  currentSentinel = null;
  if (!sentinel) return;
  try {
    sentinel.removeEventListener('release', handleSentinelRelease);
    if (!sentinel.released) {
      await sentinel.release();
    }
  } catch {
    // Ignore release errors on older browsers
  }
}

function handleReacquireEvent() {
  if (activeReasons.size === 0) return;
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
  void requestLockInternal();
}

function attachGlobalListeners() {
  if (listenersAttached || typeof window === 'undefined' || typeof document === 'undefined') return;
  listenersAttached = true;
  document.addEventListener('visibilitychange', handleReacquireEvent);
  window.addEventListener('focus', handleReacquireEvent);
  window.addEventListener('pageshow', handleReacquireEvent);
  document.addEventListener('touchstart', handleReacquireEvent, { passive: true });
  document.addEventListener('pointerdown', handleReacquireEvent, { passive: true });
  document.addEventListener('click', handleReacquireEvent, { passive: true });
}

function detachGlobalListeners() {
  if (!listenersAttached || typeof window === 'undefined' || typeof document === 'undefined') return;
  listenersAttached = false;
  document.removeEventListener('visibilitychange', handleReacquireEvent);
  window.removeEventListener('focus', handleReacquireEvent);
  window.removeEventListener('pageshow', handleReacquireEvent);
  document.removeEventListener('touchstart', handleReacquireEvent);
  document.removeEventListener('pointerdown', handleReacquireEvent);
  document.removeEventListener('click', handleReacquireEvent);
}

/**
 * Acquires a named screen wake-lock reason. Multiple reasons coexist safely
 * (e.g. 'app', 'mushaf-audio', 'portion-tafsir', 'portion-recording').
 */
export function acquireWakeLock(reason: string): void {
  activeReasons.add(reason);
  attachGlobalListeners();
  void requestLockInternal();
}

/**
 * Releases a named wake-lock reason. The screen lock stays active as long as
 * any other reason remains held.
 */
export function releaseWakeLock(reason: string): void {
  activeReasons.delete(reason);
  if (activeReasons.size === 0) {
    detachGlobalListeners();
    void releaseLockInternal();
  }
}

/**
 * Attempts immediate wake-lock acquisition inside a user gesture handler
 * (play recitation, play tafsir, start recording) for maximum iOS/Android reliability.
 */
export function refreshWakeLockNow(): void {
  if (activeReasons.size === 0) return;
  void requestLockInternal();
}

/**
 * Hints mobile OS media controls that recitation/tafsir audio is actively playing,
 * helping prevent aggressive sleep/throttling during listening sessions.
 */
export function setMediaSessionPlaybackState(state: 'playing' | 'paused' | 'none'): void {
  if (typeof navigator === 'undefined') return;
  try {
    const mediaSession = (navigator as unknown as NavigatorWithWakeLock).mediaSession;
    if (mediaSession && 'playbackState' in mediaSession) {
      mediaSession.playbackState = state;
    }
  } catch {
    // Ignore on unsupported browsers
  }
}
