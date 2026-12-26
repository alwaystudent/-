import { PLAN_DAYS } from '../data/planData';
import { buildCustomPlanDays, resolveScopeSummary } from '../data/quranIndex';
import type { DayPlan, SavedPlan, SessionKey } from '../types/plan';
import { formatPlanDate, getTodayISO } from './dateUtils';

export interface PlanPdfResult {
  status: 'shared' | 'downloaded';
  fileName: string;
  pageCount: number;
  message: string;
}

const A4_PX_WIDTH = 794;
const A4_PX_HEIGHT = 1123;
const FIRST_PAGE_ROWS = 10;
const OTHER_PAGE_ROWS = 16;
const NOTES_PER_PAGE = 14;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getActiveSessionKeys(plan: SavedPlan): SessionKey[] {
  const keys: SessionKey[] = [];
  if (plan.settings.sessions.fajr.enabled) keys.push('fajr');
  if (plan.settings.sessions.dhuhr.enabled) keys.push('dhuhr');
  if (plan.settings.sessions.isha.enabled) keys.push('isha');
  return keys.length > 0 ? keys : ['fajr'];
}

function getEffectivePlanDays(plan: SavedPlan): DayPlan[] {
  const baseList =
    plan.settings.scope.mode === 'default'
      ? PLAN_DAYS
      : buildCustomPlanDays(plan.settings.scope);

  return baseList.map((baseDay) => {
    const ov = plan.dayOverrides[baseDay.day];
    if (!ov) return baseDay;
    return {
      ...baseDay,
      pageRange: ov.pageRange ?? baseDay.pageRange,
      sessions: {
        fajr: { ...baseDay.sessions.fajr, ...(ov.sessions?.fajr ?? {}) },
        dhuhr: { ...baseDay.sessions.dhuhr, ...(ov.sessions?.dhuhr ?? {}) },
        isha: { ...baseDay.sessions.isha, ...(ov.sessions?.isha ?? {}) },
      },
    };
  });
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

function buildRowsHtml(
  days: DayPlan[],
  plan: SavedPlan,
  activeKeys: SessionKey[]
): string {
  return days
    .map((d, idx) => {
      const progress = plan.days[d.day];
      const completedCount = activeKeys.reduce(
        (acc, k) => acc + (progress?.completed[k] ? 1 : 0),
        0
      );
      const isAllDone = completedCount === activeKeys.length;
      const isPartial = completedCount > 0 && !isAllDone;
      const dateLabel = formatPlanDate(plan.startDate, d.day - 1);
      const rowBg = isAllDone
        ? '#eef1e8'
        : idx % 2 === 1
          ? '#faf3e8'
          : '#ffffff';

      const statusText = isAllDone
        ? 'مكتمل'
        : isPartial
          ? `${completedCount}/${activeKeys.length}`
          : '—';
      const statusColor = isAllDone
        ? '#5a3825'
        : isPartial
          ? '#8a5e2c'
          : '#7f6d5d';
      const statusBg = isAllDone
        ? '#e8d8c6'
        : isPartial
          ? '#f3e4c9'
          : '#efe3d3';

      const sessionCells = activeKeys
        .map((k) => {
          const done = Boolean(progress?.completed[k]);
          const mainText = truncateText(d.sessions[k].newText || '—', 58);
          const extraText =
            k === 'fajr' && d.sessions.fajr.yesterdayText && plan.settings.targets.yesterday > 0
              ? `مراجعة: ${truncateText(d.sessions.fajr.yesterdayText, 38)}`
              : k === 'dhuhr' && d.sessions.dhuhr.farText && plan.settings.targets.far > 0
                ? `بعيد: ${truncateText(d.sessions.dhuhr.farText, 38)}`
                : k === 'isha' &&
                    d.sessions.isha.nearLinkText &&
                    plan.settings.targets.nearLink > 0
                  ? `ربط: ${truncateText(d.sessions.isha.nearLinkText, 38)}`
                  : '';

          return `<td style="padding:7px 8px;border-bottom:1px solid #e1d0b7;vertical-align:top;font-size:10px;line-height:1.45;color:#2b1e16;">
            <div style="display:flex;align-items:flex-start;gap:4px;">
              <span style="display:inline-block;width:11px;height:11px;line-height:10px;text-align:center;border-radius:3px;font-size:8px;font-weight:700;flex-shrink:0;margin-top:2px;background:${done ? '#5a3825' : '#ffffff'};color:${done ? '#ffffff' : 'transparent'};border:1px solid ${done ? '#5a3825' : '#c6af91'};">&#10003;</span>
              <span style="font-weight:600;color:${done ? '#5a3825' : '#2b1e16'};">${escapeHtml(mainText)}</span>
            </div>
            ${
              extraText
                ? `<div style="margin-top:2px;padding-right:15px;font-size:8.5px;color:#634f40;">${escapeHtml(extraText)}</div>`
                : ''
            }
          </td>`;
        })
        .join('');

      return `<tr style="background:${rowBg};">
        <td style="padding:7px 8px;border-bottom:1px solid #e1d0b7;vertical-align:top;white-space:nowrap;width:78px;">
          <div style="font-size:10.5px;font-weight:700;color:#5a3825;">اليوم ${d.day}</div>
          ${
            dateLabel
              ? `<div style="font-size:8px;color:#705d4e;margin-top:2px;">${escapeHtml(dateLabel)}</div>`
              : ''
          }
        </td>
        <td style="padding:7px 6px;border-bottom:1px solid #e1d0b7;vertical-align:top;white-space:nowrap;font-size:10px;font-weight:600;color:#523e31;width:62px;text-align:center;">
          ${escapeHtml(d.pageRange)}
        </td>
        ${sessionCells}
        <td style="padding:7px 6px;border-bottom:1px solid #e1d0b7;vertical-align:middle;text-align:center;white-space:nowrap;width:58px;">
          <span style="display:inline-block;padding:2px 7px;border-radius:99px;font-size:8.5px;font-weight:700;background:${statusBg};color:${statusColor};">${escapeHtml(statusText)}</span>
        </td>
      </tr>`;
    })
    .join('');
}

function buildTableHtml(
  days: DayPlan[],
  plan: SavedPlan,
  activeKeys: SessionKey[]
): string {
  const headers = activeKeys
    .map(
      (k) =>
        `<th style="padding:8px 8px;text-align:right;font-size:10px;font-weight:700;color:#fcf7e8;border-bottom:2px solid #b8844c;">${escapeHtml(
          plan.settings.sessions[k].title
        )}</th>`
    )
    .join('');

  return `<table style="width:100%;border-collapse:collapse;table-layout:fixed;background:#ffffff;border:1px solid #d7c2a7;border-radius:8px;overflow:hidden;">
    <thead>
      <tr style="background:#5a3825;">
        <th style="padding:8px 8px;text-align:right;font-size:10px;font-weight:700;color:#fcf7e8;border-bottom:2px solid #b8844c;width:78px;">اليوم</th>
        <th style="padding:8px 6px;text-align:center;font-size:10px;font-weight:700;color:#fcf7e8;border-bottom:2px solid #b8844c;width:62px;">الصفحات</th>
        ${headers}
        <th style="padding:8px 6px;text-align:center;font-size:10px;font-weight:700;color:#fcf7e8;border-bottom:2px solid #b8844c;width:58px;">الحالة</th>
      </tr>
    </thead>
    <tbody>
      ${buildRowsHtml(days, plan, activeKeys)}
    </tbody>
  </table>`;
}

function buildReportHtml(plan: SavedPlan): { html: string; pageCount: number } {
  const scopeSummary = resolveScopeSummary(plan.settings.scope);
  const activeKeys = getActiveSessionKeys(plan);
  const days = getEffectivePlanDays(plan);
  const totalDays = days.length;
  const totalSessions = totalDays * activeKeys.length;

  let completedDays = 0;
  let completedSessions = 0;
  for (const d of days) {
    const p = plan.days[d.day];
    const c = activeKeys.reduce((acc, k) => acc + (p?.completed[k] ? 1 : 0), 0);
    completedSessions += c;
    if (c === activeKeys.length) completedDays += 1;
  }

  const planPercent =
    totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;
  const memorizedPages = Math.round(
    (completedSessions / Math.max(1, totalSessions)) * scopeSummary.totalPages
  );

  const notesList = days
    .filter((d) => (plan.days[d.day]?.note ?? '').trim().length > 0)
    .map((d) => ({
      day: d.day,
      pageRange: d.pageRange,
      note: plan.days[d.day].note.trim(),
    }));

  const title = plan.settings.customPlanTitle.trim() || scopeSummary.label;
  const owner = plan.settings.ownerName.trim();
  const generatedAt = new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const startFormatted = plan.startDate
    ? formatPlanDate(plan.startDate, 0) || plan.startDate
    : 'غير محدد';

  // Split days across A4 pages
  const dayChunks: DayPlan[][] = [];
  if (days.length <= FIRST_PAGE_ROWS) {
    dayChunks.push(days);
  } else {
    dayChunks.push(days.slice(0, FIRST_PAGE_ROWS));
    let cursor = FIRST_PAGE_ROWS;
    while (cursor < days.length) {
      dayChunks.push(days.slice(cursor, cursor + OTHER_PAGE_ROWS));
      cursor += OTHER_PAGE_ROWS;
    }
  }

  // Split notes if present
  const noteChunks: typeof notesList[] = [];
  for (let i = 0; i < notesList.length; i += NOTES_PER_PAGE) {
    noteChunks.push(notesList.slice(i, i + NOTES_PER_PAGE));
  }

  const totalPagesCount = dayChunks.length + noteChunks.length;
  const pageFooter = (pageNum: number) =>
    `<div style="margin-top:auto;padding-top:10px;border-top:1px solid #ddcab1;display:flex;align-items:center;justify-content:space-between;font-size:9px;color:#705d4e;">
      <span>خطة تثبيت وإتقان القرآن الكريم · ${escapeHtml(generatedAt)}</span>
      <span style="font-weight:700;color:#5a3825;">صفحة ${pageNum} من ${totalPagesCount}</span>
    </div>`;

  const miniHeader = (sectionTitle: string) =>
    `<div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;margin-bottom:14px;border-bottom:2px solid #b8844c;">
      <div>
        <div style="font-size:14px;font-weight:700;color:#5a3825;">${escapeHtml(title)}</div>
        <div style="font-size:9.5px;color:#634f40;margin-top:2px;">${escapeHtml(scopeSummary.label)}${owner ? ` · ${escapeHtml(owner)}` : ''}</div>
      </div>
      <div style="font-size:11px;font-weight:700;color:#8a5e2c;background:#f6ecd9;padding:4px 10px;border-radius:6px;border:1px solid #e2c89e;">${escapeHtml(sectionTitle)}</div>
    </div>`;

  const pagesHtml: string[] = [];

  // Page 1: Cover Header + KPIs + Distribution + First chunk of schedule
  const distText =
    plan.settings.scope.distributionMode === 'totalDays'
      ? `توزيع على ${totalDays} يوماً`
      : `${plan.settings.scope.pagesPerDay} صفحات / يوم`;

  const activeSessionNames = activeKeys
    .map((k) => plan.settings.sessions[k].title)
    .join(' · ');

  pagesHtml.push(`
    <div class="pdf-page" style="width:${A4_PX_WIDTH}px;height:${A4_PX_HEIGHT}px;padding:28px 30px;background:#fffbf4;box-sizing:border-box;display:flex;flex-direction:column;position:relative;overflow:hidden;">
      <!-- Emerald Hero Header -->
      <div style="background:linear-gradient(135deg,#5a3825 0%,#2f1c12 100%);color:#fcf7e8;border-radius:14px;padding:22px 26px;border-top:4px solid #d8b279;border-bottom:2px solid #b8844c;margin-bottom:16px;">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;">
          <div style="flex:1;min-width:0;">
            <div style="font-size:10px;font-weight:600;color:#e4c493;margin-bottom:5px;">خطة تثبيت وإتقان القرآن الكريم</div>
            <div style="font-size:21px;font-weight:700;line-height:1.35;color:#fcf7e8;">${escapeHtml(title)}</div>
            <div style="font-size:11.5px;color:#e8d8c6;margin-top:6px;">
              ${escapeHtml(scopeSummary.label)}
              ${owner ? ` &nbsp;·&nbsp; <strong style="color:#efd6a6;">باسم: ${escapeHtml(owner)}</strong>` : ''}
            </div>
          </div>
          <div style="text-align:center;background:rgba(255,255,255,0.1);border:1px solid rgba(227,195,120,0.45);border-radius:12px;padding:10px 16px;min-width:96px;">
            <div style="font-size:28px;font-weight:700;line-height:1.1;color:#efd6a6;">${planPercent}%</div>
            <div style="font-size:9.5px;color:#e8d8c6;margin-top:3px;">نسبة الإنجاز</div>
          </div>
        </div>
        <!-- Progress Bar -->
        <div style="margin-top:14px;height:8px;width:100%;background:rgba(255,255,255,0.16);border-radius:99px;overflow:hidden;">
          <div style="height:100%;width:${Math.max(2, planPercent)}%;background:#d8b279;border-radius:99px;"></div>
        </div>
      </div>

      <!-- KPI Strip -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px;">
        <div style="background:#f1e5d6;border-top:3px solid #5a3825;border-radius:10px;padding:10px 12px;text-align:center;">
          <div style="font-size:17px;font-weight:700;color:#5a3825;">${completedDays} / ${totalDays}</div>
          <div style="font-size:9.5px;color:#624e3f;margin-top:2px;">الأيام المكتملة</div>
        </div>
        <div style="background:#f1e5d6;border-top:3px solid #b8844c;border-radius:10px;padding:10px 12px;text-align:center;">
          <div style="font-size:17px;font-weight:700;color:#744b22;">${memorizedPages} / ${scopeSummary.totalPages}</div>
          <div style="font-size:9.5px;color:#624e3f;margin-top:2px;">الصفحات المثبتة</div>
        </div>
        <div style="background:#f1e5d6;border-top:3px solid #5a3825;border-radius:10px;padding:10px 12px;text-align:center;">
          <div style="font-size:17px;font-weight:700;color:#5a3825;">${completedSessions} / ${totalSessions}</div>
          <div style="font-size:9.5px;color:#624e3f;margin-top:2px;">المواعيد المنجزة</div>
        </div>
        <div style="background:#f1e5d6;border-top:3px solid #3f5d6b;border-radius:10px;padding:10px 12px;text-align:center;">
          <div style="font-size:17px;font-weight:700;color:#3f5d6b;">×${plan.settings.targets.repeat}</div>
          <div style="font-size:9.5px;color:#624e3f;margin-top:2px;">تكرار الجديد</div>
        </div>
      </div>

      <!-- Plan Metadata Summary -->
      <div style="background:#f9f1e5;border:1px solid #e1d0b7;border-radius:10px;padding:10px 14px;margin-bottom:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:9.5px;color:#423025;">
        <div><span style="color:#705d4e;">تاريخ البداية:</span> <strong>${escapeHtml(startFormatted)}</strong></div>
        <div><span style="color:#705d4e;">التوزيع:</span> <strong>${escapeHtml(distText)}</strong></div>
        <div><span style="color:#705d4e;">المواعيد:</span> <strong>${escapeHtml(activeSessionNames)}</strong></div>
      </div>

      <div style="font-size:12px;font-weight:700;color:#5a3825;margin-bottom:8px;">
        جدول الخطة اليومي (${days.length > FIRST_PAGE_ROWS ? `الأيام 1 – ${FIRST_PAGE_ROWS}` : `جميع الأيام: ${days.length}`})
      </div>

      ${buildTableHtml(dayChunks[0] ?? [], plan, activeKeys)}
      ${pageFooter(1)}
    </div>
  `);

  // Remaining schedule pages
  for (let i = 1; i < dayChunks.length; i++) {
    const chunk = dayChunks[i];
    const fromDay = chunk[0]?.day ?? 1;
    const toDay = chunk[chunk.length - 1]?.day ?? fromDay;
    pagesHtml.push(`
      <div class="pdf-page" style="width:${A4_PX_WIDTH}px;height:${A4_PX_HEIGHT}px;padding:28px 30px;background:#fffbf4;box-sizing:border-box;display:flex;flex-direction:column;position:relative;overflow:hidden;">
        ${miniHeader(`الأيام ${fromDay} – ${toDay}`)}
        ${buildTableHtml(chunk, plan, activeKeys)}
        ${pageFooter(i + 1)}
      </div>
    `);
  }

  // Notes pages (optional)
  noteChunks.forEach((chunk, idx) => {
    const pageNum = dayChunks.length + idx + 1;
    const itemsHtml = chunk
      .map(
        (n) => `<div style="background:#faf3e8;border-right:3px solid #b8844c;border-radius:8px;padding:10px 12px;margin-bottom:8px;">
          <div style="font-size:10px;font-weight:700;color:#5a3825;margin-bottom:3px;">اليوم ${n.day} · ص ${escapeHtml(n.pageRange)}</div>
          <div style="font-size:10px;line-height:1.6;color:#392920;white-space:pre-wrap;">${escapeHtml(n.note)}</div>
        </div>`
      )
      .join('');
    pagesHtml.push(`
      <div class="pdf-page" style="width:${A4_PX_WIDTH}px;height:${A4_PX_HEIGHT}px;padding:28px 30px;background:#fffbf4;box-sizing:border-box;display:flex;flex-direction:column;position:relative;overflow:hidden;">
        ${miniHeader(`ملاحظات وتأملات (${notesList.length})`)}
        <div>${itemsHtml}</div>
        ${pageFooter(pageNum)}
      </div>
    `);
  });

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      direction: rtl;
      background: #ffffff;
      color: #2b1e16;
      font-family: "IBM Plex Sans Arabic", "Amiri", Tahoma, Arial, sans-serif;
    }
  </style>
</head>
<body>
  ${pagesHtml.join('\n')}
</body>
</html>`;

  return { html, pageCount: totalPagesCount };
}

function makePdfFileName(plan: SavedPlan): string {
  const scope = resolveScopeSummary(plan.settings.scope);
  const rawTitle = (plan.settings.customPlanTitle.trim() || scope.label)
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 40);
  const datePart = getTodayISO();
  return `${rawTitle || 'quran-plan'}-${datePart}.pdf`;
}

async function waitForFonts(doc: Document): Promise<void> {
  try {
    await Promise.race([
      doc.fonts?.ready ?? Promise.resolve(),
      new Promise<void>((resolve) => window.setTimeout(resolve, 3000)),
    ]);
  } catch {
    // proceed with fallback fonts
  }
}

export async function generatePlanPdfFile(
  plan: SavedPlan,
  onProgress?: (current: number, total: number) => void
): Promise<{ file: File; blob: Blob; fileName: string; pageCount: number }> {
  const [{ jsPDF }, html2canvasModule] = await Promise.all([
    import('jspdf'),
    import('html2canvas'),
  ]);
  const html2canvas = html2canvasModule.default;

  const { html, pageCount } = buildReportHtml(plan);
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = `${A4_PX_WIDTH}px`;
  iframe.style.height = `${A4_PX_HEIGHT}px`;
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument;
    if (!iframeDoc) {
      throw new Error('تعذر تهيئة مستند الطباعة المؤقت.');
    }

    iframeDoc.open();
    iframeDoc.write(html);
    iframeDoc.close();

    await waitForFonts(iframeDoc);
    // Allow one frame for layout settling
    await new Promise<void>((resolve) => window.setTimeout(resolve, 120));

    const pageNodes = Array.from(iframeDoc.querySelectorAll<HTMLElement>('.pdf-page'));
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    for (let i = 0; i < pageNodes.length; i++) {
      onProgress?.(i + 1, pageNodes.length);
      const canvas = await html2canvas(pageNodes[i], {
        scale: 1.75,
        useCORS: true,
        backgroundColor: '#fffbf4',
        width: A4_PX_WIDTH,
        height: A4_PX_HEIGHT,
        windowWidth: A4_PX_WIDTH,
        windowHeight: A4_PX_HEIGHT,
        logging: false,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.9);
      if (i > 0) pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }

    const fileName = makePdfFileName(plan);
    const blob = pdf.output('blob');
    const file = new File([blob], fileName, { type: 'application/pdf' });

    return { file, blob, fileName, pageCount };
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportOrSharePlanPdf(
  plan: SavedPlan,
  mode: 'download' | 'share',
  onProgress?: (current: number, total: number) => void
): Promise<PlanPdfResult> {
  const { file, blob, fileName, pageCount } = await generatePlanPdfFile(plan, onProgress);
  const scope = resolveScopeSummary(plan.settings.scope);
  const displayTitle = plan.settings.customPlanTitle.trim() || scope.label;

  if (mode === 'share' && typeof navigator !== 'undefined' && navigator.share) {
    try {
      const canShareFiles =
        typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
      if (canShareFiles) {
        await navigator.share({
          title: displayTitle,
          text: `ملف PDF لخطة: ${displayTitle}`,
          files: [file],
        });
        return {
          status: 'shared',
          fileName,
          pageCount,
          message: `تمت مشاركة ملف PDF لخطة «${displayTitle}» بنجاح.`,
        };
      }
    } catch (err) {
      // User cancelled share sheet
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          status: 'shared',
          fileName,
          pageCount,
          message: 'تم إلغاء نافذة المشاركة.',
        };
      }
      // Fall through to direct download on unsupported environments
    }
  }

  triggerBlobDownload(blob, fileName);
  return {
    status: 'downloaded',
    fileName,
    pageCount,
    message:
      mode === 'share'
        ? `تم تنزيل ملف PDF (${pageCount} صفحات) — يمكنك إرساله مباشرة عبر واتساب أو تيليجرام.`
        : `تم تصدير ملف PDF للخطة بنجاح (${pageCount} صفحات).`,
  };
}
