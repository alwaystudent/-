import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { APP_INFO } from '../config/appInfo';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  testFirestoreConnection,
} from '../config/firebase';
import type { LanguageCode as AppLang } from '../i18n/types';

export type FeedbackCategory = 'suggestion' | 'bug' | 'praise' | 'other';
export type FeedbackStatus = 'new' | 'read' | 'replied' | 'archived';

export interface AppRating {
  userId: string;
  stars: number;
  comment: string;
  appVersion: string;
  lang: AppLang;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RatingsSummary {
  totalCount: number;
  sumStars: number;
  average: number;
}

export interface FeedbackMessage {
  id: string;
  userId: string;
  category: FeedbackCategory;
  subject: string;
  message: string;
  appVersion: string;
  lang: AppLang;
  replyEmail: string;
  status: FeedbackStatus;
  developerReply: string;
  createdAtMs: number;
  updatedAtMs: number;
}

// Verbatim constraints mirrored from /firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  COMMENT_MAX: 500,
  SUBJECT_MIN: 2,
  SUBJECT_MAX: 120,
  MESSAGE_MIN: 5,
  MESSAGE_MAX: 2000,
  REPLY_EMAIL_MAX: 160,
  DEVELOPER_REPLY_MAX: 1500,
  APP_VERSION_MAX: 24,
  APP_VERSION_REGEX: /^[0-9a-zA-Z.\-]+$/,
  UID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  VALID_LANGS: ['ar', 'en', 'fr', 'ml', 'ur'] as const,
  VALID_CATEGORIES: ['suggestion', 'bug', 'praise', 'other'] as const,
  VALID_STATUSES: ['new', 'read', 'replied', 'archived'] as const,
};

export function sanitizeVersion(ver: string): string {
  const cleaned = (ver || '1.0.0').trim().slice(0, BLUEPRINT_LIMITS.APP_VERSION_MAX);
  return BLUEPRINT_LIMITS.APP_VERSION_REGEX.test(cleaned) ? cleaned : '1.0.0';
}

export function sanitizeLang(lang: string): AppLang {
  return (BLUEPRINT_LIMITS.VALID_LANGS as readonly string[]).includes(lang)
    ? (lang as AppLang)
    : 'ar';
}

