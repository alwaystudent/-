import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Mail,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';
import { useI18n, type TranslationKey } from '../i18n';
import type { LanguageCode } from '../i18n/types';

const RATING_EDIT_COPY: Record<
  LanguageCode,
  {
    currentBadge: (stars: number) => string;
    editBadge: (from: number, to: number) => string;
    updateBtn: string;
    savedBtn: string;
    updatedSuccess: string;
    editSubject: (from: number, to: number) => string;
    tapToEdit: string;
  }
> = {
  ar: {
    currentBadge: (s) => `تقييمك: ${s}/5`,
    editBadge: (from, to) => `تعديل: ${from} ← ${to}/5`,
    updateBtn: 'حفظ تعديل التقييم',
    savedBtn: 'تم حفظ تقييمك',
    updatedSuccess: 'تم تعديل تقييمك وإرساله بنجاح.',
    editSubject: (from, to) => `تعديل تقييم التطبيق (من ${from} إلى ${to}/5)`,
    tapToEdit: 'اضغط على النجوم للتعديل',
  },
  en: {
    currentBadge: (s) => `Your rating: ${s}/5`,
    editBadge: (from, to) => `Edit: ${from} → ${to}/5`,
    updateBtn: 'Update Rating',
    savedBtn: 'Rating Saved',
    updatedSuccess: 'Your rating has been updated and sent.',
    editSubject: (from, to) => `App rating update (${from} → ${to}/5)`,
    tapToEdit: 'Tap stars to edit',
  },
  fr: {
    currentBadge: (s) => `Votre note : ${s}/5`,
    editBadge: (from, to) => `Modifier : ${from} → ${to}/5`,
    updateBtn: 'Mettre à jour la note',
    savedBtn: 'Note enregistrée',
    updatedSuccess: 'Votre note a été mise à jour et envoyée.',
    editSubject: (from, to) => `Modification de note (${from} → ${to}/5)`,
    tapToEdit: 'Touchez les étoiles pour modifier',
  },
  ur: {
    currentBadge: (s) => `آپ کی ریٹنگ: ${s}/5`,
    editBadge: (from, to) => `ترمیم: ${from} ← ${to}/5`,
    updateBtn: 'ریٹنگ اپڈیٹ کریں',
    savedBtn: 'ریٹنگ محفوظ ہے',
    updatedSuccess: 'آپ کی ریٹنگ اپڈیٹ کر دی گئی ہے۔',
    editSubject: (from, to) => `ایپ ریٹنگ میں ترمیم (${from} تا ${to}/5)`,
    tapToEdit: 'ترمیم کے لیے ستاروں پر کلک کریں',
  },
  ml: {
    currentBadge: (s) => `നിങ്ങളുടെ റേറ്റിംഗ്: ${s}/5`,
    editBadge: (from, to) => `മാറ്റം: ${from} → ${to}/5`,
    updateBtn: 'റേറ്റിംഗ് പുതുക്കുക',
    savedBtn: 'റേറ്റിംഗ് സേവ് ചെയ്തു',
    updatedSuccess: 'നിങ്ങളുടെ റേറ്റിംഗ് പുതുക്കി അയച്ചു.',
    editSubject: (from, to) => `റേറ്റിംഗ് മാറ്റം (${from} → ${to}/5)`,
    tapToEdit: 'മാറ്റാൻ നക്ഷത്രങ്ങളിൽ തൊടുക',
  },
};

type FeedbackCategory = 'suggestion' | 'bug' | 'praise' | 'other';
type DeliveryStatus = 'sent' | 'local';

interface SavedRating {
  stars: number;
  comment: string;
  updatedAt: number;
  appVersion: string;
  status: DeliveryStatus;
}

interface SavedFeedbackItem {
  id: string;
  category: FeedbackCategory;
  subject: string;
  message: string;
  stars: number;
  createdAt: number;
  appVersion: string;
  status: DeliveryStatus;
}

interface LocalFeedbackStore {
  rating: SavedRating | null;
  history: SavedFeedbackItem[];
}

interface ChallengeState {
  token: string;
  question: string;
  loading: boolean;
  failed: boolean;
}

const STORAGE_KEY = 'quran-mastery-local-feedback-v1';

const CATEGORY_KEYS: { value: FeedbackCategory; key: TranslationKey }[] = [
  { value: 'suggestion', key: 'feedback.cat.suggestion' },
  { value: 'bug', key: 'feedback.cat.bug' },
  { value: 'praise', key: 'feedback.cat.praise' },
  { value: 'other', key: 'feedback.cat.other' },
];

