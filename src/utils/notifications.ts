/**
 * Safe Notification API helpers for Android WebAPK / older WebView browsers.
 * Android Chrome forbids `new Notification()` and requires ServiceWorkerRegistration.showNotification().
 */
export function isNotificationApiSupported(): boolean {
  try {
    return typeof window !== 'undefined' && 'Notification' in window && Boolean(window.Notification);
  } catch {
    return false;
  }
}

export function getNotificationPermissionSafe(): NotificationPermission | 'unsupported' {
  if (!isNotificationApiSupported()) return 'unsupported';
  try {
    return window.Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export async function requestNotificationPermissionSafe(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isNotificationApiSupported()) return 'unsupported';
  try {
    const result = await Promise.resolve(window.Notification.requestPermission());
    return result;
  } catch {
    return 'denied';
  }
}

export function showSafeNotification(title: string, options: NotificationOptions): void {
  if (getNotificationPermissionSafe() !== 'granted') return;

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((registration) => {
          if (registration && typeof registration.showNotification === 'function') {
            return registration.showNotification(title, options);
          }
          return undefined;
        })
        .catch(() => {
          // Fallback silently on restricted Android WebView builds
        });
      return;
    }
  } catch {
    // Fall through to desktop Notification API only if serviceWorker is absent
  }

  try {
    const notif = new window.Notification(title, options);
    window.setTimeout(() => {
      try {
        notif.close();
      } catch {
        // ignore close failure
      }
    }, 12000);
  } catch {
    // Android WebAPK throws Illegal constructor on direct `new Notification()`
  }
}
