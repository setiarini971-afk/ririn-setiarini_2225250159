// Ekspor log ke CSV (api.md §4). Kolom mengikuti spesifikasi.

export const CSV_COLUMNS = [
  'v',
  'studentCode',
  'sessionId',
  't',
  'type',
  'screen',
  'problemId',
  'stepId',
  'input',
  'correct',
  'errorType',
  'hintLevel',
  'durationMs',
];

function cell(value) {
  if (value === null || value === undefined) return '';
  const s = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(events) {
  const lines = [CSV_COLUMNS.join(',')];
  for (const e of events) lines.push(CSV_COLUMNS.map((c) => cell(e[c])).join(','));
  return lines.join('\n');
}