const SIMPLE_EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
const URL_REGEX = /(?:https?:\/\/|www\.)\S+/gi;

function countUrls(value: string): number {
  const matches = value.match(URL_REGEX);
  return matches ? matches.length : 0;
}

function loadLocalStore(): LocalFeedbackStore {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { rating: null, history: [] };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { rating: null, history: [] };
    const parsed = JSON.parse(raw) as Partial<LocalFeedbackStore>;
    return {
      rating:
        parsed.rating &&
        typeof parsed.rating.stars === 'number' &&
        parsed.rating.stars >= 1 &&
        parsed.rating.stars <= 5
          ? {
              stars: Math.round(parsed.rating.stars),
              comment: typeof parsed.rating.comment === 'string' ? parsed.rating.comment : '',
              updatedAt:
                typeof parsed.rating.updatedAt === 'number'
                  ? parsed.rating.updatedAt
                  : Date.now(),
              appVersion:
                typeof parsed.rating.appVersion === 'string'
                  ? parsed.rating.appVersion
                  : APP_INFO.version,
              status: parsed.rating.status === 'sent' ? 'sent' : 'local',
            }
          : null,
      history: Array.isArray(parsed.history)
        ? parsed.history
            .filter(
              (item): item is SavedFeedbackItem =>
                Boolean(item) &&
                typeof item.id === 'string' &&
                typeof item.subject === 'string' &&
                typeof item.message === 'string'
            )
            .map((item): SavedFeedbackItem => ({
              ...item,
              status: (item.status === 'sent' ? 'sent' : 'local') as DeliveryStatus,
            }))
            .slice(0, 30)
        : [],
    };
  } catch {
    return { rating: null, history: [] };
  }
}

function saveLocalStore(store: LocalFeedbackStore): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function formatDateShort(ms: number): string {
  try {
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return '';
  }
}

interface SubmitApiResult {
  ok: boolean;
  code?: string;
}

async function fetchFeedbackChallenge(
  retries = 1
): Promise<{ token: string; question: string } | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch('/api/feedback/challenge', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
          'X-Requested-With': 'fetch-feedback',
        },
      });
      if (!response.ok) {
        if (attempt < retries) {
          await new Promise((r) => window.setTimeout(r, 800));
          continue;
        }
        return null;
      }
      const data = (await response.json()) as {
        ok?: boolean;
        token?: string;
        question?: string;
      };
      if (!data.ok || typeof data.token !== 'string' || typeof data.question !== 'string') {
        if (attempt < retries) {
          await new Promise((r) => window.setTimeout(r, 800));
          continue;
        }
        return null;
      }
      return { token: data.token, question: data.question };
    } catch {
      if (attempt < retries) {
        await new Promise((r) => window.setTimeout(r, 800));
        continue;
      }
      return null;
    }
  }
  return null;
}

async function postFeedbackToServer(payload: {
  kind: 'rating' | 'message';
  stars: number;
  category: FeedbackCategory;
  subject: string;
  message: string;
  replyTo?: string;
  lang: string;
  appVersion: string;
  website: string;
  challengeToken: string;
  challengeAnswer: string;
}): Promise<SubmitApiResult> {
  const response = await fetch('/api/feedback', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'fetch-feedback',
    },
    body: JSON.stringify(payload),
  });
  let data: SubmitApiResult = { ok: false };
  try {
    data = (await response.json()) as SubmitApiResult;
  } catch {
    data = { ok: false };
  }
  if (!response.ok) {
    return { ok: false, code: data.code || 'SEND_FAILED' };
  }
  return { ok: Boolean(data.ok) };
}

export interface RatingFeedbackSectionProps {
  isModal?: boolean;
  onClose?: () => void;
}

