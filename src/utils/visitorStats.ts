import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export type DeviceKey =
  | 'iphone'
  | 'android_phone'
  | 'ipad'
  | 'android_tablet'
  | 'windows_pc'
  | 'mac_pc'
  | 'linux_pc'
  | 'other';

export type DeviceCategoryKey = 'mobile' | 'tablet' | 'desktop' | 'other';

export interface CountryStatItem {
  code: string;
  nameAr: string;
  flag: string;
  count: number;
}

export interface DeviceStatItem {
  key: DeviceKey;
  labelAr: string;
  categoryKey: DeviceCategoryKey;
  count: number;
}

export interface VisitorStatsSnapshot {
  totalUnique: number;
  countries: CountryStatItem[];
  devices: DeviceStatItem[];
  categories: {
    mobile: number;
    tablet: number;
    desktop: number;
    other: number;
  };
  updatedAt: string | null;
}

export const DEVICE_LABELS_AR: Record<DeviceKey, string> = {
  iphone: 'آيفون (iPhone)',
  android_phone: 'هاتف أندرويد',
  ipad: 'آيباد (iPad)',
  android_tablet: 'لوحي أندرويد',
  windows_pc: 'كمبيوتر ويندوز',
  mac_pc: 'كمبيوتر ماك',
  linux_pc: 'حاسوب لينكس',
  other: 'جهاز آخر',
};

export const CATEGORY_LABELS_AR: Record<DeviceCategoryKey, string> = {
  mobile: 'الهواتف',
  tablet: 'الأجهزة اللوحية',
  desktop: 'الحواسيب',
  other: 'أخرى',
};

const SESSION_TRACK_KEY = 'quran_itqan_visitor_tracked_v1';

let regionFormatter: Intl.DisplayNames | null = null;
try {
  regionFormatter = new Intl.DisplayNames(['ar'], { type: 'region' });
} catch {
  regionFormatter = null;
}

export function getCountryNameAr(code: string): string {
  const clean = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean) || clean === 'UN') {
    return 'غير محددة';
  }
  try {
    return regionFormatter?.of(clean) || clean;
  } catch {
    return clean;
  }
}

export function getCountryFlag(code: string): string {
  const clean = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean) || clean === 'UN') {
    return '🌐';
  }
  const offset = 0x1f1e6 - 65;
  return String.fromCodePoint(
    clean.charCodeAt(0) + offset,
    clean.charCodeAt(1) + offset
  );
}

function collectStableDeviceHints() {
  const tz = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      return '';
    }
  })();

  const lang = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  const platform = typeof navigator !== 'undefined' ? navigator.platform || '' : '';
  const cores =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 0;
  const touchPoints =
    typeof navigator !== 'undefined' && typeof navigator.maxTouchPoints === 'number'
      ? navigator.maxTouchPoints
      : 0;
  const dpr = typeof window !== 'undefined' ? Math.round((window.devicePixelRatio || 1) * 10) / 10 : 1;
  const screenStr =
    typeof window !== 'undefined' && window.screen
      ? `${window.screen.width}x${window.screen.height}x${dpr}`
      : '0x0';

  return {
    timezone: tz,
    language: lang,
    screen: screenStr,
    platform,
    cores,
    touchPoints,
  };
}

const CLIENT_TZ_COUNTRY: Record<string, string> = {
  'Asia/Riyadh': 'SA',
  'Asia/Dubai': 'AE',
  'Asia/Kuwait': 'KW',
  'Asia/Qatar': 'QA',
  'Asia/Bahrain': 'BH',
  'Asia/Muscat': 'OM',
  'Asia/Amman': 'JO',
  'Asia/Baghdad': 'IQ',
  'Asia/Damascus': 'SY',
  'Asia/Beirut': 'LB',
  'Asia/Jerusalem': 'PS',
  'Asia/Gaza': 'PS',
  'Asia/Hebron': 'PS',
  'Asia/Aden': 'YE',
  'Africa/Cairo': 'EG',
  'Africa/Khartoum': 'SD',
  'Africa/Tripoli': 'LY',
  'Africa/Tunis': 'TN',
  'Africa/Algiers': 'DZ',
  'Africa/Casablanca': 'MA',
  'Africa/Nouakchott': 'MR',
  'Africa/Mogadishu': 'SO',
  'Africa/Djibouti': 'DJ',
  'Indian/Comoro': 'KM',
  'Europe/Istanbul': 'TR',
  'Asia/Istanbul': 'TR',
  'Asia/Karachi': 'PK',
  'Asia/Jakarta': 'ID',
  'Asia/Kuala_Lumpur': 'MY',
  'Europe/London': 'GB',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Toronto': 'CA',
};

