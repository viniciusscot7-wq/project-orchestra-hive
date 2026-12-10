export interface RecordLike {
  subject: string;
  correct: number;
  total: number;
  seconds: number;
  created_at: string;
}

// Days in a row (UTC) with at least one activity, ending today or yesterday.
export function studyStreak(dates: string[], now = new Date()) {
  const days = new Set(dates.map((d) => d.slice(0, 10)));
  const day = 24 * 60 * 60 * 1000;
  let cursor = new Date(now.toISOString().slice(0, 10)).getTime();
  if (!days.has(new Date(cursor).toISOString().slice(0, 10))) cursor -= day;
  let streak = 0;
  while (days.has(new Date(cursor).toISOString().slice(0, 10))) {
    streak += 1;
    cursor -= day;
  }
  return streak;
}

export function bySubject(records: RecordLike[]) {
  const map = new Map<string, { correct: number; total: number }>();
  for (const r of records) {
    if (!r.total) continue;
    const key = r.subject || "Geral";
    const row = map.get(key) ?? { correct: 0, total: 0 };
    row.correct += r.correct;
    row.total += r.total;
    map.set(key, row);
  }
  return [...map.entries()]
    .map(([subject, row]) => ({ subject, ...row, rate: row.correct / row.total }))
    .sort((a, b) => a.rate - b.rate);
}
