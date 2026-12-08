// Small helpers shared by the Chores page, dashboard cards, and notification bell.

export const FREQUENCY_LABELS = {
  daily: 'Daily',
  weekly: 'Weekly',
  biweekly: 'Every 2 weeks',
  monthly: 'Monthly',
};

// Fired after any chore change so every chore widget on screen re-loads.
export const CHORES_CHANGED = 'chores-changed';
export const announceChoresChanged = () => window.dispatchEvent(new Event(CHORES_CHANGED));

const pad = (n) => String(n).padStart(2, '0');

// Due dates come from the API as 'YYYY-MM-DD' calendar days.
export function todayKey() {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

const keyToUtc = (key) => new Date(`${key}T12:00:00Z`);

export function addDays(key, days) {
  const d = keyToUtc(key);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysUntil(key) {
  return Math.round((keyToUtc(key) - keyToUtc(todayKey())) / 86400000);
}

export function formatDay(key, options = { month: 'short', day: 'numeric' }) {
  return keyToUtc(key).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
}

// 'Overdue · Dec 5' | 'Today' | 'Tomorrow' | 'Fri' | 'Dec 18'
export function dueLabel(key) {
  const d = daysUntil(key);
  if (d < 0) return `Overdue · ${formatDay(key)}`;
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d < 7) return formatDay(key, { weekday: 'short' });
  return formatDay(key);
}

// CSS class for the due-date badge
export function dueTone(key) {
  const d = daysUntil(key);
  if (d < 0) return 'due-overdue';
  if (d <= 1) return 'due-soon';
  return 'due-later';
}

export function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Look up a roommate by id. Falls back to a grey "Former roommate".
export function findMember(members, id) {
  return (
    members.find((m) => String(m.id) === String(id)) ?? {
      id,
      name: 'Former roommate',
      initial: '?',
      color: '#b8c4c7',
    }
  );
}

export const isMe = (user, id) => String(user.id) === String(id);