async function resolveVisitorClientFallback(hints: ReturnType<typeof collectStableDeviceHints>): Promise<{
  visitorId: string;
  countryCode: string;
  deviceKey: DeviceKey;
  categoryKey: DeviceCategoryKey;
} | null> {
  try {
    const ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '').toLowerCase();
    const plat = hints.platform.toLowerCase();
    let deviceKey: DeviceKey = 'other';
    let categoryKey: DeviceCategoryKey = 'other';

    if (ua.includes('ipad') || (plat.includes('mac') && hints.touchPoints > 1)) {
      deviceKey = 'ipad';
      categoryKey = 'tablet';
    } else if (ua.includes('iphone') || ua.includes('ipod')) {
      deviceKey = 'iphone';
      categoryKey = 'mobile';
    } else if (ua.includes('android')) {
      deviceKey = ua.includes('mobile') ? 'android_phone' : 'android_tablet';
      categoryKey = ua.includes('mobile') ? 'mobile' : 'tablet';
    } else if (ua.includes('windows')) {
      deviceKey = 'windows_pc';
      categoryKey = 'desktop';
    } else if (ua.includes('macintosh') || ua.includes('mac os x')) {
      deviceKey = 'mac_pc';
      categoryKey = 'desktop';
    } else if (ua.includes('linux') || ua.includes('x11') || ua.includes('cros')) {
      deviceKey = 'linux_pc';
      categoryKey = 'desktop';
    }

    let countryCode = CLIENT_TZ_COUNTRY[hints.timezone] || '';
    if (!countryCode) {
      const m = /[-_]([A-Za-z]{2})$/.exec(hints.language);
      if (m) countryCode = m[1].toUpperCase();
    }
    if (!/^[A-Z]{2}$/.test(countryCode)) countryCode = 'UN';

    if (typeof crypto === 'undefined' || !crypto.subtle) return null;
    const raw = `quran-itqan-fallback-v1|${deviceKey}|${hints.screen}|${hints.timezone || 'tz'}|${hints.cores}|${hints.touchPoints}`;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);

    return { visitorId: hex, countryCode, deviceKey, categoryKey };
  } catch {
    return null;
  }
}

let inFlightRecord: Promise<void> | null = null;

/**
 * Resolves the visitor's anonymous server-side fingerprint + country + device,
 * then atomically records them once in Firestore if not already recorded.
 * Even after uninstalling and reinstalling the PWA (wiping local/session storage),
 * the immutable Firestore ledger doc prevents double-counting the same visitor.
 */
