import type { LanguageCode } from '../i18n';

export type HomeStep = 'plans' | 'overview' | 'sessions' | 'session' | 'notes';

export interface HomeFlowCopy {
  stepPlans: string;
  stepOverview: string;
  stepSessions: string;
  stepSession: string;
  stepNotes: string;
  plansHeaderTitle: string;
  plansHeaderSub: string;
  createPlanBtn: string;
  choosePlanLabel: string;
  choosePlanPlaceholder: string;
  orLabel: string;
  openPlanBtn: string;
  continuePlanBtn: string;
  completedPlanBtn: string;
  activeBadge: string;
  plansCountOne: string;
  plansCountMany: string;
  noPlansTitle: string;
  noPlansSub: string;
  changePlanBtn: string;
  viewAllSessionsBtn: string;
  openSessionBtn: string;
  openNotesBtn: string;
  notesCardSub: string;
  prevSessionBtn: string;
  nextSessionBtn: string;
  goToNotesBtn: string;
  backToSessionsBtn: string;
  backToOverviewBtn: string;
  backToPlansBtn: string;
  nextDayBtn: string;
  editPlanShort: string;
  sharePdfShort: string;
  progressLine: string;
  dayShortLabel: string;
  listenStartHint: string;
  hintYesterday: string;
  hintTafsir: string;
  hintRecord: string;
  hintRepeat: string;
  hintFar: string;
  hintNearLink: string;
  hintComplete: string;
  disableHintsBtn: string;
  enableHintsBtn: string;
  hintsToggleTitle: string;
  hintsToggleDesc: string;
  hintsEnabledLabel: string;
  hintsDisabledLabel: string;
  dismissHintAria: string;
  searchSurahsPh: string;
  selectedSurahsCount: string;
  clearSelectionBtn: string;
  pickAtLeastOneSurah: string;
  earlySessionTitle: string;
  earlySessionMsg: string;
  earlySessionDismiss: string;
}

