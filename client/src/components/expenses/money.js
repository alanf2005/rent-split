// Helpers for the expenses screens. Money is always kept in cents.

// "19.99" -> 1999, "20" -> 2000, "$5.5" -> 550. Returns null if it isn't a valid amount.
// Rounds after multiplying because 19.99 * 100 = 1998.9999999999998 in JavaScript.
export function parseDollars(text) {
  const clean = String(text ?? '').replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(clean) && !/^\.\d{1,2}$/.test(clean)) return null;
  return Math.round(parseFloat(clean) * 100);
}

// Same leftover-cent rule as the server: 1000 split 3 ways -> 334, 333, 333
export function splitEvenly(total, userIds) {
  const base = Math.floor(total / userIds.length);
  const leftover = total - base * userIds.length;
  return userIds.map((userId, i) => ({ userId, amount: base + (i < leftover ? 1 : 0) }));
}

// Look up a member by id, with a fallback for people who have left
export function findMember(members, id) {
  return members.find((m) => String(m.id) === String(id)) ?? { id, name: 'Former member', initial: '?', color: '#b8c4c7' };
}

export function shortDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