export function recordUniqueVisitorOnce(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  try {
    if (window.sessionStorage.getItem(SESSION_TRACK_KEY) === '1') {
      return Promise.resolve();
    }
  } catch {
    // sessionStorage unavailable; still protected by Firestore dedup doc
  }

  if (inFlightRecord) return inFlightRecord;

  inFlightRecord = (async () => {
    try {
      const hints = collectStableDeviceHints();
      let resolved: {
        visitorId?: string;
        countryCode?: string;
        deviceKey?: DeviceKey;
        categoryKey?: DeviceCategoryKey;
      } | null = null;

      try {
        const resp = await fetch('/api/visitors/resolve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(hints),
        });
        const contentType = resp.headers.get('content-type') || '';
        if (resp.ok && contentType.includes('application/json')) {
          const text = await resp.text();
          if (text.trim()) {
            resolved = JSON.parse(text);
          }
        }
      } catch {
        resolved = null;
      }

      if (!resolved) {
        resolved = await resolveVisitorClientFallback(hints);
      }

      const visitorId = resolved?.visitorId ?? '';
      const countryCode = (resolved?.countryCode ?? 'UN').toUpperCase();
      const deviceKey = resolved?.deviceKey ?? 'other';
      const categoryKey = resolved?.categoryKey ?? 'other';

      if (!/^[a-f0-9]{32}$/.test(visitorId) || !/^[A-Z]{2}$/.test(countryCode)) {
        return;
      }

      const visitorRef = doc(db, 'visitors', visitorId);
      const summaryRef = doc(db, 'visitorMeta', 'summary');
      const countryRef = doc(db, 'visitorCountries', countryCode);
      const deviceRef = doc(db, 'visitorDevices', deviceKey);

      await runTransaction(db, async (tx) => {
        const existingVisitor = await tx.get(visitorRef);
        if (existingVisitor.exists()) {
          // Already counted — do NOT increment even after uninstall/reinstall
          return;
        }

        const [summarySnap, countrySnap, deviceSnap] = await Promise.all([
          tx.get(summaryRef),
          tx.get(countryRef),
          tx.get(deviceRef),
        ]);

        const nextTotal =
          summarySnap.exists() && typeof summarySnap.data().totalUnique === 'number'
            ? summarySnap.data().totalUnique + 1
            : 1;
        const nextCountry =
          countrySnap.exists() && typeof countrySnap.data().count === 'number'
            ? countrySnap.data().count + 1
            : 1;
        const nextDevice =
          deviceSnap.exists() && typeof deviceSnap.data().count === 'number'
            ? deviceSnap.data().count + 1
            : 1;

        if (summarySnap.exists()) {
          tx.update(summaryRef, {
            totalUnique: nextTotal,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(summaryRef, {
            totalUnique: 1,
            updatedAt: serverTimestamp(),
          });
        }

        if (countrySnap.exists()) {
          tx.update(countryRef, {
            count: nextCountry,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(countryRef, {
            code: countryCode,
            count: 1,
            updatedAt: serverTimestamp(),
          });
        }

        if (deviceSnap.exists()) {
          tx.update(deviceRef, {
            count: nextDevice,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(deviceRef, {
            key: deviceKey,
            categoryKey,
            count: 1,
            updatedAt: serverTimestamp(),
          });
        }

        tx.set(visitorRef, {
          countryCode,
          deviceKey,
          categoryKey,
          createdAt: serverTimestamp(),
        });
      });

      try {
        window.sessionStorage.setItem(SESSION_TRACK_KEY, '1');
      } catch {
        // Ignore storage quota errors
      }
    } catch (error) {
      // Surface structured context if permission error occurred without breaking the app UI
      try {
        if (error instanceof Error && /permission/i.test(error.message)) {
          handleFirestoreError(error, OperationType.WRITE, 'visitors');
        }
      } catch {
        // Logged by handleFirestoreError; keep Quran tracker usable offline
      }
    } finally {
      inFlightRecord = null;
    }
  })();

  return inFlightRecord;
}

/**
 * Fetches deduplicated aggregate visitor counts (one-time bounded reads).
 */
export async function fetchVisitorStats(): Promise<VisitorStatsSnapshot> {
  let totalUnique = 0;
  let updatedAt: string | null = null;

  try {
    const summarySnap = await getDoc(doc(db, 'visitorMeta', 'summary'));
    if (summarySnap.exists()) {
      const data = summarySnap.data();
      if (typeof data.totalUnique === 'number') {
        totalUnique = data.totalUnique;
      }
      if (data.updatedAt && typeof data.updatedAt.toDate === 'function') {
        updatedAt = data.updatedAt.toDate().toISOString();
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'visitorMeta/summary');
  }

  let countries: CountryStatItem[] = [];
  try {
    const q = query(
      collection(db, 'visitorCountries'),
      where('count', '>=', 1),
      orderBy('count', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    countries = snap.docs
      .map((d) => {
        const data = d.data();
        const code = typeof data.code === 'string' ? data.code.toUpperCase() : d.id.toUpperCase();
        const count = typeof data.count === 'number' ? data.count : 0;
        return {
          code,
          nameAr: getCountryNameAr(code),
          flag: getCountryFlag(code),
          count,
        };
      })
      .filter((item) => item.count > 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'visitorCountries');
  }

  let devices: DeviceStatItem[] = [];
  try {
    const q = query(
      collection(db, 'visitorDevices'),
      where('count', '>=', 1),
      orderBy('count', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    devices = snap.docs
      .map((d) => {
        const data = d.data();
        const key = (typeof data.key === 'string' ? data.key : d.id) as DeviceKey;
        const categoryKey = (
          typeof data.categoryKey === 'string' ? data.categoryKey : 'other'
        ) as DeviceCategoryKey;
        const count = typeof data.count === 'number' ? data.count : 0;
        return {
          key,
          labelAr: DEVICE_LABELS_AR[key] ?? 'جهاز آخر',
          categoryKey,
          count,
        };
      })
      .filter((item) => item.count > 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'visitorDevices');
  }

  const categories = { mobile: 0, tablet: 0, desktop: 0, other: 0 };
  for (const d of devices) {
    categories[d.categoryKey] = (categories[d.categoryKey] ?? 0) + d.count;
  }

  return {
    totalUnique,
    countries,
    devices,
    categories,
    updatedAt,
  };
}