const COPY: Record<LanguageCode, HomeFlowCopy> = {
  ar: {
    stepPlans: 'الخطط',
    stepOverview: 'البداية',
    stepSessions: 'الفترات',
    stepSession: 'التنفيذ',
    stepNotes: 'الملاحظات',
    plansHeaderTitle: 'اختر خطتك أو أنشئ خطة جديدة',
    plansHeaderSub: 'اضغط على أي خطة للانتقال إلى شاشة البدء في وردها، أو أنشئ خطة مخصصة لك.',
    createPlanBtn: 'إنشاء خطة مخصصة',
    choosePlanLabel: 'اختر الخطة',
    choosePlanPlaceholder: 'اضغط لاختيار خطة…',
    orLabel: 'أو',
    openPlanBtn: 'بدء الخطة',
    continuePlanBtn: 'متابعة الخطة',
    completedPlanBtn: 'مكتملة — عرض الخطة',
    activeBadge: 'آخر خطة مفتوحة',
    plansCountOne: 'لديك خطة واحدة محفوظة',
    plansCountMany: 'لديك {n} خطط محفوظة',
    noPlansTitle: 'لا توجد خطط محفوظة بعد',
    noPlansSub: 'اضغط على زر «إنشاء خطة مخصصة» لتبدأ رحلتك في التثبيت والإتقان.',
    changePlanBtn: 'تغيير الخطة',
    viewAllSessionsBtn: 'عرض فترات اليوم',
    openSessionBtn: 'فتح الفترة',
    openNotesBtn: 'ملاحظات اليوم',
    notesCardSub: 'دوّن أي تنبيه أو آية تحتاج مراجعة إضافية.',
    prevSessionBtn: 'الفترة السابقة',
    nextSessionBtn: 'التالي',
    goToNotesBtn: 'ملاحظات اليوم',
    backToSessionsBtn: 'العودة إلى الفترات',
    backToOverviewBtn: 'ملخص الخطة',
    backToPlansBtn: 'العودة إلى الخطط',
    nextDayBtn: 'الانتقال إلى اليوم التالي',
    editPlanShort: 'تعديل الخطة',
    sharePdfShort: 'مشاركة PDF',
    progressLine: 'أنجزت {done} من {total} يوم · {percent}%',
    dayShortLabel: 'اليوم {day} · ص {range}',
    listenStartHint: 'ابدأ باستماع المقرر الجديد',
    hintYesterday: 'كرر حفظ الأمس واضغط على الزر لحساب عدد التكرارات',
    hintTafsir: 'اقرأ التفسير الآن',
    hintRecord: 'سجّل تلاوتك هنا',
    hintRepeat: 'ابدأ بتكرار المقرر واضغط على الزر لحساب التكرارات',
    hintFar: 'أتمّ المراجعة البعيدة',
    hintNearLink: 'أتمّ الربط القريب',
    hintComplete: 'اضغط لإتمام الجلسة',
    disableHintsBtn: 'تعطيل التلميحات',
    enableHintsBtn: 'تفعيل التلميحات',
    hintsToggleTitle: 'تلميحات الخطوات',
    hintsToggleDesc: 'إظهار إرشاد مضيء ويد تشير إلى الزر التالي في كل مرحلة.',
    hintsEnabledLabel: 'مفعّلة',
    hintsDisabledLabel: 'معطّلة',
    dismissHintAria: 'إخفاء التنبيه',
    searchSurahsPh: 'ابحث باسم السورة أو رقمها…',
    selectedSurahsCount: 'تم اختيار {n} سورة',
    clearSelectionBtn: 'مسح الكل',
    pickAtLeastOneSurah: 'اختر سورة واحدة على الأقل لبناء الخطة.',
    earlySessionTitle: 'موعد هذا المجلس لم يحن بعد',
    earlySessionMsg: 'الموعد المحدد الساعة {time}، ويمكنك البدء وإتمامه الآن إن رغبت.',
    earlySessionDismiss: 'حسناً',
  },
  en: {
    stepPlans: 'Plans',
    stepOverview: 'Start',
    stepSessions: 'Sessions',
    stepSession: 'Practice',
    stepNotes: 'Notes',
    plansHeaderTitle: 'Choose a plan or create a new one',
    plansHeaderSub: 'Tap any plan to open its start screen, or create a custom plan.',
    createPlanBtn: 'Create Custom Plan',
    choosePlanLabel: 'Choose plan',
    choosePlanPlaceholder: 'Tap to choose a plan…',
    orLabel: 'or',
    openPlanBtn: 'Start Plan',
    continuePlanBtn: 'Continue Plan',
    completedPlanBtn: 'Completed — Open',
    activeBadge: 'Last opened',
    plansCountOne: 'You have 1 saved plan',
    plansCountMany: 'You have {n} saved plans',
    noPlansTitle: 'No saved plans yet',
    noPlansSub: 'Tap "Create Custom Plan" to start your memorization journey.',
    changePlanBtn: 'Change Plan',
    viewAllSessionsBtn: 'View Today’s Sessions',
    openSessionBtn: 'Open Session',
    openNotesBtn: 'Day Notes',
    notesCardSub: 'Write down any verse or reminder to review later.',
    prevSessionBtn: 'Previous Session',
    nextSessionBtn: 'Next',
    goToNotesBtn: 'Day Notes',
    backToSessionsBtn: 'Back to Sessions',
    backToOverviewBtn: 'Plan Overview',
    backToPlansBtn: 'Back to Plans',
    nextDayBtn: 'Go to Next Day',
    editPlanShort: 'Edit Plan',
    sharePdfShort: 'Share PDF',
    progressLine: 'Completed {done} of {total} days · {percent}%',
    dayShortLabel: 'Day {day} · p. {range}',
    listenStartHint: 'Start by listening to the new portion',
    hintYesterday: 'Repeat yesterday’s memorization and tap the button to count repetitions',
    hintTafsir: 'Read the tafsir next',
    hintRecord: 'Record your recitation',
    hintRepeat: 'Start repeating the portion and tap the button to count repetitions',
    hintFar: 'Complete far revision',
    hintNearLink: 'Complete near link',
    hintComplete: 'Tap to finish session',
    disableHintsBtn: 'Disable hints',
    enableHintsBtn: 'Enable hints',
    hintsToggleTitle: 'Step hints',
    hintsToggleDesc: 'Show a glowing cue and hand icon guiding the next button in each step.',
    hintsEnabledLabel: 'Enabled',
    hintsDisabledLabel: 'Disabled',
    dismissHintAria: 'Dismiss hint',
    searchSurahsPh: 'Search by surah name or number…',
    selectedSurahsCount: '{n} surah(s) selected',
    clearSelectionBtn: 'Clear all',
    pickAtLeastOneSurah: 'Select at least one surah to build the plan.',
    earlySessionTitle: 'This session time has not arrived yet',
    earlySessionMsg: 'Scheduled for {time}. You can still proceed and complete it now.',
    earlySessionDismiss: 'Got it',
  },
  fr: {
    stepPlans: 'Plans',
    stepOverview: 'Début',
    stepSessions: 'Séances',
    stepSession: 'Pratique',
    stepNotes: 'Notes',
    plansHeaderTitle: 'Choisissez un plan ou créez-en un nouveau',
    plansHeaderSub: 'Touchez un plan pour ouvrir son écran de démarrage, ou créez un plan personnalisé.',
    createPlanBtn: 'Créer un plan personnalisé',
    choosePlanLabel: 'Choisir le plan',
    choosePlanPlaceholder: 'Touchez pour choisir un plan…',
    orLabel: 'ou',
    openPlanBtn: 'Commencer',
    continuePlanBtn: 'Continuer',
    completedPlanBtn: 'Terminé — Ouvrir',
    activeBadge: 'Dernier ouvert',
    plansCountOne: 'Vous avez 1 plan enregistré',
    plansCountMany: 'Vous avez {n} plans enregistrés',
    noPlansTitle: 'Aucun plan enregistré',
    noPlansSub: 'Appuyez sur « Créer un plan personnalisé » pour commencer.',
    changePlanBtn: 'Changer de plan',
    viewAllSessionsBtn: 'Voir les séances du jour',
    openSessionBtn: 'Ouvrir la séance',
    openNotesBtn: 'Notes du jour',
    notesCardSub: 'Notez tout verset ou rappel à revoir plus tard.',
    prevSessionBtn: 'Séance précédente',
    nextSessionBtn: 'Suivant',
    goToNotesBtn: 'Notes du jour',
    backToSessionsBtn: 'Retour aux séances',
    backToOverviewBtn: 'Résumé du plan',
    backToPlansBtn: 'Retour aux plans',
    nextDayBtn: 'Passer au jour suivant',
    editPlanShort: 'Modifier le plan',
    sharePdfShort: 'Partager PDF',
    progressLine: '{done} sur {total} jours terminés · {percent}%',
    dayShortLabel: 'Jour {day} · p. {range}',
    listenStartHint: 'Commencez par écouter le nouveau passage',
    hintYesterday: 'Répétez la mémorisation d’hier et touchez le bouton pour compter les répétitions',
    hintTafsir: 'Lisez le tafsir',
    hintRecord: 'Enregistrez votre lecture',
    hintRepeat: 'Commencez à répéter le passage et touchez le bouton pour compter les répétitions',
    hintFar: 'Terminez la révision',
    hintNearLink: 'Terminez la liaison',
    hintComplete: 'Terminer la séance',
    disableHintsBtn: 'Désactiver les indices',
    enableHintsBtn: 'Activer les indices',
    hintsToggleTitle: 'Indices des étapes',
    hintsToggleDesc: 'Afficher un repère lumineux et une main indiquant le bouton suivant.',
    hintsEnabledLabel: 'Activés',
    hintsDisabledLabel: 'Désactivés',
    dismissHintAria: 'Masquer l’indice',
    searchSurahsPh: 'Rechercher par nom ou numéro…',
    selectedSurahsCount: '{n} sourate(s) choisie(s)',
    clearSelectionBtn: 'Tout effacer',
    pickAtLeastOneSurah: 'Sélectionnez au moins une sourate pour créer le plan.',
    earlySessionTitle: 'L’heure de cette séance n’est pas encore arrivée',
    earlySessionMsg: 'Prévue à {time}. Vous pouvez tout de même la compléter maintenant.',
    earlySessionDismiss: 'Compris',
  },
  ur: {
    stepPlans: 'پلانز',
    stepOverview: 'آغاز',
    stepSessions: 'اوقات',
    stepSession: 'عمل',
    stepNotes: 'نوٹس',
    plansHeaderTitle: 'اپنا پلان منتخب کریں یا نیا پلان بنائیں',
    plansHeaderSub: 'کسی بھی پلان پر ٹیپ کریں تاکہ اس کی ابتدائی اسکرین کھلے، یا نیا پلان بنائیں۔',
    createPlanBtn: 'مخصوص پلان بنائیں',
    choosePlanLabel: 'پلان منتخب کریں',
    choosePlanPlaceholder: 'پلان منتخب کرنے کے لیے ٹیپ کریں…',
    orLabel: 'یا',
    openPlanBtn: 'پلان شروع کریں',
    continuePlanBtn: 'پلان جاری رکھیں',
    completedPlanBtn: 'مکمل — پلان کھولیں',
    activeBadge: 'آخری کھولا گیا',
    plansCountOne: 'آپ کا 1 محفوظ پلان ہے',
    plansCountMany: 'آپ کے {n} محفوظ پلانز ہیں',
    noPlansTitle: 'ابھی کوئی پلان محفوظ نہیں',
    noPlansSub: 'آغاز کے لیے «مخصوص پلان بنائیں» پر ٹیپ کریں۔',
    changePlanBtn: 'پلان تبدیل کریں',
    viewAllSessionsBtn: 'آج کے تمام اوقات دیکھیں',
    openSessionBtn: 'وقت کھولیں',
    openNotesBtn: 'آج کے نوٹس',
    notesCardSub: 'کسی بھی آیت یا اہم نکتے کو یہاں لکھیں۔',
    prevSessionBtn: 'پچھلا وقت',
    nextSessionBtn: 'اگلا',
    goToNotesBtn: 'آج کے نوٹس',
    backToSessionsBtn: 'اوقات پر واپس',
    backToOverviewBtn: 'پلان کا خلاصہ',
    backToPlansBtn: 'پلانز پر واپس',
    nextDayBtn: 'اگلے دن پر جائیں',
    editPlanShort: 'پلان ترمیم',
    sharePdfShort: 'PDF شیئر کریں',
    progressLine: '{total} میں سے {done} دن مکمل · {percent}%',
    dayShortLabel: 'دن {day} · ص {range}',
    listenStartHint: 'نئے مقررہ حصے کی سماعت سے شروع کریں',
    hintYesterday: 'کل کا سبق دہرائیں اور تعداد گننے کے لیے بٹن دبائیں',
    hintTafsir: 'اب تفسیر پڑھیں',
    hintRecord: 'اپنی تلاوت ریکارڈ کریں',
    hintRepeat: 'مقررہ حصہ دہرانا شروع کریں اور تکرار گننے کے لیے بٹن دبائیں',
    hintFar: 'بعید دہرائی مکمل کریں',
    hintNearLink: 'قریبی ربط مکمل کریں',
    hintComplete: 'وقت مکمل کریں',
    disableHintsBtn: 'تلمیحات بند کریں',
    enableHintsBtn: 'تلمیحات فعال کریں',
    hintsToggleTitle: 'مراحل کی تلمیحات',
    hintsToggleDesc: 'ہر مرحلے میں اگلے بٹن کی طرف روشن اشارہ اور ہاتھ دکھائیں۔',
    hintsEnabledLabel: 'فعال',
    hintsDisabledLabel: 'غیر فعال',
    dismissHintAria: 'اشارہ بند کریں',
    searchSurahsPh: 'سورہ کا نام یا نمبر تلاش کریں…',
    selectedSurahsCount: '{n} سورتیں منتخب',
    clearSelectionBtn: 'سب صاف کریں',
    pickAtLeastOneSurah: 'پلان بنانے کے لیے کم از کم ایک سورہ منتخب کریں۔',
    earlySessionTitle: 'اس مجلس کا وقت ابھی نہیں ہوا',
    earlySessionMsg: 'مقررہ وقت {time} ہے، آپ چاہیں تو ابھی اسے مکمل کر سکتے ہیں۔',
    earlySessionDismiss: 'ٹھیک ہے',
  },
  ml: {
    stepPlans: 'പ്ലാനുകൾ',
    stepOverview: 'തുടക്കം',
    stepSessions: 'സെഷനുകൾ',
    stepSession: 'പരിശീലനം',
    stepNotes: 'കുറിപ്പുകൾ',
    plansHeaderTitle: 'ഒരു പ്ലാൻ തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ പുതിയത് സൃഷ്ടിക്കുക',
    plansHeaderSub: 'തുടക്ക സ്ക്രീൻ തുറക്കാൻ ഏതെങ്കിലും പ്ലാനിൽ ടാപ്പ് ചെയ്യുക.',
    createPlanBtn: 'ഇഷ്ടാനുസൃത പ്ലാൻ സൃഷ്ടിക്കുക',
    choosePlanLabel: 'പ്ലാൻ തിരഞ്ഞെടുക്കുക',
    choosePlanPlaceholder: 'ഒരു പ്ലാൻ തിരഞ്ഞെടുക്കുക…',
    orLabel: 'അല്ലെങ്കിൽ',
    openPlanBtn: 'പ്ലാൻ തുടങ്ങുക',
    continuePlanBtn: 'തുടരുക',
    completedPlanBtn: 'പൂർത്തിയായി — തുറക്കുക',
    activeBadge: 'അവസാനം തുറന്നത്',
    plansCountOne: '1 പ്ലാൻ സേവ് ചെയ്തിട്ടുണ്ട്',
    plansCountMany: '{n} പ്ലാനുകൾ സേവ് ചെയ്തിട്ടുണ്ട്',
    noPlansTitle: 'സേവ് ചെയ്ത പ്ലാനുകളില്ല',
    noPlansSub: 'തുടങ്ങാൻ "ഇഷ്ടാനുസൃത പ്ലാൻ സൃഷ്ടിക്കുക" അമർത്തുക.',
    changePlanBtn: 'പ്ലാൻ മാറ്റുക',
    viewAllSessionsBtn: 'ഇന്നത്തെ സെഷനുകൾ കാണുക',
    openSessionBtn: 'സെഷൻ തുറക്കുക',
    openNotesBtn: 'ഇന്നത്തെ കുറിപ്പുകൾ',
    notesCardSub: 'പിന്നീട് കാണേണ്ട ആയത്തുകളോ ഓർമ്മപ്പെടുത്തലുകളോ എഴുതുക.',
    prevSessionBtn: 'മുൻ സെഷൻ',
    nextSessionBtn: 'അടുത്തത്',
    goToNotesBtn: 'ഇന്നത്തെ കുറിപ്പുകൾ',
    backToSessionsBtn: 'സെഷനുകളിലേക്ക് മടങ്ങുക',
    backToOverviewBtn: 'പ്ലാൻ സംഗ്രഹം',
    backToPlansBtn: 'പ്ലാനുകളിലേക്ക് മടങ്ങുക',
    nextDayBtn: 'അടുത്ത ദിവസത്തിലേക്ക്',
    editPlanShort: 'പ്ലാൻ മാറ്റുക',
    sharePdfShort: 'PDF പങ്കിടുക',
    progressLine: '{total} ദിവസങ്ങളിൽ {done} പൂർത്തിയായി · {percent}%',
    dayShortLabel: 'ദിവസം {day} · പേജ് {range}',
    listenStartHint: 'പുതിയ ഭാഗം കേട്ടുകൊണ്ട് തുടങ്ങുക',
    hintYesterday: 'ഇന്നലത്തെ ഭാഗം ആവർത്തിച്ച് എണ്ണം കണക്കാക്കാൻ ബട്ടൺ അമർത്തുക',
    hintTafsir: 'തഫ്സീർ വായിക്കുക',
    hintRecord: 'പാരായണം റെക്കോർഡ് ചെയ്യുക',
    hintRepeat: 'ഭാഗം ആവർത്തിച്ച് തുടങ്ങി എണ്ണം കണക്കാക്കാൻ ബട്ടൺ അമർത്തുക',
    hintFar: 'ദൂര ആവർത്തനം പൂർത്തിയാക്കുക',
    hintNearLink: 'സമീപ ബന്ധം പൂർത്തിയാക്കുക',
    hintComplete: 'സെഷൻ പൂർത്തിയാക്കുക',
    disableHintsBtn: 'സൂചനകൾ നിർത്തുക',
    enableHintsBtn: 'സൂചനകൾ സജീവമാക്കുക',
    hintsToggleTitle: 'ഘട്ടങ്ങളുടെ സൂചനകൾ',
    hintsToggleDesc: 'ഓരോ ഘട്ടത്തിലും അടുത്ത ബട്ടൺ കാണിക്കുന്ന വെളിച്ചവും കൈ അടയാളവും കാണിക്കുക.',
    hintsEnabledLabel: 'സജീവം',
    hintsDisabledLabel: 'നിർത്തിയത്',
    dismissHintAria: 'സൂചന മറയ്ക്കുക',
    searchSurahsPh: 'സൂറത്തിന്റെ പേരോ നമ്പറോ തിരയുക…',
    selectedSurahsCount: '{n} സൂറത്തുകൾ തിരഞ്ഞെടുത്തു',
    clearSelectionBtn: 'എല്ലാം മായ്ക്കുക',
    pickAtLeastOneSurah: 'പ്ലാൻ ഉണ്ടാക്കാൻ കുറഞ്ഞത് ഒരു സൂറത്തെങ്കിലും തിരഞ്ഞെടുക്കുക.',
    earlySessionTitle: 'ഈ സെഷന്റെ സമയം ഇതുവരെ ആയിട്ടില്ല',
    earlySessionMsg: 'നിശ്ചയിച്ച സമയം {time} ആണ്. വേണമെങ്കിൽ ഇപ്പോൾ തന്നെ ഇത് പൂർത്തിയാക്കാം.',
    earlySessionDismiss: 'ശരി',
  },
};

export function getHomeFlowCopy(lang: LanguageCode): HomeFlowCopy {
  return COPY[lang] ?? COPY.ar;
}

export function formatHomeText(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
