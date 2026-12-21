import { formatMoney } from "./money";
/**
 * Server-side generator for the Monthly Report PDF.
 *
 * Mirrors the "Print / save as PDF" output of the Monthly History page:
 * just the report table and the budget trend graph — no navigation, no
 * buttons, no footer.
 */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type ReportRow = {
  month: string;
  budget: number;
  expenses: number;
  savings: number;
};

export type ReportDay = {
  label: string;
  total: number;
  items: { name: string; category: string; amount: number }[];
};

export type ReportCategory = {
  category: string;
  total: number;
  target?: number;
  subcategories: { name: string; total: number }[];
};


const MINT = rgb(0.204, 0.827, 0.6);
const INK = rgb(0.08, 0.09, 0.09);
const MUTED = rgb(0.45, 0.47, 0.47);
const LINE = rgb(0.85, 0.86, 0.86);

const money = (n: number) => formatMoney(n, "Rs ");

export async function buildMonthlyReportPdf(opts: {
  name: string;
  reportMonthLabel: string;
  rows: ReportRow[];
  days?: ReportDay[];
  categories?: ReportCategory[];
  sample?: boolean;
}): Promise<Uint8Array> {
  const { name, reportMonthLabel, rows, days = [], categories = [], sample = false } = opts;


  const pdf = await PDFDocument.create();
  pdf.setTitle(`Spendly - ${reportMonthLabel} report`);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const W = 595.28;
  const H = 841.89;
  const M = 56;

  // ---------- Page 1: summary + category totals ----------
  if (categories.length) {
    let sp = pdf.addPage([W, H]);
    let sy = H - M;
    sp.drawText("SPENDLY", { x: M, y: sy, size: 9, font: bold, color: MINT });
    sy -= 34;
    sp.drawText(`${reportMonthLabel} statement`, { x: M, y: sy, size: 24, font: bold, color: INK });
    sy -= 40;

    const total = categories.reduce((s, c) => s + c.total, 0);
    const highest = categories[0]!;
    const lowest = categories[categories.length - 1]!;
    const stats: [string, string][] = [
      ["TOTAL SPENT", money(total)],
      [`HIGHEST - ${highest.category.toUpperCase()}`, money(highest.total)],
      [`LOWEST - ${lowest.category.toUpperCase()}`, money(lowest.total)],
    ];
    const colW = (W - M * 2) / 3;
    stats.forEach(([label, value], i) => {
      const x = M + colW * i;
      sp.drawText(label.slice(0, 30), { x, y: sy, size: 7, font: bold, color: MUTED });
      sp.drawText(value, { x, y: sy - 20, size: 15, font: bold, color: i === 0 ? MINT : INK });
    });
    sy -= 54;
    sp.drawLine({ start: { x: M, y: sy }, end: { x: W - M, y: sy }, thickness: 0.7, color: LINE });
    sy -= 26;

    const catHeading = () => {
      sp.drawText("CATEGORY TOTALS", { x: M, y: sy, size: 8, font: bold, color: MUTED });
      sy -= 22;
    };
    catHeading();

    for (const c of categories) {
      if (sy - 40 < M) {
        sp = pdf.addPage([W, H]);
        sy = H - M;
        catHeading();
      }
      sp.drawText(c.category, { x: M, y: sy, size: 12, font: bold, color: INK });
      const ct = money(c.total);
      sp.drawText(ct, {
        x: W - M - bold.widthOfTextAtSize(ct, 12),
        y: sy,
        size: 12,
        font: bold,
        color: INK,
      });
      sy -= 8;
      sp.drawLine({ start: { x: M, y: sy }, end: { x: W - M, y: sy }, thickness: 0.5, color: LINE });
      sy -= 16;
      if (c.target && c.target > 0) {
        const remaining = c.target - c.total;
        sp.drawText(remaining >= 0 ? `Target ${money(c.target)} - ${money(remaining)} left` : `Over target by ${money(-remaining)}`, { x: M, y: sy, size: 8, font: sans, color: remaining >= 0 ? MUTED : rgb(0.78, 0.28, 0.28) });
        sy -= 15;
      }
      for (const s of c.subcategories) {
        if (sy - 18 < M) {
          sp = pdf.addPage([W, H]);
          sy = H - M;
          catHeading();
        }
        sp.drawText(s.name, { x: M + 16, y: sy, size: 9, font: sans, color: MUTED });
        const st = money(s.total);
        sp.drawText(st, {
          x: W - M - sans.widthOfTextAtSize(st, 9),
          y: sy,
          size: 9,
          font: sans,
          color: MUTED,
        });
        sy -= 15;
      }
      sy -= 12;
    }
  }

  // ---------- Page: report table ----------
  const page = pdf.addPage([W, H]);
  let y = H - M;


  page.drawText("SPENDLY", { x: M, y, size: 9, font: bold, color: MINT });
  y -= 34;
  page.drawText(`${reportMonthLabel} report`, { x: M, y, size: 24, font: bold, color: INK });
  y -= 18;
  page.drawText(name ? `Prepared for ${name}` : "Monthly budget report", {
    x: M,
    y,
    size: 10,
    font: sans,
    color: MUTED,
  });

  y -= 40;
  const cols = [M, M + 200, M + 300, M + 400];
  const headers = ["Month", "Budget", "Expenses", "Savings"];
  headers.forEach((h, i) => {
    page.drawText(h.toUpperCase(), {
      x: cols[i]!,
      y,
      size: 8,
      font: bold,
      color: MUTED,
    });
  });
  y -= 10;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.7, color: LINE });

  for (const r of rows) {
    y -= 26;
    page.drawText(r.month, { x: cols[0]!, y, size: 11, font: sans, color: INK });
    page.drawText(money(r.budget), { x: cols[1]!, y, size: 10, font: sans, color: INK });
    page.drawText(money(r.expenses), { x: cols[2]!, y, size: 10, font: sans, color: INK });
    page.drawText(money(r.savings), {
      x: cols[3]!,
      y,
      size: 10,
      font: sans,
      color: r.savings >= 0 ? MINT : rgb(0.78, 0.28, 0.28),
    });
    y -= 10;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.4, color: LINE });
  }

  const best = [...rows].sort((a, b) => b.savings - a.savings)[0];
  if (best) {
    y -= 44;
    page.drawText(`Best month: ${best.month} - saved ${money(best.savings)}`, {
      x: M,
      y,
      size: 12,
      font: sans,
      color: INK,
    });
  }

  // ---------- Page 2: daily overview ----------
  {
    let dp = pdf.addPage([W, H]);
    let dy = H - M;
    const heading = () => {
      dp.drawText("DAILY OVERVIEW", { x: M, y: dy, size: 9, font: bold, color: MUTED });
      dy -= 30;
      dp.drawText(`${reportMonthLabel} day by day`, {
        x: M,
        y: dy,
        size: 18,
        font: bold,
        color: INK,
      });
      dy -= 34;
    };
    heading();

    const need = (space: number) => {
      if (dy - space < M) {
        dp = pdf.addPage([W, H]);
        dy = H - M;
        heading();
      }
    };

    if (days.length === 0) {
      dp.drawText("No expenses recorded this month.", {
        x: M,
        y: dy,
        size: 11,
        font: sans,
        color: MUTED,
      });
    }

    for (const day of days) {
      need(46);
      dp.drawText(day.label, { x: M, y: dy, size: 11, font: bold, color: INK });
      const totalText = money(day.total);
      dp.drawText(totalText, {
        x: W - M - bold.widthOfTextAtSize(totalText, 11),
        y: dy,
        size: 11,
        font: bold,
        color: MINT,
      });
      dy -= 8;
      dp.drawLine({ start: { x: M, y: dy }, end: { x: W - M, y: dy }, thickness: 0.6, color: LINE });
      dy -= 16;

      for (const item of day.items) {
        need(20);
        dp.drawText(item.name, { x: M + 12, y: dy, size: 10, font: sans, color: INK });
        dp.drawText(item.category, {
          x: M + 220,
          y: dy,
          size: 9,
          font: sans,
          color: MUTED,
        });
        const amt = money(item.amount);
        dp.drawText(amt, {
          x: W - M - sans.widthOfTextAtSize(amt, 10),
          y: dy,
          size: 10,
          font: sans,
          color: INK,
        });
        dy -= 18;
      }
      dy -= 12;
    }
  }

  // ---------- Page 3: budget trend ----------
  const chart = pdf.addPage([W, H]);

  let cy = H - M;
  chart.drawText("BUDGET TREND", { x: M, y: cy, size: 9, font: bold, color: MUTED });
  cy -= 30;
  chart.drawText("Expenses over time", { x: M, y: cy, size: 18, font: bold, color: INK });

  const plotX = M;
  const plotW = W - M * 2;
  const plotTop = cy - 40;
  const plotH = 300;
  const plotBottom = plotTop - plotH;
  const max = Math.max(1, ...rows.map((r) => Math.max(r.budget, r.expenses)));

  chart.drawLine({
    start: { x: plotX, y: plotBottom },
    end: { x: plotX + plotW, y: plotBottom },
    thickness: 0.7,
    color: LINE,
  });

  const pts = rows.map((r, i) => ({
    x: plotX + (rows.length === 1 ? plotW / 2 : (i / (rows.length - 1)) * plotW),
    y: plotBottom + (r.expenses / max) * plotH * 0.9,
  }));

  for (let i = 1; i < pts.length; i++) {
    chart.drawLine({
      start: pts[i - 1]!,
      end: pts[i]!,
      thickness: 1.4,
      color: MINT,
    });
  }
  for (const p of pts) {
    chart.drawCircle({ x: p.x, y: p.y, size: 2.4, color: MINT });
  }
  rows.forEach((r, i) => {
    const label = r.month.slice(0, 3);
    const w = sans.widthOfTextAtSize(label, 8);
    chart.drawText(label, {
      x: Math.min(Math.max(pts[i]!.x - w / 2, plotX), plotX + plotW - w),
      y: plotBottom - 16,
      size: 8,
      font: sans,
      color: MUTED,
    });
  });

  if (sample) {
    for (const reportPage of pdf.getPages()) {
      reportPage.drawText("Sample data", { x: M, y: 24, size: 8, font: bold, color: MUTED });
    }
  }

  return pdf.save();
}
