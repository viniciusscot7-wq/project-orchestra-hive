export const TRIAL_DAYS = 30;
export const DAILY_ACTIVITIES = 10;
const DAY = 24 * 60 * 60 * 1000;
export function trialStatus(createdAt: string, now: Date) {
  const end = new Date(new Date(createdAt).getTime() + TRIAL_DAYS * DAY);
  const remaining = end.getTime() - now.getTime();
  return {
    endsAt: end.toISOString(),
    active: remaining > 0,
    daysLeft: Math.max(0, Math.ceil(remaining / DAY)),
  };
}
