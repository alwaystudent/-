import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  CheckCircle2,
  Inbox,
  Lock,
  LogOut,
  Mail,
  MessageSquareLock,
  RefreshCw,
  Send,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { auth, googleProvider } from '../config/firebase';
import { useI18n, type TranslationKey } from '../i18n';
import {
  BLUEPRINT_LIMITS,
  deleteFeedbackAdmin,
  ensureConnectionProbe,
  getAllFeedbackForAdmin,
  getAllRatingsForAdmin,
  getMyFeedback,
  getMyRating,
  getRatingsSummary,
  isDeveloperUser,
  replyToFeedback,
  submitFeedback,
  submitRating,
  type AppRating,
  type FeedbackCategory,
  type FeedbackMessage,
  type FeedbackStatus,
  type RatingsSummary,
} from '../services/feedbackService';

type SectionTab = 'rate' | 'message' | 'inbox';
type InboxSubTab = 'messages' | 'ratings';

const CATEGORY_KEYS: { value: FeedbackCategory; key: TranslationKey }[] = [
  { value: 'suggestion', key: 'feedback.cat.suggestion' },
  { value: 'bug', key: 'feedback.cat.bug' },
  { value: 'praise', key: 'feedback.cat.praise' },
  { value: 'other', key: 'feedback.cat.other' },
];

const STATUS_KEYS: { value: FeedbackStatus; key: TranslationKey }[] = [
  { value: 'new', key: 'feedback.status.new' },
  { value: 'read', key: 'feedback.status.read' },
  { value: 'replied', key: 'feedback.status.replied' },
  { value: 'archived', key: 'feedback.status.archived' },
];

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

function getStatusBadgeClass(status: FeedbackStatus): string {
  switch (status) {
    case 'replied':
      return 'bg-[#e3efe0] text-[#28502e] border-[#b7d3b0]';
    case 'read':
      return 'bg-[#ebe8dc] text-[#4c4d3e] border-[#d2cdbd]';
    case 'archived':
      return 'bg-[#eceae3] text-[#6a6a5e] border-[#d7d3c6]';
    case 'new':
    default:
      return 'bg-[#f6ecd2] text-[#6c4f1d] border-[#dcc38e]';
  }
}

