/**
 * Minimal, understated email body for the automated monthly report.
 * Month names are always passed in from the real send-time date.
 */
export function monthlyReportSubject(reportMonth: string) {
  return `Your ${reportMonth} report is ready.`;
}

export function monthlyReportHtml(opts: {
  name: string;
  reportMonth: string;
  nextMonth: string;
  plannerUrl: string;
}) {
  const { name, reportMonth, nextMonth, plannerUrl } = opts;
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#ffffff;">
  <div style="max-width:520px;margin:0 auto;padding:56px 32px;font-family:Helvetica,Arial,sans-serif;color:#14181a;line-height:1.7;">
    <p style="margin:0 0 32px;font-size:11px;letter-spacing:0.18em;color:#8a9090;">SPENDLY</p>
    <p style="margin:0 0 24px;font-size:16px;">Hi ${escapeHtml(name || "there")},</p>
    <p style="margin:0 0 20px;font-size:16px;">${escapeHtml(reportMonth)}'s report is attached.</p>
    <p style="margin:0 0 36px;font-size:16px;color:#5a6161;">Set your budget for ${escapeHtml(nextMonth)} whenever you're ready.</p>
    <p style="margin:0 0 44px;">
      <a href="${plannerUrl}" style="display:inline-block;padding:12px 22px;border:1px solid #d7dbdb;border-radius:999px;color:#14181a;text-decoration:none;font-size:14px;">Set ${escapeHtml(nextMonth)}'s budget &rarr;</a>
    </p>
    <p style="margin:0 0 12px;color:#c3c8c8;">&mdash;</p>
    <p style="margin:0;font-size:14px;color:#8a9090;">Spendly</p>
  </div>
</body></html>`;
}

export function monthlyReportText(opts: {
  name: string;
  reportMonth: string;
  nextMonth: string;
  plannerUrl: string;
}) {
  return `Hi ${opts.name || "there"},

${opts.reportMonth}'s report is attached.

Set your budget for ${opts.nextMonth} whenever you're ready.

Set ${opts.nextMonth}'s budget: ${opts.plannerUrl}

—
Spendly`;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}
