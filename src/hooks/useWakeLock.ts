import { useEffect } from 'react';
import { acquireWakeLock, releaseWakeLock } from '../utils/wakeLock';

/**
 * Keeps the mobile screen awake whenever `active` is true, scoped by `reason`.
 * Multiple hooks can be active simultaneously without interfering with each other.
 */
export function useWakeLock(active: boolean, reason: string): void {
  useEffect(() => {
    if (!active) return;
    acquireWakeLock(reason);
    return () => {
      releaseWakeLock(reason);
    };
  }, [active, reason]);
}