export function RatingFeedbackSection({
  isModal = false,
  onClose,
}: RatingFeedbackSectionProps = {}) {
  const { t, lang } = useI18n();
  const editCopy = RATING_EDIT_COPY[lang] ?? RATING_EDIT_COPY.ar;
  const [store, setStore] = useState<LocalFeedbackStore>(() => loadLocalStore());

  // Unified rating & messaging inputs (stars always reflect/edit existing rating)
  const [selectedStars, setSelectedStars] = useState<number>(store.rating?.stars ?? 0);
  const [hoveredStars, setHoveredStars] = useState<number>(0);
  const [category, setCategory] = useState<FeedbackCategory>('suggestion');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [replyToEmail, setReplyToEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [challenge, setChallenge] = useState<ChallengeState>({
    token: '',
    question: '',
    loading: true,
    failed: false,
  });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err' | 'warn'; text: string } | null>(null);

  const loadChallenge = useCallback(async () => {
    setChallenge((prev) => ({ ...prev, loading: true, failed: false }));
    setChallengeAnswer('');
    const result = await fetchFeedbackChallenge();
    if (result) {
      setChallenge({ token: result.token, question: result.question, loading: false, failed: false });
    } else {
      setChallenge({ token: '', question: '', loading: false, failed: true });
    }
  }, []);

  useEffect(() => {
    void loadChallenge();
  }, [loadChallenge]);

  useEffect(() => {
    saveLocalStore(store);
  }, [store]);

  const activeStar = hoveredStars || selectedStars;
  const starCaptionKey: TranslationKey | null =
    activeStar >= 1 && activeStar <= 5
      ? (`feedback.star.${activeStar}` as TranslationKey)
      : null;

  const hasSavedRating = Boolean(store.rating && store.rating.stars >= 1 && store.rating.stars <= 5);
  const previousStars = store.rating?.stars ?? 0;
  const isEditingExistingRating = hasSavedRating && selectedStars >= 1 && selectedStars !== previousStars;
  const isRatingUnchangedAndSent =
    hasSavedRating &&
    store.rating?.status === 'sent' &&
    selectedStars === previousStars &&
    message.trim().length === 0;

  const mapServerErrorText = (code?: string): string => {
    switch (code) {
      case 'MAIL_NOT_CONFIGURED':
        return t('feedback.mailNotConfigured');
      case 'RATE_LIMITED':
        return t('feedback.rateLimited');
      case 'COOLDOWN_ACTIVE':
        return t('feedback.cooldownErr');
      case 'GLOBAL_LIMIT':
        return t('feedback.globalLimitErr');
      case 'DUPLICATE_FEEDBACK':
        return t('feedback.duplicateErr');
      case 'TOO_MANY_LINKS':
        return t('feedback.tooManyLinksErr');
      case 'TOO_FAST':
        return t('feedback.tooFastErr');
      case 'WRONG_CHALLENGE_ANSWER':
        return t('feedback.captchaWrongErr');
      case 'CHALLENGE_EXPIRED':
      case 'INVALID_CHALLENGE':
        return t('feedback.captchaExpiredErr');
      case 'FORBIDDEN_ORIGIN':
      case 'INVALID_CONTENT_TYPE':
      case 'PAYLOAD_TOO_LARGE':
      case 'INVALID_PAYLOAD':
        return t('feedback.securityBlockedErr');
      case 'INVALID_REPLY_EMAIL':
        return t('feedback.invalidReplyEmail');
      case 'SUBJECT_TOO_SHORT':
        return t('feedback.subjectShortErr');
      case 'MESSAGE_TOO_SHORT':
        return t('feedback.messageShortErr');
      case 'INVALID_STARS':
        return t('feedback.selectStarsWarn');
      default:
        return t('feedback.sendError');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const hasStars = selectedStars >= 1 && selectedStars <= 5;
    const cleanSubRaw = subject.trim().slice(0, 120);
    const cleanMsg = message.trim().slice(0, 2000);
    const cleanReply = replyToEmail.trim();
    const hasMessage = cleanMsg.length > 0;
    const hasSubject = cleanSubRaw.length > 0;

    if (!hasStars && !hasMessage) {
      setNotice({
        type: 'err',
        text: hasSubject ? t('feedback.messageShortErr') : t('feedback.emptyUnifiedErr'),
      });
      return;
    }

    if (cleanReply && !SIMPLE_EMAIL_REGEX.test(cleanReply)) {
      setNotice({ type: 'err', text: t('feedback.invalidReplyEmail') });
      return;
    }

    if (hasMessage && cleanMsg.length < 5) {
      setNotice({ type: 'err', text: t('feedback.messageShortErr') });
      return;
    }

    if (hasMessage && hasSubject && cleanSubRaw.length < 2) {
      setNotice({ type: 'err', text: t('feedback.subjectShortErr') });
      return;
    }

    if (countUrls(cleanMsg) > 2 || countUrls(cleanSubRaw) > 1) {
      setNotice({ type: 'err', text: t('feedback.tooManyLinksErr') });
      return;
    }

    if (isRatingUnchangedAndSent) {
      return;
    }

    const kind: 'rating' | 'message' = hasMessage ? 'message' : 'rating';
    const effectiveSubject =
      kind === 'message'
        ? hasSubject
          ? cleanSubRaw
          : t(`feedback.cat.${category}` as TranslationKey)
        : isEditingExistingRating
          ? editCopy.editSubject(previousStars, selectedStars)
          : cleanSubRaw;
    const starsToSend = hasStars ? selectedStars : 0;
    const entryId = `fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const persistOutcome = (status: DeliveryStatus) => {
      const now = Date.now();
      setStore((prev) => {
        const nextRating: SavedRating | null = hasStars
          ? {
              stars: selectedStars,
              comment: hasMessage ? cleanMsg.slice(0, 500) : prev.rating?.comment ?? '',
              updatedAt: now,
              appVersion: APP_INFO.version,
              status,
            }
          : prev.rating;

        const nextHistory =
          kind === 'message'
            ? [
                {
                  id: entryId,
                  category,
                  subject: effectiveSubject,
                  message: cleanMsg,
                  stars: starsToSend,
                  createdAt: now,
                  appVersion: APP_INFO.version,
                  status,
                },
                ...prev.history,
              ].slice(0, 30)
            : prev.history;

        return {
          rating: nextRating,
          history: nextHistory,
        };
      });
    };

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setNotice({ type: 'err', text: t('feedback.offlineSavedLocal') });
      return;
    }

    if (!challenge.token && challenge.failed) {
      setNotice({ type: 'err', text: t('feedback.captchaLoadFailed') });
      void loadChallenge();
      return;
    }

    const cleanAnswer = challengeAnswer.trim();
    if (!challenge.token || !/^\d{1,3}$/.test(cleanAnswer)) {
      setNotice({ type: 'err', text: t('feedback.captchaRequiredErr') });
      if (!challenge.token) {
        void loadChallenge();
      }
      return;
    }

    setBusy(true);
    try {
      const res = await postFeedbackToServer({
        kind,
        stars: starsToSend,
        category,
        subject: effectiveSubject,
        message: cleanMsg,
        replyTo: cleanReply || undefined,
        lang,
        appVersion: APP_INFO.version,
        website: honeypot,
        challengeToken: challenge.token,
        challengeAnswer: cleanAnswer,
      });

      if (res.ok) {
        const wasEdit = kind === 'rating' && isEditingExistingRating;
        persistOutcome('sent');
        if (kind === 'message') {
          setSubject('');
          setMessage('');
          setReplyToEmail('');
          setNotice({ type: 'ok', text: t('feedback.msgSentSuccess') });
        } else {
          setNotice({
            type: 'ok',
            text: wasEdit ? editCopy.updatedSuccess : t('feedback.ratingSentSuccess'),
          });
        }
        void loadChallenge();
      } else {
        setNotice({
          type: 'err',
          text: mapServerErrorText(res.code),
        });
        if (res.code !== 'TOO_FAST') {
          void loadChallenge();
        }
      }
    } catch {
      setNotice({ type: 'err', text: t('feedback.sendError') });
      void loadChallenge();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setStore((prev) => ({
      ...prev,
      history: prev.history.filter((item) => item.id !== id),
    }));
  };

  const renderNoticeClass = (type: 'ok' | 'err' | 'warn') => {
    if (type === 'ok') {
      return 'bg-[#e6f1e3] text-[#28502e] border border-[#b7d3b0]';
    }
    if (type === 'warn') {
      return 'bg-[#f8f0dc] text-[#6d4f1c] border border-[#dfc896]';
    }
    return 'bg-[#faeaea] text-[#8d2a2a] border border-[#e3baba]';
  };

  return (
    <section
      id={isModal ? undefined : 'rating-feedback'}
      className={`bg-[#fffdf8] app-frame-gold rounded-2xl overflow-hidden ${isModal ? '' : 'scroll-mt-20'}`}
    >
      {/* Clean Compact Header */}
      <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-l from-[#f3efe3] to-[#faf7ee] border-b border-[#dfd9c8] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[#2c3828] min-w-0">
          <span
            className="relative inline-flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <MessageSquare className="w-5 h-5 text-[#354630]" strokeWidth={2} />
            <span className="absolute -top-1.5 -end-1.5 w-3.5 h-3.5 rounded-full bg-[#f5f0e3] inline-flex items-center justify-center">
              <Star className="w-2.5 h-2.5 text-[#9a6b12] fill-[#e6b94c]" strokeWidth={2} />
            </span>
          </span>
          <h2 className="text-base sm:text-lg font-bold truncate">{t('feedback.sectionTitle')}</h2>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            title={t('common.close')}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center bg-[#edeae0] border border-[#c8c2b0] text-[#2c3828] hover:bg-[#e1dcd0] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Hidden honeypot input for basic automated spam filtering */}
        <div className="sr-only" aria-hidden="true">
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {/* UNIFIED EDITABLE RATING + MESSAGING FORM */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Editable Star Rating Picker (always edits existing rating instead of creating a new one) */}
          <div className="rounded-xl bg-[#faf7ee] border border-[#e3dcc8] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-sm font-bold text-[#2c3828]">
                <Star className="w-4 h-4 text-[#b5811c] fill-[#e6b94c] shrink-0" />
                <span>{hasSavedRating ? editCopy.tapToEdit : t('feedback.pickStars')}</span>
              </label>
              {hasSavedRating && (
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-lg tabular-nums border ${
                    isEditingExistingRating
                      ? 'bg-[#fff4dc] border-[#dfb868] text-[#7a520e]'
                      : 'bg-[#fffdf8] border-[#d9d1bc] text-[#2c3828]'
                  }`}
                >
                  {isEditingExistingRating
                    ? editCopy.editBadge(previousStars, selectedStars)
                    : editCopy.currentBadge(previousStars)}
                </span>
              )}
            </div>
            <div
              className="flex flex-wrap items-center gap-2"
              onMouseLeave={() => setHoveredStars(0)}
            >
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= activeStar;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setSelectedStars(value);
                      if (notice?.type === 'ok') setNotice(null);
                    }}
                    onMouseEnter={() => setHoveredStars(value)}
                    aria-label={`${value} / 5`}
                    aria-pressed={selectedStars === value}
                    className="w-11 h-11 rounded-xl border border-[#ddd7c5] bg-[#fffdf8] hover:bg-[#f1ebda] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54]"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        active ? 'text-[#c28d26] fill-[#e6b94c]' : 'text-[#c5bfae]'
                      }`}
                    />
                  </button>
                );
              })}
              {starCaptionKey && (
                <span className="text-xs sm:text-sm font-semibold text-[#5a503b] px-1">
                  {t(starCaptionKey)}
                </span>
              )}
            </div>
          </div>

          {/* Message Category */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CATEGORY_KEYS.map((item) => {
              const selected = category === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setCategory(item.value)}
                  className={`min-h-[38px] px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#5b6b54] border-[#5b6b54] text-white'
                      : 'bg-[#faf7ee] border-[#d9d3c2] text-[#3a3f34] hover:bg-[#f0ebdc]'
                  }`}
                >
                  {t(item.key)}
                </button>
              );
            })}
          </div>

          {/* Subject (Optional) */}
          <input
            id="local-feedback-subject"
            type="text"
            aria-label={t('feedback.subjectLabel')}
            maxLength={120}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={t('feedback.subjectPh')}
            className="w-full h-10 rounded-xl border border-[#d6d0bf] bg-[#fffdf8] px-3.5 text-sm text-[#23281f] placeholder:text-[#8b8c7d] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]"
          />

          {/* Message / Comment Body */}
          <textarea
            id="local-feedback-body"
            aria-label={t('feedback.messageLabel')}
            rows={3}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t('feedback.messagePh')}
            className="w-full rounded-xl border border-[#d6d0bf] bg-[#fffdf8] px-3.5 py-2.5 text-sm text-[#23281f] placeholder:text-[#8b8c7d] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]"
          />

          {/* Optional Reply-To Email */}
          <div className="relative">
            <Mail
              className="w-4 h-4 text-[#7a6544] pointer-events-none absolute start-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="feedback-reply-email"
              type="email"
              aria-label={t('feedback.replyToLabel')}
              maxLength={160}
              dir="ltr"
              value={replyToEmail}
              onChange={(e) => setReplyToEmail(e.target.value)}
              placeholder={t('feedback.replyToPh')}
              className="w-full h-10 rounded-xl border border-[#d6d0bf] bg-[#fffdf8] ps-9 pe-3.5 text-sm text-[#23281f] placeholder:text-[#8b8c7d] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]"
            />
          </div>

          {/* Built-in Compact Anti-Bot Verification */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#f5f2e8] border border-[#dad3bf] p-2.5">
            <ShieldCheck className="w-4 h-4 text-[#4d6b45] shrink-0" aria-hidden="true" />
            {challenge.loading ? (
              <span className="text-xs text-[#66685b] px-1">
                {t('feedback.captchaLoading')}
              </span>
            ) : challenge.failed || !challenge.token ? (
              <button
                type="button"
                onClick={() => void loadChallenge()}
                className="text-xs font-semibold text-[#8d2a2a] underline underline-offset-2 px-1 cursor-pointer hover:text-[#6f1f1f]"
              >
                {t('feedback.captchaLoadFailed')}
              </button>
            ) : (
              <span className="inline-flex items-center px-3 h-9 rounded-lg bg-[#fffdf8] border border-[#d2cbb6] text-sm font-bold text-[#2c3828] tabular-nums">
                {t('feedback.captchaQuestion', { q: challenge.question })}
              </span>
            )}

            <input
              id="feedback-captcha-answer"
              type="text"
              aria-label={t('feedback.captchaLabel')}
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              dir="ltr"
              value={challengeAnswer}
              onChange={(e) => setChallengeAnswer(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
              placeholder={t('feedback.captchaPh')}
              disabled={challenge.loading || !challenge.token}
              className="w-20 h-9 rounded-lg border border-[#d6d0bf] bg-[#fffdf8] px-2.5 text-center text-sm font-bold text-[#23281f] placeholder:text-[#8b8c7d] focus:outline-none focus:ring-2 focus:ring-[#5b6b54] disabled:opacity-60 tabular-nums"
            />

            <button
              type="button"
              onClick={() => void loadChallenge()}
              disabled={challenge.loading}
              title={t('feedback.captchaRefresh')}
              aria-label={t('feedback.captchaRefresh')}
              className="w-9 h-9 rounded-lg border border-[#c8c2b0] bg-[#edeae0] hover:bg-[#e1dcd0] text-[#2c3828] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${challenge.loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {notice && (
            <div
              role="status"
              className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 ${renderNoticeClass(notice.type)}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {notice.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 shrink-0" />
                )}
                <span>{notice.text}</span>
              </div>
              {notice.type === 'ok' && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('common.close')}
                  className="h-7 px-2.5 rounded-lg bg-[#28502e] hover:bg-[#1e3e23] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t('common.close')}</span>
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || isRatingUnchangedAndSent}
            className="min-h-[42px] w-full sm:w-auto px-6 rounded-xl bg-[#5b6b54] hover:bg-[#495743] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>
              {busy
                ? t('feedback.sending')
                : isRatingUnchangedAndSent
                  ? editCopy.savedBtn
                  : isEditingExistingRating && message.trim().length === 0
                    ? editCopy.updateBtn
                    : t('feedback.unifiedSendBtn')}
            </span>
          </button>
        </form>

        {/* Local History (shown only when user has sent messages) */}
        {store.history.length > 0 && (
          <div className="pt-4 border-t border-[#e5dfd0] space-y-2.5">
            <h3 className="text-sm font-bold text-[#2c3828]">{t('feedback.historyTitle')}</h3>
            <div className="space-y-2">
              {store.history.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-[#dfd9c8] bg-[#faf7ee] p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <h4 className="text-sm font-bold text-[#2c3828]">{item.subject}</h4>
                      <p className="text-[11px] text-[#6a6c5f] flex flex-wrap items-center gap-2">
                        <span>{t(`feedback.cat.${item.category}` as TranslationKey)}</span>
                        {item.stars > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.stars}/5 ★</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatDateShort(item.createdAt)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                          item.status === 'sent'
                            ? 'bg-[#e3efe0] text-[#28502e] border-[#b7d3b0]'
                            : 'bg-[#f6ecd2] text-[#6c4f1d] border-[#dcc38e]'
                        }`}
                      >
                        {item.status === 'sent'
                          ? t('feedback.statusSent')
                          : t('feedback.statusLocal')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistoryItem(item.id)}
                        aria-label={t('feedback.deleteBtn')}
                        className="h-8 w-8 rounded-lg border border-[#e3c3c3] bg-[#faf0f0] hover:bg-[#f4e0e0] text-[#8d2a2a] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#4f5246] leading-relaxed whitespace-pre-wrap">
                    {item.message}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