export function RatingFeedbackSection() {
  const { t, lang } = useI18n();

  const [tab, setTab] = useState<SectionTab>('rate');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Public summary
  const [summary, setSummary] = useState<RatingsSummary>({
    totalCount: 0,
    sumStars: 0,
    average: 0,
  });
  const [summaryLoaded, setSummaryLoaded] = useState(false);

  // Rating state
  const [selectedStars, setSelectedStars] = useState<number>(0);
  const [hoveredStars, setHoveredStars] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [hasExistingRating, setHasExistingRating] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingNotice, setRatingNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Feedback form state
  const [category, setCategory] = useState<FeedbackCategory>('suggestion');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [includeReplyEmail, setIncludeReplyEmail] = useState(false);
  const [msgBusy, setMsgBusy] = useState(false);
  const [msgNotice, setMsgNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [myMessages, setMyMessages] = useState<FeedbackMessage[]>([]);
  const [myMessagesLoading, setMyMessagesLoading] = useState(false);

  // Developer Inbox state
  const [inboxSub, setInboxSub] = useState<InboxSubTab>('messages');
  const [adminMessages, setAdminMessages] = useState<FeedbackMessage[]>([]);
  const [adminRatings, setAdminRatings] = useState<AppRating[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxNotice, setInboxNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, FeedbackStatus>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isDev = isDeveloperUser(user);

  const loadSummary = useCallback(async () => {
    try {
      const s = await getRatingsSummary();
      setSummary(s);
    } catch {
      // Quietly keep defaults if offline or uninitialized
    } finally {
      setSummaryLoaded(true);
    }
  }, []);

  const loadUserRecords = useCallback(async (u: User) => {
    setMyMessagesLoading(true);
    try {
      const [rating, msgs] = await Promise.all([
        getMyRating(u.uid).catch(() => null),
        getMyFeedback(u.uid).catch(() => [] as FeedbackMessage[]),
      ]);
      if (rating) {
        setSelectedStars(rating.stars);
        setComment(rating.comment);
        setHasExistingRating(true);
      } else {
        setSelectedStars(0);
        setComment('');
        setHasExistingRating(false);
      }
      setMyMessages(msgs);
    } finally {
      setMyMessagesLoading(false);
    }
  }, []);

  const loadAdminInbox = useCallback(async () => {
    setInboxLoading(true);
    setInboxNotice(null);
    try {
      const [msgs, ratings] = await Promise.all([
        getAllFeedbackForAdmin(),
        getAllRatingsForAdmin(),
      ]);
      setAdminMessages(msgs);
      setAdminRatings(ratings);
      const nextReplies: Record<string, string> = {};
      const nextStatuses: Record<string, FeedbackStatus> = {};
      for (const m of msgs) {
        nextReplies[m.id] = m.developerReply;
        nextStatuses[m.id] = m.status;
      }
      setReplyDrafts(nextReplies);
      setStatusDrafts(nextStatuses);
    } catch {
      setInboxNotice({ type: 'err', text: t('feedback.msgErr') });
    } finally {
      setInboxLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void ensureConnectionProbe();
    void loadSummary();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        void loadUserRecords(u);
      } else {
        setHasExistingRating(false);
        setMyMessages([]);
        setAdminMessages([]);
        setAdminRatings([]);
        setTab((prev) => (prev === 'inbox' ? 'rate' : prev));
      }
    });
    return () => unsub();
  }, [loadSummary, loadUserRecords]);

  useEffect(() => {
    if (tab === 'inbox' && isDev) {
      void loadAdminInbox();
    }
  }, [tab, isDev, loadAdminInbox]);

  const handleSignIn = async () => {
    setAuthError(null);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setAuthError(t('feedback.offlineErr'));
      return;
    }
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError(t('feedback.authPopupErr'));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setRatingNotice(null);
      setMsgNotice(null);
      setIncludeReplyEmail(false);
    } catch {
      // ignore
    }
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    setRatingNotice(null);
    if (selectedStars < 1 || selectedStars > 5) {
      setRatingNotice({ type: 'err', text: t('feedback.selectStarsWarn') });
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setRatingNotice({ type: 'err', text: t('feedback.offlineErr') });
      return;
    }
    setRatingBusy(true);
    try {
      const res = await submitRating({
        stars: selectedStars,
        comment,
        lang,
      });
      setSummary(res.summary);
      setHasExistingRating(true);
      setComment(res.rating.comment);
      setRatingNotice({ type: 'ok', text: t('feedback.ratingSaved') });
    } catch {
      setRatingNotice({ type: 'err', text: t('feedback.ratingErr') });
    } finally {
      setRatingBusy(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsgNotice(null);
    const trimmedSub = subject.trim();
    const trimmedMsg = message.trim();
    if (trimmedSub.length < BLUEPRINT_LIMITS.SUBJECT_MIN) {
      setMsgNotice({ type: 'err', text: t('feedback.subjectShortErr') });
      return;
    }
    if (trimmedMsg.length < BLUEPRINT_LIMITS.MESSAGE_MIN) {
      setMsgNotice({ type: 'err', text: t('feedback.messageShortErr') });
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setMsgNotice({ type: 'err', text: t('feedback.offlineErr') });
      return;
    }
    setMsgBusy(true);
    try {
      const created = await submitFeedback({
        category,
        subject: trimmedSub,
        message: trimmedMsg,
        includeReplyEmail,
        lang,
      });
      setMyMessages((prev) => [created, ...prev]);
      setSubject('');
      setMessage('');
      setIncludeReplyEmail(false);
      setMsgNotice({ type: 'ok', text: t('feedback.msgSent') });
    } catch {
      setMsgNotice({ type: 'err', text: t('feedback.msgErr') });
    } finally {
      setMsgBusy(false);
    }
  };

  const handleSaveReply = async (id: string) => {
    setSavingId(id);
    setInboxNotice(null);
    const reply = (replyDrafts[id] || '').trim();
    const chosenStatus = statusDrafts[id] || (reply ? 'replied' : 'read');
    const finalStatus: FeedbackStatus =
      reply && chosenStatus === 'new' ? 'replied' : chosenStatus;
    try {
      await replyToFeedback(id, {
        status: finalStatus,
        developerReply: reply,
      });
      setAdminMessages((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                status: finalStatus,
                developerReply: reply,
                updatedAtMs: Date.now(),
              }
            : m
        )
      );
      setStatusDrafts((prev) => ({ ...prev, [id]: finalStatus }));
      setInboxNotice({ type: 'ok', text: t('feedback.replySaved') });
    } catch {
      setInboxNotice({ type: 'err', text: t('feedback.msgErr') });
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteAdminMsg = async (id: string) => {
    setSavingId(id);
    setInboxNotice(null);
    try {
      await deleteFeedbackAdmin(id);
      setAdminMessages((prev) => prev.filter((m) => m.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setInboxNotice({ type: 'err', text: t('feedback.msgErr') });
    } finally {
      setSavingId(null);
    }
  };

  const activeStar = hoveredStars || selectedStars;
  const starCaptionKey: TranslationKey | null =
    activeStar >= 1 && activeStar <= 5
      ? (`feedback.star.${activeStar}` as TranslationKey)
      : null;

  const avgDisplay = summary.totalCount > 0 ? summary.average.toFixed(1) : '—';

  return (
    <section
      id="rating-feedback"
      className="bg-[#fffdf8] app-frame-gold rounded-2xl overflow-hidden scroll-mt-20"
    >
      {/* Header + Public Average Summary */}
      <div className="px-5 py-5 bg-gradient-to-l from-[#f3efe3] to-[#faf7ee] border-b border-[#dfd9c8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-[#2c3828]">
            <Star className="w-5 h-5 text-[#9a7d52] fill-[#e0b85c] shrink-0" />
            <h2 className="text-base sm:text-lg font-bold">{t('feedback.sectionTitle')}</h2>
          </div>
          <p className="text-xs sm:text-sm text-[#55574a] leading-relaxed">
            {t('feedback.sectionSub')}
          </p>
        </div>

        <div className="shrink-0 bg-[#fffdf8] border border-[#d9d1bc] rounded-xl px-4 py-2.5 text-center">
          <div className="flex items-center justify-center gap-1 mb-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => {
              const filled = summary.totalCount > 0 && n <= Math.round(summary.average);
              return (
                <Star
                  key={n}
                  className={`w-4 h-4 ${
                    filled ? 'text-[#c28d26] fill-[#e6b94c]' : 'text-[#ccc6b4]'
                  }`}
                />
              );
            })}
          </div>
          <p className="text-xs font-bold text-[#2c3828] tabular-nums">
            {summaryLoaded && summary.totalCount > 0
              ? t('feedback.avgSummary', { avg: avgDisplay, count: summary.totalCount })
              : t('feedback.noRatingsYet')}
          </p>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="px-5 pt-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e3d5]">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'rate'}
            onClick={() => setTab('rate')}
            className={`px-3.5 py-2.5 text-xs sm:text-sm font-bold inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              tab === 'rate'
                ? 'border-[#5b6b54] text-[#2c3828]'
                : 'border-transparent text-[#66685b] hover:text-[#2c3828]'
            }`}
          >
            <Star className="w-4 h-4 shrink-0" />
            <span>{t('feedback.tabRate')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'message'}
            onClick={() => setTab('message')}
            className={`px-3.5 py-2.5 text-xs sm:text-sm font-bold inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              tab === 'message'
                ? 'border-[#5b6b54] text-[#2c3828]'
                : 'border-transparent text-[#66685b] hover:text-[#2c3828]'
            }`}
          >
            <MessageSquareLock className="w-4 h-4 shrink-0" />
            <span>{t('feedback.tabMessage')}</span>
          </button>

          {isDev && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'inbox'}
              onClick={() => setTab('inbox')}
              className={`px-3.5 py-2.5 text-xs sm:text-sm font-bold inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                tab === 'inbox'
                  ? 'border-[#9a7d52] text-[#5f4820]'
                  : 'border-transparent text-[#6f5a33] hover:text-[#4e3b19]'
              }`}
            >
              <Inbox className="w-4 h-4 shrink-0" />
              <span>{t('feedback.tabInbox')}</span>
            </button>
          )}
        </div>

        {authReady && user && (
          <div className="flex items-center gap-2 pb-2 text-xs text-[#55574a]">
            <span className="truncate max-w-[200px]">
              {t('feedback.signedInAs', { email: user.email || '' })}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#d6d0bf] bg-[#f4f1e7] hover:bg-[#eae5d7] text-[#353a30] font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{t('feedback.signOutBtn')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-5 space-y-5">
        {/* Privacy Guarantee Strip */}
        <div className="flex items-start gap-2.5 rounded-xl bg-[#f1f5ee] border border-[#cad7c3] px-3.5 py-2.5 text-xs text-[#2d4228]">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#4d6b45]" />
          <span className="leading-relaxed">{t('feedback.privacyBadge')}</span>
        </div>

        {/* Auth Gate when signed out */}
        {!authReady ? (
          <div className="py-6 text-center text-sm text-[#66685b]">...</div>
        ) : !user ? (
          <div className="rounded-xl border border-[#e0dac9] bg-[#faf7ee] p-5 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-[#e8eee3] text-[#4b5e44] inline-flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-[#2c3828]">
              {t('feedback.signInTitle')}
            </h3>
            <p className="text-xs sm:text-sm text-[#55574a] max-w-xl mx-auto leading-relaxed">
              {t('feedback.signInDesc')}
            </p>
            {authError && (
              <p className="text-xs text-[#9b2c2c] font-semibold">{authError}</p>
            )}
            <div className="pt-1">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="min-h-[42px] px-5 rounded-xl bg-[#5b6b54] hover:bg-[#495743] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{signingIn ? t('feedback.signingIn') : t('feedback.signInBtn')}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* RATE TAB */}
            {tab === 'rate' && (
              <form onSubmit={handleSubmitRating} className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-[#2c3828]">
                    {t('feedback.pickStars')}
                  </label>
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
                          onClick={() => setSelectedStars(value)}
                          onMouseEnter={() => setHoveredStars(value)}
                          aria-label={`${value} / 5`}
                          aria-pressed={selectedStars === value}
                          className="w-11 h-11 rounded-xl border border-[#ddd7c5] bg-[#faf7ee] hover:bg-[#f1ebda] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54]"
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              active
                                ? 'text-[#c28d26] fill-[#e6b94c]'
                                : 'text-[#c5bfae]'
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

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="app-rating-comment"
                      className="text-xs sm:text-sm font-bold text-[#2c3828]"
                    >
                      {t('feedback.commentLabel')}
                    </label>
                    <span className="text-[11px] text-[#6d6f62] tabular-nums">
                      {t('feedback.charsLeft', {
                        n: Math.max(0, BLUEPRINT_LIMITS.COMMENT_MAX - comment.length),
                      })}
                    </span>
                  </div>
                  <textarea
                    id="app-rating-comment"
                    rows={3}
                    maxLength={BLUEPRINT_LIMITS.COMMENT_MAX}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t('feedback.commentPh')}
                    className="w-full rounded-xl border border-[#d6d0bf] bg-[#fffdf8] px-3.5 py-2.5 text-sm text-[#23281f] placeholder:text-[#8b8c7d] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]"
                  />
                  <p className="text-[11px] text-[#616456]">
                    {t('feedback.ratingPrivacyNote')}
                  </p>
                </div>

                {ratingNotice && (
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2 ${
                      ratingNotice.type === 'ok'
                        ? 'bg-[#e6f1e3] text-[#28502e] border border-[#b7d3b0]'
                        : 'bg-[#faeaea] text-[#8d2a2a] border border-[#e3baba]'
                    }`}
                  >
                    {ratingNotice.type === 'ok' && (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{ratingNotice.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={ratingBusy}
                  className="min-h-[42px] px-5 rounded-xl bg-[#5b6b54] hover:bg-[#495743] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Star className="w-4 h-4 shrink-0" />
                  <span>
                    {ratingBusy
                      ? t('feedback.saving')
                      : hasExistingRating
                        ? t('feedback.updateRating')
                        : t('feedback.submitRating')}
                  </span>
                </button>
              </form>
            )}

            {/* PRIVATE MESSAGE TAB */}
            {tab === 'message' && (
              <div className="space-y-6">
                <form onSubmit={handleSubmitFeedback} className="space-y-4">
                  <p className="text-xs sm:text-sm text-[#55574a] leading-relaxed">
                    {t('feedback.msgIntro')}
                  </p>

                  <div className="space-y-1.5">
                    <span className="block text-xs sm:text-sm font-bold text-[#2c3828]">
                      {t('feedback.catLabel')}
                    </span>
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
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="feedback-subject"
                        className="text-xs sm:text-sm font-bold text-[#2c3828]"
                      >
                        {t('feedback.subjectLabel')}
                      </label>
                      <span className="text-[11px] text-[#6d6f62] tabular-nums">
                        {t('feedback.charsLeft', {
                          n: Math.max(0, BLUEPRINT_LIMITS.SUBJECT_MAX - subject.length),
                        })}
                      </span>
                    </div>
                    <input
                      id="feedback-subject"
                      type="text"
                      required
                      minLength={BLUEPRINT_LIMITS.SUBJECT_MIN}
                      maxLength={BLUEPRINT_LIMITS.SUBJECT_MAX}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={t('feedback.subjectPh')}
                      className="w-full h-10 rounded-xl border border-[#d6d0bf] bg-[#fffdf8] px-3.5 text-sm text-[#23281f] placeholder:text-[#8b8c7d] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="feedback-body"
                        className="text-xs sm:text-sm font-bold text-[#2c3828]"
                      >
                        {t('feedback.messageLabel')}
                      </label>
                      <span className="text-[11px] text-[#6d6f62] tabular-nums">
                        {t('feedback.charsLeft', {
                          n: Math.max(0, BLUEPRINT_LIMITS.MESSAGE_MAX - message.length),
                        })}
                      </span>
                    </div>
                    <textarea
                      id="feedback-body"
                      rows={4}
                      required
                      minLength={BLUEPRINT_LIMITS.MESSAGE_MIN}
                      maxLength={BLUEPRINT_LIMITS.MESSAGE_MAX}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t('feedback.messagePh')}
                      className="w-full rounded-xl border border-[#d6d0bf] bg-[#fffdf8] px-3.5 py-2.5 text-sm text-[#23281f] placeholder:text-[#8b8c7d] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]"
                    />
                  </div>

                  {user.email && (
                    <label className="flex items-start gap-2.5 rounded-xl bg-[#faf7ee] border border-[#dfd9c8] px-3.5 py-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeReplyEmail}
                        onChange={(e) => setIncludeReplyEmail(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[#5b6b54] shrink-0"
                      />
                      <span className="text-xs text-[#43463a] leading-relaxed flex items-center gap-1.5 flex-wrap">
                        <Mail className="w-3.5 h-3.5 text-[#7a6544] shrink-0" />
                        <span>
                          {t('feedback.includeEmailLabel', { email: user.email })}
                        </span>
                      </span>
                    </label>
                  )}

                  {msgNotice && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2 ${
                        msgNotice.type === 'ok'
                          ? 'bg-[#e6f1e3] text-[#28502e] border border-[#b7d3b0]'
                          : 'bg-[#faeaea] text-[#8d2a2a] border border-[#e3baba]'
                      }`}
                    >
                      {msgNotice.type === 'ok' && (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      )}
                      <span>{msgNotice.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={msgBusy}
                    className="min-h-[42px] px-5 rounded-xl bg-[#5b6b54] hover:bg-[#495743] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>{msgBusy ? t('feedback.sending') : t('feedback.sendBtn')}</span>
                  </button>
                </form>

                {/* Sender's Sent Messages & Replies */}
                <div className="pt-4 border-t border-[#e5dfd0] space-y-3">
                  <h3 className="text-sm font-bold text-[#2c3828]">
                    {t('feedback.myMessagesTitle')}
                  </h3>

                  {myMessagesLoading ? (
                    <p className="text-xs text-[#66685b]">...</p>
                  ) : myMessages.length === 0 ? (
                    <p className="text-xs text-[#66685b] rounded-xl bg-[#faf7ee] border border-[#e6e0d0] px-4 py-3">
                      {t('feedback.myMessagesEmpty')}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {myMessages.map((m) => (
                        <article
                          key={m.id}
                          className="rounded-xl border border-[#dfd9c8] bg-[#faf7ee] p-4 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-[#2c3828]">
                              {m.subject}
                            </h4>
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${getStatusBadgeClass(m.status)}`}
                              >
                                {t(`feedback.status.${m.status}` as TranslationKey)}
                              </span>
                              <span className="text-[11px] text-[#6d6f62] tabular-nums">
                                {formatDateShort(m.createdAtMs)}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-[#4f5246] leading-relaxed whitespace-pre-wrap">
                            {m.message}
                          </p>
                          {m.developerReply && (
                            <div className="mt-2 rounded-lg bg-[#eef3eb] border border-[#c7d6c0] p-3 space-y-1">
                              <p className="text-[11px] font-bold text-[#354f30]">
                                {t('feedback.devReplyLabel')}
                              </p>
                              <p className="text-xs text-[#263423] leading-relaxed whitespace-pre-wrap">
                                {m.developerReply}
                              </p>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DEVELOPER INBOX TAB (admin-only) */}
            {tab === 'inbox' && isDev && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm sm:text-base font-bold text-[#2c3828]">
                    {t('feedback.inboxTitle')}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInboxSub('messages')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        inboxSub === 'messages'
                          ? 'bg-[#5b6b54] border-[#5b6b54] text-white'
                          : 'bg-[#faf7ee] border-[#d9d3c2] text-[#3a3f34]'
                      }`}
                    >
                      {t('feedback.inboxMessagesTab', { n: adminMessages.length })}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInboxSub('ratings')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        inboxSub === 'ratings'
                          ? 'bg-[#5b6b54] border-[#5b6b54] text-white'
                          : 'bg-[#faf7ee] border-[#d9d3c2] text-[#3a3f34]'
                      }`}
                    >
                      {t('feedback.inboxRatingsTab', { n: adminRatings.length })}
                    </button>
                    <button
                      type="button"
                      onClick={() => void loadAdminInbox()}
                      disabled={inboxLoading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-[#d6d0bf] bg-[#f4f1e7] hover:bg-[#eae5d7] text-[#2c3828] cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${inboxLoading ? 'animate-spin' : ''}`}
                      />
                      <span>{t('feedback.inboxRefresh')}</span>
                    </button>
                  </div>
                </div>

                {inboxNotice && (
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                      inboxNotice.type === 'ok'
                        ? 'bg-[#e6f1e3] text-[#28502e] border border-[#b7d3b0]'
                        : 'bg-[#faeaea] text-[#8d2a2a] border border-[#e3baba]'
                    }`}
                  >
                    {inboxNotice.text}
                  </div>
                )}

                {inboxLoading ? (
                  <p className="text-xs text-[#66685b] py-4 text-center">...</p>
                ) : inboxSub === 'messages' ? (
                  adminMessages.length === 0 ? (
                    <p className="text-xs text-[#66685b] rounded-xl bg-[#faf7ee] border border-[#e6e0d0] px-4 py-4">
                      {t('feedback.inboxEmpty')}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {adminMessages.map((m) => (
                        <article
                          key={m.id}
                          className="rounded-xl border border-[#d8d1be] bg-[#faf7ee] p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5 min-w-0">
                              <h4 className="text-sm font-bold text-[#2c3828]">
                                {m.subject}
                              </h4>
                              <p className="text-[11px] text-[#6a6c5f] flex flex-wrap items-center gap-2">
                                <span>
                                  {t(`feedback.cat.${m.category}` as TranslationKey)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">v{m.appVersion}</span>
                                <span aria-hidden="true">·</span>
                                <span>{m.lang.toUpperCase()}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {formatDateShort(m.createdAtMs)}
                                </span>
                                {m.replyEmail && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <a
                                      href={`mailto:${m.replyEmail}`}
                                      className="text-[#4a6641] underline"
                                    >
                                      {m.replyEmail}
                                    </a>
                                  </>
                                )}
                              </p>
                            </div>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${getStatusBadgeClass(m.status)}`}
                            >
                              {t(`feedback.status.${m.status}` as TranslationKey)}
                            </span>
                          </div>

                          <p className="text-xs sm:text-sm text-[#393c32] leading-relaxed whitespace-pre-wrap bg-[#fffdf8] border border-[#e5e0d0] rounded-lg p-3">
                            {m.message}
                          </p>

                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              maxLength={BLUEPRINT_LIMITS.DEVELOPER_REPLY_MAX}
                              value={replyDrafts[m.id] ?? ''}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [m.id]: e.target.value,
                                }))
                              }
                              placeholder={t('feedback.replyPlaceholder')}
                              className="w-full rounded-lg border border-[#d6d0bf] bg-[#fffdf8] px-3 py-2 text-xs text-[#23281f] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]"
                            />

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  value={statusDrafts[m.id] ?? m.status}
                                  onChange={(e) =>
                                    setStatusDrafts((prev) => ({
                                      ...prev,
                                      [m.id]: e.target.value as FeedbackStatus,
                                    }))
                                  }
                                  className="h-8 rounded-lg border border-[#d6d0bf] bg-[#fffdf8] px-2.5 text-xs font-semibold text-[#2c3828]"
                                >
                                  {STATUS_KEYS.map((s) => (
                                    <option key={s.value} value={s.value}>
                                      {t(s.key)}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  disabled={savingId === m.id}
                                  onClick={() => void handleSaveReply(m.id)}
                                  className="h-8 px-3 rounded-lg bg-[#5b6b54] hover:bg-[#495743] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                                >
                                  {t('feedback.saveReply')}
                                </button>
                              </div>

                              {confirmDeleteId === m.id ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-semibold text-[#8d2a2a]">
                                    {t('feedback.confirmDeleteMsg')}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={savingId === m.id}
                                    onClick={() => void handleDeleteAdminMsg(m.id)}
                                    className="h-8 px-2.5 rounded-lg bg-[#a33131] text-white text-xs font-bold cursor-pointer"
                                  >
                                    {t('feedback.deleteBtn')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="h-8 px-2.5 rounded-lg border border-[#d6d0bf] bg-[#fffdf8] text-xs font-semibold text-[#3a3f34] cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(m.id)}
                                  className="h-8 px-2.5 rounded-lg border border-[#e3c3c3] bg-[#faf0f0] hover:bg-[#f4e0e0] text-[#8d2a2a] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t('feedback.deleteBtn')}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )
                ) : adminRatings.length === 0 ? (
                  <p className="text-xs text-[#66685b] rounded-xl bg-[#faf7ee] border border-[#e6e0d0] px-4 py-4">
                    {t('feedback.inboxRatingsEmpty')}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {adminRatings.map((r) => (
                      <article
                        key={r.userId}
                        className="rounded-xl border border-[#dfd9c8] bg-[#faf7ee] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5" aria-label={`${r.stars} / 5`}>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`w-4 h-4 ${
                                  n <= r.stars
                                    ? 'text-[#c28d26] fill-[#e6b94c]'
                                    : 'text-[#cfc9b8]'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] text-[#6a6c5f] tabular-nums">
                            v{r.appVersion} · {r.lang.toUpperCase()} · {formatDateShort(r.updatedAtMs)}
                          </span>
                        </div>
                        {r.comment && (
                          <p className="text-xs text-[#3f4236] leading-relaxed whitespace-pre-wrap">
                            {r.comment}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
