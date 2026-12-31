import React, { useEffect } from 'react';
import {
  FileText,
  Globe,
  HardDrive,
  Mail,
  Mic,
  Scale,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';
import { useI18n } from '../i18n';
import type { LanguageCode } from '../i18n/types';

export type LegalTab = 'privacy' | 'terms';

interface LegalSection {
  title: string;
  items: string[];
  icon: 'storage' | 'mic' | 'globe' | 'server' | 'mail' | 'shield' | 'scale' | 'file';
}

interface LegalCopy {
  privacyLabel: string;
  termsLabel: string;
  closeLabel: string;
  effectiveLabel: string;
  contactBtn: string;
  privacyIntro: string;
  termsIntro: string;
  privacySections: LegalSection[];
  termsSections: LegalSection[];
}

const EFFECTIVE_DATE = '2026-12-31';

const LEGAL_COPY: Record<LanguageCode, LegalCopy> = {
  ar: {
    privacyLabel: 'سياسة الخصوصية',
    termsLabel: 'شروط الاستخدام',
    closeLabel: 'إغلاق',
    effectiveLabel: `تاريخ آخر تحديث: ${EFFECTIVE_DATE}`,
    contactBtn: 'التواصل عبر نموذج الملاحظات',
    privacyIntro:
      'نحترم خصوصيتك ونلتزم بالشفافية الكاملة بشأن كيفية معالجة البيانات عند استخدام تطبيق خطة تثبيت وإتقان القرآن الكريم، بما يتوافق مع متطلبات وسياسات Google وVercel وممارسات حماية البيانات الحديثة.',
    termsIntro:
      'باستخدامك لهذا التطبيق فإنك توافق على هذه الشروط التنظيمية المصممة لحماية المستخدمين وضمان الاستخدام السليم للخدمة وللمحتوى القرآني والتعليمي، بما يتوافق مع سياسات الاستضافة والتقنيات المستخدمة (Google وVercel).',
    privacySections: [
      {
        title: '1. التخزين المحلي فقط (بدون حسابات أو قاعدة بيانات سحابية)',
        icon: 'storage',
        items: [
          'لا يطلب التطبيق إنشاء حساب أو تسجيل دخول ولا يخزن خططك أو ملاحظاتك أو سجل تقدمك على خوادم المطور.',
          'تُحفظ الخطط، أعداد التكرار، الملاحظات، نتائج الاختبارات، اللغة، حجم الخط، وحالة التلميحات محلياً على جهازك داخل المتصفح (localStorage)، أو مؤقتاً أثناء الجلسة فقط عند تفعيل وضع الجلسة.',
          'يمكنك تصدير نسخة احتياطية (JSON) أو استيرادها أو حذف جميع بياناتك نهائياً في أي وقت من الإعدادات أو من إعدادات المتصفح.',
        ],
      },
      {
        title: '2. الميكروفون والتسجيل المؤقت وتحليل التلاوة بالذكاء الاصطناعي',
        icon: 'mic',
        items: [
          'ميزة التسجيل داخل المجلس تعمل مؤقتاً في ذاكرة جهازك (RAM) فقط لتستمع إلى تلاوتك بنفسك، ولا تُرفع إلى خوادمنا وتُمسح تلقائياً عند الإغلاق أو إعادة التسجيل.',
          'عند استخدامك الاختياري لميزة «رصد أخطاء التلاوة بالذكاء الاصطناعي» والضغط على التحليل، يُرسل التسجيل الصوتي أو النص المسموع عبر اتصال مشفّر (HTTPS) إلى مسار الخادم الآمن ثم إلى خدمة Google Gemini API لغرض التفريغ والمقارنة مع النص القرآني فقط (دون تخزين دائم لدينا عبر خيار عدم الحفظ).',
          'لا نبيع التسجيلات الصوتية ولا نستخدمها للإعلانات أو لبناء ملفات تعريف سلوكية، ويُرجى الإشراف الأبوي عند استخدام الميكروفون أو الميزات الذكية من قبل الأطفال.',
        ],
      },
      {
        title: '3. خدمات Google وVercel والأطراف الثالثة',
        icon: 'server',
        items: [
          'تتم استضافة التطبيق وتشغيل مسارات الواجهة البرمجية الآمنة عبر منصة Vercel Inc.، وقد تعالج Vercel سجلات تقنية مؤقتة وقياسية (مثل عنوان IP، نوع المتصفح، ووقت الطلب) لأغراض الأمان والتشغيل والاستقرار وفق سياسة خصوصية Vercel.',
          'يستخدم التطبيق Google Fonts لعرض الخطوط العربية ومتعددة اللغات، وخدمة Google Gemini API فقط عند طلب التحليل الاختياري للتلاوة، وذلك وفق سياسة خصوصية Google وشروطها.',
          'لتحميل نصوص المصحف، بيانات الروايات، التلاوات الصوتية، والتفسير الصوتي، يتصل جهازك مباشرة بمزودي محتوى قرآني عامين (مثل api.alquran.cloud وmp3quran.net وquran.ksu.edu.sa وfiles.quran.app)، وتُحفظ نسخ مؤقتة محلياً للقراءة دون إنترنت.',
        ],
      },
      {
        title: '4. ملفات الذاكرة المؤقتة والتحديثات التلقائية والإعلانات',
        icon: 'globe',
        items: [
          'لا يحتوي التطبيق على إعلانات أو ملفات تتبع إعلاني أو تحليلات سلوكية من طرف ثالث.',
          'يُستخدم التخزين المؤقت للتطبيق (Service Worker وCache API) حصرياً للعمل دون إنترنت، حفظ الخطوط والصفحات، وتطبيق التحديثات التلقائية عند توفر إصدار جديد.',
        ],
      },
      {
        title: '5. نموذج التقييم والمراسلة الاختياري وحقوقك',
        icon: 'mail',
        items: [
          'عند إرسال تقييم أو رسالة اختيارياً، تُرسل بيانات الرسالة، اللغة، رقم الإصدار، وبريد الرد (إن أدخلته طوعاً) عبر بريد إلكتروني مشفّر إلى المطور ولا تُخزن في قاعدة بيانات.',
          'لحماية الخدمة من الرسائل المزعجة، يُجرى تجزئة (Hash) مؤقتة لعنوان IP في الذاكرة لتطبيق حد الطلبات والتحقق البشري دون حفظ دائم أو تتبع.',
          'وفق القوانين المعمول بها (بما فيها GDPR وCCPA)، يمكنك الوصول إلى بياناتك المحلية أو تصديرها أو حذفها فوراً من الإعدادات، أو مراسلتنا لطلب حذف أي بريد تواصل أرسلته طوعاً.',
        ],
      },
    ],
    termsSections: [
      {
        title: '1. القبول والاستخدام المشروع',
        icon: 'scale',
        items: [
          'هذا التطبيق أداة تعليمية وتنظيمية مجانية لحفظ ومراجعة القرآن الكريم؛ وباستخدامك له فإنك تلتزم باستخدامه بصورة مشروعة ومحترمة.',
          'يُحظر إساءة استخدام مسارات الخادم أو إرسال رسائل مزعجة أو محاولة تجاوز حدود الحماية أو تعطيل الخدمة أو استخدامها لأنشطة مخالفة لقوانين الاستخدام المقبول لدى Vercel أو Google.',
        ],
      },
      {
        title: '2. المحتوى القرآني ودور التحليل الذكي',
        icon: 'file',
        items: [
          'تُجلب نصوص القرآن الكريم والتلاوات الصوتية والتفسير من مصادر ومزودين موثوقين ومتاحين للعامة، مع بذل الجهد لعرضها بدقة تامة.',
          'تُقدَّم ميزة رصد أخطاء التلاوة بالذكاء الاصطناعي كوسيلة مساعدة للتدريب والمراجعة فقط، وقد ترد فيها أحياناً فروق أو تقديرات غير دقيقة؛ لذا فهي لا تُغني أبداً عن العرض والمشافهة على معلم قرآن كريم مجاز.',
        ],
      },
      {
        title: '3. الملكية الفكرية',
        icon: 'shield',
        items: [
          'تظل جميع التلاوات الصوتية، كتب وملفات التفسير، والخطوط مملوكة لأصحاب الحقوق والمؤسسات المزودة لها.',
          'تصميم التطبيق وتنظيمه وبرمجياته محمية، ولا يجوز إعادة بيع التطبيق أو تقديمه كمنتج منسوب لك دون إذن.',
        ],
      },
      {
        title: '4. توفر الخدمة وإخلاء المسؤولية وتحديث الشروط',
        icon: 'server',
        items: [
          'يُقدَّم التطبيق «كما هو» دون ضمانات مطلقة بشأن عدم الانقطاع، إذ يعتمد توفر بعض الميزات على اتصالك بالإنترنت واستمرار مزودي الاستضافة والمحتوى (مثل Vercel وGoogle ومصادر التلاوة).',
          'نحتفظ بحق تحديث التطبيق أو هذه السياسة والشروط عند إضافة ميزات جديدة أو لتلبية المتطلبات القانونية والتقنية، ويُعد استمرار استخدامك بعد التحديث موافقة على النسخة المحدّثة.',
        ],
      },
    ],
  },
  en: {
    privacyLabel: 'Privacy Policy',
    termsLabel: 'Terms of Use',
    closeLabel: 'Close',
    effectiveLabel: `Last updated: ${EFFECTIVE_DATE}`,
    contactBtn: 'Contact via Feedback Form',
    privacyIntro:
      'We respect your privacy and are transparent about how data is handled in the Quran Memorization & Mastery app, aligned with Google and Vercel policies and modern data-protection standards.',
    termsIntro:
      'By using this app, you agree to these terms governing proper educational use of the service and Quranic content, in alignment with Google and Vercel acceptable-use policies.',
    privacySections: [
      {
        title: '1. Local-First Storage (No Accounts or Cloud Database)',
        icon: 'storage',
        items: [
          'The app requires no sign-up or login and does not store your plans, notes, or progress on developer servers.',
          'Plans, repetition counts, notes, exam history, language, font size, and hint settings stay locally in your browser (localStorage), or temporarily in sessionStorage when session-only mode is enabled.',
          'You can export a JSON backup, import it, or permanently erase all local data at any time from Settings or browser site controls.',
        ],
      },
      {
        title: '2. Microphone, Temporary Recording & Optional AI Analysis',
        icon: 'mic',
        items: [
          'The in-session practice recorder runs temporarily in device memory (RAM) for self-review only, is never uploaded to our servers, and is discarded when closed or re-recorded.',
          'When you voluntarily run the optional AI recitation check, your submitted recording or transcript is sent over HTTPS via our secure server route to the Google Gemini API solely to transcribe and compare it against the Quranic text (with non-persistent handling).',
          'We never sell audio or build ad profiles. Children should use microphone, AI, and feedback features with parental supervision.',
        ],
      },
      {
        title: '3. Google, Vercel & Third-Party Services',
        icon: 'server',
        items: [
          'Hosting and serverless API routes run on Vercel Inc., which may process standard transient network/security logs (such as IP address, browser type, and timestamps) under Vercel’s Privacy Policy.',
          'The app loads Google Fonts for Arabic and multilingual typography and uses Google Gemini API only for optional recitation analysis, subject to Google’s Privacy Policy and API terms.',
          'Quran text, Riwayah data, recitations, and audio Tafsir are fetched directly from public providers (e.g., api.alquran.cloud, mp3quran.net, quran.ksu.edu.sa, files.quran.app) and cached locally for offline reading.',
        ],
      },
      {
        title: '4. Offline Cache, Auto-Updates & No Ads',
        icon: 'globe',
        items: [
          'The app contains no advertising networks, cross-site tracking cookies, or behavioral analytics.',
          'Service Worker and Cache API storage are used strictly for offline support, fonts, and seamless automatic updates when a new build is released.',
        ],
      },
      {
        title: '5. Optional Feedback Form & Your Rights',
        icon: 'mail',
        items: [
          'Submitting a rating or message sends only your text, language, app version, and optional reply email via encrypted email delivery to the developer—with no database storage.',
          'For spam protection, the API temporarily hashes the caller IP in memory for rate limiting and human verification without permanent storage.',
          'Under GDPR, CCPA, and similar laws, you can access, export, or erase local data immediately in Settings, or reach out via the feedback form to request removal of any email message you voluntarily sent.',
        ],
      },
    ],
    termsSections: [
      {
        title: '1. Acceptance & Acceptable Use',
        icon: 'scale',
        items: [
          'This free educational app supports Quran memorization and review. By using it, you agree to use it lawfully and respectfully.',
          'Abusing API routes, sending spam, bypassing rate limits, scraping, or interfering with the service is prohibited under these terms and Vercel/Google acceptable-use policies.',
        ],
      },
      {
        title: '2. Quranic Content & AI Assistance Disclaimer',
        icon: 'file',
        items: [
          'Quran texts, recitations, and Tafsir are sourced from respected public providers. We strive for accuracy in presentation.',
          'AI recitation mistake detection is an assistive study tool only and may occasionally be imperfect. It never replaces recitation before a qualified human Quran teacher.',
        ],
      },
      {
        title: '3. Intellectual Property',
        icon: 'shield',
        items: [
          'All audio recitations, Tafsir resources, and fonts remain the property of their respective copyright holders and providers.',
          'The app interface and code may not be resold or misrepresented as your own without permission.',
        ],
      },
      {
        title: '4. Availability, Liability & Updates',
        icon: 'server',
        items: [
          'The app is provided "as is" without uninterrupted-availability guarantees, as some features rely on internet access and third-party services (Vercel, Google, and public Quran APIs).',
          'We may update the app, Privacy Policy, or Terms of Use to reflect new features or legal requirements. Continued use constitutes acceptance of updated terms.',
        ],
      },
    ],
  },
  fr: {
    privacyLabel: 'Politique de confidentialité',
    termsLabel: 'Conditions d’utilisation',
    closeLabel: 'Fermer',
    effectiveLabel: `Dernière mise à jour : ${EFFECTIVE_DATE}`,
    contactBtn: 'Contacter via le formulaire',
    privacyIntro:
      'Nous respectons votre vie privée et expliquons clairement le traitement des données dans l’application de mémorisation du Coran, conformément aux règles de Google et Vercel.',
    termsIntro:
      'En utilisant cette application, vous acceptez ces conditions d’utilisation éducative et respectueuse, conformes aux politiques de Google et Vercel.',
    privacySections: [
      {
        title: '1. Stockage local uniquement (sans compte ni base cloud)',
        icon: 'storage',
        items: [
          'Aucune inscription n’est requise et vos plans, notes et progrès ne sont pas stockés sur nos serveurs.',
          'Les données restent localement dans votre navigateur (localStorage) ou en mémoire de session (sessionStorage) si ce mode est choisi.',
          'Vous pouvez exporter (JSON), importer ou supprimer définitivement vos données depuis les Paramètres.',
        ],
      },
      {
        title: '2. Microphone, enregistrement temporaire et IA optionnelle',
        icon: 'mic',
        items: [
          'L’enregistrement de séance reste temporairement en mémoire RAM sur votre appareil pour votre écoute personnelle et n’est pas téléversé.',
          'L’analyse IA optionnelle transmet votre audio ou transcription via HTTPS vers Google Gemini API uniquement pour la comparaison coranique (sans stockage permanent chez nous).',
          'Aucun audio n’est vendu ni utilisé à des fins publicitaires.',
        ],
      },
      {
        title: '3. Services Google, Vercel et tiers',
        icon: 'server',
        items: [
          'L’hébergement et les fonctions serveur sont assurés par Vercel Inc., qui peut traiter des journaux techniques standards temporaires pour la sécurité.',
          'Google Fonts affiche les polices et Google Gemini API est utilisé uniquement pour l’analyse IA optionnelle, selon les politiques de Google.',
          'Les textes coraniques, récitations et Tafsir proviennent de fournisseurs publics (api.alquran.cloud, mp3quran.net, quran.ksu.edu.sa, files.quran.app).',
        ],
      },
      {
        title: '4. Cache hors ligne, mises à jour et absence de publicité',
        icon: 'globe',
        items: [
          'Aucune publicité, aucun cookie publicitaire ni traceur comportemental.',
          'Le Service Worker sert uniquement au mode hors ligne et aux mises à jour automatiques.',
        ],
      },
      {
        title: '5. Formulaire d’avis optionnel et vos droits',
        icon: 'mail',
        items: [
          'Les messages envoyés volontairement sont transmis par e-mail chiffré sans base de données. Un hachage IP temporaire en mémoire limite le spam.',
          'Conformément au RGPD/CCPA, vous pouvez gérer ou effacer vos données locales à tout moment.',
        ],
      },
    ],
    termsSections: [
      {
        title: '1. Utilisation acceptable',
        icon: 'scale',
        items: [
          'Application éducative gratuite dédiée à la mémorisation du Coran. Tout usage abusif, spam ou tentative de contournement des limites est interdit.',
        ],
      },
      {
        title: '2. Contenu coranique et limite de l’IA',
        icon: 'file',
        items: [
          'La détection IA des erreurs est un outil d’aide à l’apprentissage uniquement et ne remplace jamais un enseignant qualifié.',
        ],
      },
      {
        title: '3. Propriété intellectuelle',
        icon: 'shield',
        items: [
          'Les récitations, Tafsir et polices appartiennent à leurs titulaires respectifs.',
        ],
      },
      {
        title: '4. Disponibilité et mises à jour',
        icon: 'server',
        items: [
          'Le service est fourni « en l’état » selon la disponibilité des services tiers (Vercel, Google, API publiques). Ces conditions peuvent être mises à jour.',
        ],
      },
    ],
  },
  ur: {
    privacyLabel: 'رازداری کی پالیسی',
    termsLabel: 'استعمال کی شرائط',
    closeLabel: 'بند کریں',
    effectiveLabel: `آخری تازہ کاری: ${EFFECTIVE_DATE}`,
    contactBtn: 'رائے کے فارم کے ذریعے رابطہ',
    privacyIntro:
      'ہم آپ کی رازداری کا احترام کرتے ہیں اور Google اور Vercel کے قوانین و پالیسیوں کے مطابق ڈیٹا کے استعمال کی مکمل وضاحت پیش کرتے ہیں۔',
    termsIntro:
      'اس ایپ کے استعمال سے آپ ان تعلیمی اور حفاظتی شرائط سے اتفاق کرتے ہیں جو Google اور Vercel کی پالیسیوں سے ہم آہنگ ہیں۔',
    privacySections: [
      {
        title: '1. صرف مقامی محفوظگی (کوئی اکاؤنٹ یا کلاؤڈ ڈیٹا بیس نہیں)',
        icon: 'storage',
        items: [
          'ایپ میں اکاؤنٹ بنانے کی ضرورت نہیں اور آپ کے منصوبے، نوٹس یا پیشرفت ہمارے سرورز پر محفوظ نہیں ہوتے۔',
          'تمام ڈیٹا آپ کے براؤزر میں مقامی طور پر محفوظ رہتا ہے اور آپ کسی بھی وقت JSON بیک اپ لے یا ڈیٹا حذف کر سکتے ہیں۔',
        ],
      },
      {
        title: '2. مائیکروفون، عارضی ریکارڈنگ اور اختیاری AI تجزیہ',
        icon: 'mic',
        items: [
          'نشست کی ریکارڈنگ صرف آپ کے آلے کی عارضی میموری (RAM) میں رہتی ہے اور ہمارے سرور پر محفوظ نہیں ہوتی۔',
          'اختیاری AI تلاوت جانچ استعمال کرنے پر آڈیو یا متن محفوظ HTTPS کے ذریعے Google Gemini API کو صرف موازنہ کے لیے بھیجا جاتا ہے۔',
        ],
      },
      {
        title: '3. Google، Vercel اور دیگر خدمات',
        icon: 'server',
        items: [
          'ایپ کی میزبانی Vercel پر ہوتی ہے جو حفاظت کے لیے معیاری عارضی لاگز پراسیس کر سکتی ہے۔',
          'خطوط کے لیے Google Fonts اور اختیاری تجزیے کے لیے Google Gemini API استعمال ہوتی ہے۔ قرآن متن اور آڈیو عوامی ذرائع (api.alquran.cloud, mp3quran.net, quran.ksu.edu.sa, files.quran.app) سے آتے ہیں۔',
        ],
      },
      {
        title: '4. آف لائن کیش، خودکار اپڈیٹس اور اشتہارات کی عدم موجودگی',
        icon: 'globe',
        items: [
          'ایپ میں کوئی اشتہارات یا ٹریکنگ کوکیز نہیں ہیں۔ کیش صرف آف لائن استعمال اور خودکار اپڈیٹس کے لیے ہے۔',
        ],
      },
      {
        title: '5. اختیاری رابطہ فارم اور حقوق',
        icon: 'mail',
        items: [
          'بھیجی گئی رائے صرف محفوظ ای میل کے ذریعے موصول ہوتی ہے اور اسپام روکنے کے لیے IP کا عارضی ہیش استعمال ہوتا ہے۔',
        ],
      },
    ],
    termsSections: [
      {
        title: '1. جائز استعمال',
        icon: 'scale',
        items: [
          'یہ ایک مفت تعلیمی ایپ ہے۔ اسپام، غلط استعمال یا حفاظتی حدود توڑنے کی کوشش ممنوع ہے۔',
        ],
      },
      {
        title: '2. قرآنی متن اور AI کی وضاحت',
        icon: 'file',
        items: [
          'AI تجزیہ صرف معاون ذریعہ ہے اور کبھی بھی ماہر استاد یا قاری کا متبادل نہیں ہے۔',
        ],
      },
      {
        title: '3. ملکیتی حقوق',
        icon: 'shield',
        items: [
          'تلاوتیں، تفاسیر اور خطوط اپنے متعلقہ مالکان کی ملکیت رہتے ہیں۔',
        ],
      },
      {
        title: '4. دستیابی اور تبدیلیاں',
        icon: 'server',
        items: [
          'سروس «جیسی ہے» فراہم کی جاتی ہے اور یہ شرائط ضرورت کے مطابق اپڈیٹ کی جا سکتی ہیں۔',
        ],
      },
    ],
  },
  ml: {
    privacyLabel: 'സ്വകാര്യതാ നയം',
    termsLabel: 'ഉപയോഗ നിബന്ധനകൾ',
    closeLabel: 'അടയ്ക്കുക',
    effectiveLabel: `അവസാനം പുതുക്കിയത്: ${EFFECTIVE_DATE}`,
    contactBtn: 'ഫീഡ്‌ബാക്ക് ഫോം വഴി ബന്ധപ്പെടുക',
    privacyIntro:
      'Google, Vercel നയങ്ങളുമായി പൊരുത്തപ്പെട്ട്, ഈ ഖുർആൻ മനഃപാഠ ആപ്പ് ഡാറ്റ എങ്ങനെ കൈകാര്യം ചെയ്യുന്നു എന്നതിനെക്കുറിച്ച് ഞങ്ങൾ പൂർണ്ണ സുതാര്യത പാലിക്കുന്നു.',
    termsIntro:
      'ഈ ആപ്പ് ഉപയോഗിക്കുന്നതിലൂടെ Google, Vercel നയങ്ങളുമായി പൊരുത്തപ്പെടുന്ന ഈ ഉപയോഗ നിബന്ധനകൾ നിങ്ങൾ അംഗീകരിക്കുന്നു.',
    privacySections: [
      {
        title: '1. പ്രാദേശിക സംഭരണം മാത്രം (അക്കൗണ്ടുകളോ ക്ലൗഡ് ഡാറ്റാബേസോ ഇല്ല)',
        icon: 'storage',
        items: [
          'സൈൻ-അപ്പ് ആവശ്യമില്ല; നിങ്ങളുടെ പ്ലാനുകളും പുരോഗതിയും ഞങ്ങളുടെ സെർവറുകളിൽ സൂക്ഷിക്കുന്നില്ല.',
          'ഡാറ്റ നിങ്ങളുടെ ബ്രൗസറിൽ തന്നെ സൂക്ഷിക്കുന്നു; ക്രമീകരണങ്ങളിൽ നിന്ന് എപ്പോൾ വേണമെങ്കിലും JSON ബാക്കപ്പ് എടുക്കാനോ മായ്ക്കാനോ കഴിയും.',
        ],
      },
      {
        title: '2. മൈക്രോഫോണും ഐച്ഛിക AI വിശകലനവും',
        icon: 'mic',
        items: [
          'സെഷൻ റെക്കോർഡിംഗ് ഉപകരണത്തിലെ RAM-ൽ താൽക്കാലികമായി മാത്രം സൂക്ഷിക്കുന്നു.',
          'ഐച്ഛിക AI പാരായണ പരിശോധന ഉപയോഗിക്കുമ്പോൾ മാത്രം HTTPS വഴി Google Gemini API-ലേക്ക് താരതമ്യത്തിനായി അയയ്ക്കുന്നു.',
        ],
      },
      {
        title: '3. Google, Vercel, മൂന്നാം കക്ഷി സേവനങ്ങൾ',
        icon: 'server',
        items: [
          'ഹോസ്റ്റിംഗ് Vercel വഴിയാണ്; സുരക്ഷയ്ക്കായി താൽക്കാലിക സാങ്കേതിക ലോഗുകൾ പ്രോസസ്സ് ചെയ്യപ്പെട്ടേക്കാം.',
          'Google Fonts, ഐച്ഛികമായി Google Gemini API എന്നിവയും, പൊതു ഖുർആൻ API-കളും (api.alquran.cloud, mp3quran.net, quran.ksu.edu.sa, files.quran.app) ഉപയോഗിക്കുന്നു.',
        ],
      },
      {
        title: '4. ഓഫ്‌ലൈൻ കാഷും പരസ്യമില്ലായ്മയും',
        icon: 'globe',
        items: [
          'പരസ്യങ്ങളോ ട്രാക്കിംഗ് കുക്കികളോ ഇല്ല. Service Worker ഓഫ്‌ലൈൻ വായനയ്ക്കും ഓട്ടോമാറ്റിക് അപ്‌ഡേറ്റുകൾക്കും മാത്രമാണ്.',
        ],
      },
      {
        title: '5. ഫീഡ്‌ബാക്ക് ഫോമും നിങ്ങളുടെ അവകാശങ്ങളും',
        icon: 'mail',
        items: [
          'അയയ്ക്കുന്ന സന്ദേശങ്ങൾ ഡാറ്റാബേസ് ഇല്ലാതെ എൻക്രിപ്റ്റ് ചെയ്ത ഇമെയിൽ വഴിയാണ് എത്തുന്നത്; സ്പാം തടയാൻ IP ഹാഷ് താൽക്കാലികമായി ഉപയോഗിക്കുന്നു.',
        ],
      },
    ],
    termsSections: [
      {
        title: '1. സ്വീകാര്യമായ ഉപയോഗം',
        icon: 'scale',
        items: [
          'ഇത് സൗജന്യ വിദ്യാഭ്യാസ ആപ്പാണ്. ദുരുപയോഗം, സ്പാം, സുരക്ഷാ പരിധികൾ മറികടക്കൽ എന്നിവ നിരോധിച്ചിരിക്കുന്നു.',
        ],
      },
      {
        title: '2. ഖുർആൻ ഉള്ളടക്കവും AI അറിയിപ്പും',
        icon: 'file',
        items: [
          'AI പിശക് പരിശോധന ഒരു സഹായ ഉപകരണം മാത്രമാണ്; യോഗ്യതയുള്ള അധ്യാപകന് പകരമല്ല.',
        ],
      },
      {
        title: '3. ബൗദ്ധിക സ്വത്തവകാശം',
        icon: 'shield',
        items: [
          'പാരായണങ്ങൾ, തഫ്സീർ, ഫോണ്ടുകൾ എന്നിവ അതത് അവകാശികളുടെ ഉടമസ്ഥതയിലാണ്.',
        ],
      },
      {
        title: '4. ലഭ്യതയും മാറ്റങ്ങളും',
        icon: 'server',
        items: [
          'സേവനം "ഉള്ളതുപോലെ" നൽകുന്നു; നിബന്ധനകൾ ആവശ്യാനുസരണം പുതുക്കപ്പെടാം.',
        ],
      },
    ],
  },
};

export function getLegalLabels(lang: LanguageCode) {
  const c = LEGAL_COPY[lang] ?? LEGAL_COPY.ar;
  return {
    privacyLabel: c.privacyLabel,
    termsLabel: c.termsLabel,
  };
}

function renderSectionIcon(icon: LegalSection['icon']) {
  const cls = 'w-4 h-4 text-[#4f5e48] shrink-0';
  switch (icon) {
    case 'storage':
      return <HardDrive className={cls} />;
    case 'mic':
      return <Mic className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'server':
      return <Server className={cls} />;
    case 'mail':
      return <Mail className={cls} />;
    case 'scale':
      return <Scale className={cls} />;
    case 'file':
      return <FileText className={cls} />;
    default:
      return <ShieldCheck className={cls} />;
  }
}

interface LegalModalProps {
  open: boolean;
  initialTab: LegalTab;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
  onOpenFeedback?: () => void;
}

export function LegalModal({
  open,
  initialTab,
  onChangeTab,
  onClose,
  onOpenFeedback,
}: LegalModalProps) {
  const { lang, dir, t } = useI18n();
  const copy = LEGAL_COPY[lang] ?? LEGAL_COPY.ar;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sections = initialTab === 'privacy' ? copy.privacySections : copy.termsSections;
  const intro = initialTab === 'privacy' ? copy.privacyIntro : copy.termsIntro;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1f241c]/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={initialTab === 'privacy' ? copy.privacyLabel : copy.termsLabel}
      dir={dir}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl bg-[#fffdf8] border border-[#cfc6b0] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-l from-[#5b6b54] to-[#44503e] text-[#faf8f1] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold truncate">
              {t('app.fullName')}
            </h2>
            <p className="text-xs text-[#e0ddd1] tabular-nums mt-0.5">
              {copy.effectiveLabel} · v{APP_INFO.version}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-[#faf8f1] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-[#e5e0d1] bg-[#f8f5ec] shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#e7e2d3]">
            <button
              type="button"
              onClick={() => onChangeTab('privacy')}
              className={`h-9 px-3 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                initialTab === 'privacy'
                  ? 'bg-[#fffdf8] text-[#283324] shadow-xs'
                  : 'text-[#5b5a4e] hover:text-[#283324]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">{copy.privacyLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('terms')}
              className={`h-9 px-3 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                initialTab === 'terms'
                  ? 'bg-[#fffdf8] text-[#283324] shadow-xs'
                  : 'text-[#5b5a4e] hover:text-[#283324]'
              }`}
            >
              <Scale className="w-4 h-4 shrink-0" />
              <span className="truncate">{copy.termsLabel}</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 text-[#30332b]">
          <p className="text-sm text-[#4e5044] leading-relaxed bg-[#f5f1e6] border border-[#e2dbc8] rounded-xl p-3.5">
            {intro}
          </p>

          <div className="space-y-3">
            {sections.map((section) => (
              <section
                key={section.title}
                className="rounded-xl bg-[#faf8f2] border border-[#e5e0d1] p-4 space-y-2"
              >
                <div className="flex items-center gap-2">
                  {renderSectionIcon(section.icon)}
                  <h3 className="text-sm font-bold text-[#1f241c]">{section.title}</h3>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#4b4d41] leading-relaxed list-disc ps-5">
                  {section.items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#e5e0d1] bg-[#f8f5ec] flex flex-wrap items-center justify-between gap-2 shrink-0">
          {onOpenFeedback ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFeedback();
              }}
              className="h-9 px-3.5 rounded-lg bg-[#ede8da] border border-[#cfc6b0] text-[#3c4a36] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#e3dcc8] cursor-pointer transition-colors"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{copy.contactBtn}</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
          >
            {copy.closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