export function sanitizeText(value: string, maxLen: number): string {
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (
    val &&
    typeof val === 'object' &&
    'seconds' in val &&
    typeof (val as { seconds: unknown }).seconds === 'number'
  ) {
    return (val as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

export function isDeveloperUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified && user.email && user.email === ADMIN_EMAIL);
}

export function ensureConnectionProbe(): Promise<void> {
  return testFirestoreConnection();
}

export async function getRatingsSummary(): Promise<RatingsSummary> {
  const path = 'publicStats/ratings';
  try {
    const snap = await getDoc(doc(db, 'publicStats', 'ratings'));
    if (!snap.exists()) {
      return { totalCount: 0, sumStars: 0, average: 0 };
    }
    const data = snap.data();
    const totalCount =
      typeof data.totalCount === 'number' && data.totalCount > 0
        ? Math.floor(data.totalCount)
        : 0;
    const sumStars =
      typeof data.sumStars === 'number' && data.sumStars >= 0
        ? Math.floor(data.sumStars)
        : 0;
    const average = totalCount > 0 ? Math.min(5, Math.max(0, sumStars / totalCount)) : 0;
    return { totalCount, sumStars, average };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getMyRating(uid: string): Promise<AppRating | null> {
  if (!uid || !BLUEPRINT_LIMITS.UID_REGEX.test(uid)) return null;
  const path = `ratings/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'ratings', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      userId: String(data.userId || uid),
      stars: Number(data.stars) || 0,
      comment: String(data.comment || ''),
      appVersion: String(data.appVersion || APP_INFO.version),
      lang: sanitizeLang(String(data.lang || 'ar')),
      createdAtMs: toMs(data.createdAt),
      updatedAtMs: toMs(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitRating(input: {
  stars: number;
  comment: string;
  lang: AppLang;
}): Promise<{ summary: RatingsSummary; rating: AppRating }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('AUTH_REQUIRED');
  }
  const uid = user.uid;
  const clampedStars = Math.min(5, Math.max(1, Math.round(input.stars)));
  const cleanComment = sanitizeText(input.comment, BLUEPRINT_LIMITS.COMMENT_MAX);
  const cleanVersion = sanitizeVersion(APP_INFO.version);
  const cleanLang = sanitizeLang(input.lang);

  const ratingRef = doc(db, 'ratings', uid);
  const summaryRef = doc(db, 'publicStats', 'ratings');

  try {
    const result = await runTransaction(db, async (tx) => {
      const [ratingSnap, summarySnap] = await Promise.all([
        tx.get(ratingRef),
        tx.get(summaryRef),
      ]);

      const hadPrevious = ratingSnap.exists();
      const prevStars = hadPrevious ? Number(ratingSnap.data().stars) || 0 : 0;
      const prevCreatedAt = hadPrevious ? ratingSnap.data().createdAt : null;

      if (hadPrevious && prevCreatedAt) {
        tx.update(ratingRef, {
          stars: clampedStars,
          comment: cleanComment,
          appVersion: cleanVersion,
          lang: cleanLang,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ratingRef, {
          userId: uid,
          stars: clampedStars,
          comment: cleanComment,
          appVersion: cleanVersion,
          lang: cleanLang,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      let nextTotal = 1;
      let nextSum = clampedStars;

      if (!summarySnap.exists()) {
        nextTotal = 1;
        nextSum = clampedStars;
        tx.set(summaryRef, {
          totalCount: nextTotal,
          sumStars: nextSum,
          updatedAt: serverTimestamp(),
        });
      } else {
        const curTotal = Number(summarySnap.data().totalCount) || 0;
        const curSum = Number(summarySnap.data().sumStars) || 0;
        if (hadPrevious) {
          nextTotal = Math.max(1, curTotal);
          nextSum = Math.max(0, curSum - prevStars + clampedStars);
        } else {
          nextTotal = curTotal + 1;
          nextSum = curSum + clampedStars;
        }
        tx.update(summaryRef, {
          totalCount: nextTotal,
          sumStars: nextSum,
          updatedAt: serverTimestamp(),
        });
      }

      const now = Date.now();
      return {
        summary: {
          totalCount: nextTotal,
          sumStars: nextSum,
          average: nextTotal > 0 ? Math.min(5, Math.max(0, nextSum / nextTotal)) : 0,
        },
        rating: {
          userId: uid,
          stars: clampedStars,
          comment: cleanComment,
          appVersion: cleanVersion,
          lang: cleanLang,
          createdAtMs: hadPrevious ? toMs(prevCreatedAt) : now,
          updatedAtMs: now,
        },
      };
    });

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `ratings/${uid}`);
  }
}

export async function submitFeedback(input: {
  category: FeedbackCategory;
  subject: string;
  message: string;
  includeReplyEmail: boolean;
  lang: AppLang;
}): Promise<FeedbackMessage> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('AUTH_REQUIRED');
  }

  const category: FeedbackCategory = (
    BLUEPRINT_LIMITS.VALID_CATEGORIES as readonly string[]
  ).includes(input.category)
    ? input.category
    : 'other';

  const cleanSubject = sanitizeText(input.subject, BLUEPRINT_LIMITS.SUBJECT_MAX);
  const cleanMessage = sanitizeText(input.message, BLUEPRINT_LIMITS.MESSAGE_MAX);

  if (cleanSubject.length < BLUEPRINT_LIMITS.SUBJECT_MIN) {
    throw new Error('SUBJECT_TOO_SHORT');
  }
  if (cleanMessage.length < BLUEPRINT_LIMITS.MESSAGE_MIN) {
    throw new Error('MESSAGE_TOO_SHORT');
  }

  const cleanVersion = sanitizeVersion(APP_INFO.version);
  const cleanLang = sanitizeLang(input.lang);
  const replyEmail =
    input.includeReplyEmail && user.email
      ? user.email.trim().slice(0, BLUEPRINT_LIMITS.REPLY_EMAIL_MAX)
      : '';

  const newRef = doc(collection(db, 'feedback'));
  const path = `feedback/${newRef.id}`;

  try {
    await setDoc(newRef, {
      userId: user.uid,
      category,
      subject: cleanSubject,
      message: cleanMessage,
      appVersion: cleanVersion,
      lang: cleanLang,
      replyEmail,
      status: 'new',
      developerReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = Date.now();
    return {
      id: newRef.id,
      userId: user.uid,
      category,
      subject: cleanSubject,
      message: cleanMessage,
      appVersion: cleanVersion,
      lang: cleanLang,
      replyEmail,
      status: 'new',
      developerReply: '',
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapFeedbackDoc(id: string, data: Record<string, unknown>): FeedbackMessage {
  const rawCat = String(data.category || 'other');
  const category: FeedbackCategory = (
    BLUEPRINT_LIMITS.VALID_CATEGORIES as readonly string[]
  ).includes(rawCat)
    ? (rawCat as FeedbackCategory)
    : 'other';

  const rawStatus = String(data.status || 'new');
  const status: FeedbackStatus = (
    BLUEPRINT_LIMITS.VALID_STATUSES as readonly string[]
  ).includes(rawStatus)
    ? (rawStatus as FeedbackStatus)
    : 'new';

  return {
    id,
    userId: String(data.userId || ''),
    category,
    subject: String(data.subject || ''),
    message: String(data.message || ''),
    appVersion: String(data.appVersion || APP_INFO.version),
    lang: sanitizeLang(String(data.lang || 'ar')),
    replyEmail: String(data.replyEmail || ''),
    status,
    developerReply: String(data.developerReply || ''),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export async function getMyFeedback(uid: string): Promise<FeedbackMessage[]> {
  if (!uid || !BLUEPRINT_LIMITS.UID_REGEX.test(uid)) return [];
  const path = 'feedback';
  try {
    // Filter without orderBy to avoid requiring a composite index; sort client-side.
    const q = query(collection(db, 'feedback'), where('userId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapFeedbackDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getAllFeedbackForAdmin(): Promise<FeedbackMessage[]> {
  const user = auth.currentUser;
  if (!isDeveloperUser(user)) {
    throw new Error('FORBIDDEN');
  }
  const path = 'feedback';
  try {
    const q = query(collection(db, 'feedback'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapFeedbackDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getAllRatingsForAdmin(): Promise<AppRating[]> {
  const user = auth.currentUser;
  if (!isDeveloperUser(user)) {
    throw new Error('FORBIDDEN');
  }
  const path = 'ratings';
  try {
    const q = query(collection(db, 'ratings'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          userId: String(data.userId || d.id),
          stars: Number(data.stars) || 0,
          comment: String(data.comment || ''),
          appVersion: String(data.appVersion || APP_INFO.version),
          lang: sanitizeLang(String(data.lang || 'ar')),
          createdAtMs: toMs(data.createdAt),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function replyToFeedback(
  feedbackId: string,
  input: { status: FeedbackStatus; developerReply: string }
): Promise<void> {
  const user = auth.currentUser;
  if (!isDeveloperUser(user)) {
    throw new Error('FORBIDDEN');
  }
  const status: FeedbackStatus = (
    BLUEPRINT_LIMITS.VALID_STATUSES as readonly string[]
  ).includes(input.status)
    ? input.status
    : 'replied';
  const cleanReply = sanitizeText(input.developerReply, BLUEPRINT_LIMITS.DEVELOPER_REPLY_MAX);
  const path = `feedback/${feedbackId}`;
  try {
    await updateDoc(doc(db, 'feedback', feedbackId), {
      status,
      developerReply: cleanReply,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFeedbackAdmin(feedbackId: string): Promise<void> {
  const user = auth.currentUser;
  if (!isDeveloperUser(user)) {
    throw new Error('FORBIDDEN');
  }
  const path = `feedback/${feedbackId}`;
  try {
    await deleteDoc(doc(db, 'feedback', feedbackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
