// Person 3 · task 23: this week's chores, with Mark done on your own.
import { Link } from 'react-router-dom';
import { FaCheck } from 'react-icons/fa';
import Avatar from '../Avatar.jsx';
import Button from '../Button.jsx';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useChores, useMarkDone } from './useChores.js';
import { addDays, todayKey, dueLabel, dueTone, findMember, isMe } from './choreUtils.js';
import './chores.css';

export default function ChoresThisWeekCard() {
  const { user, members } = useAuth();
  const { chores, loading, error } = useChores();
  const { markDone, busyId } = useMarkDone();

  if (loading) return <p className="muted">Loading…</p>;
  if (error) return <p className="field-error">{error}</p>;

  const weekEnd = addDays(todayKey(), 6);
  const thisWeek = chores.filter((c) => c.dueDate <= weekEnd); // includes overdue
  const mineCount = thisWeek.filter((c) => c.assigneeId && isMe(user, c.assigneeId)).length;

  return (
    <div className="week-card">
      {thisWeek.length === 0 ? (
        <p className="muted">Nothing due in the next 7 days.</p>
      ) : (
        <>
          <p className="muted small">
            {mineCount === 0 ? 'None of these are yours.' : `${mineCount} of these ${mineCount === 1 ? 'is' : 'are'} yours.`}
          </p>
          <ul className="feed">
            {thisWeek.slice(0, 5).map((c) => {
              const m = findMember(members, c.assigneeId);
              const mine = c.assigneeId && isMe(user, c.assigneeId);
              return (
                <li key={c.id} className="feed-item">
                  <Avatar name={m.name} initial={m.initial} color={m.color} size={28} />
                  <span className="feed-text">
                    <strong>{c.name}</strong>
                    <span className="muted small"> · {mine ? 'You' : m.name}</span>
                  </span>
                  <span className={`due-badge ${dueTone(c.dueDate)}`}>{dueLabel(c.dueDate)}</span>
                  {mine && (
                    <Button size="sm" variant="success" onClick={() => markDone(c)} disabled={busyId === c.id} aria-label={`Mark ${c.name} done`}>
                      <FaCheck aria-hidden />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <Link to="/chores" className="card-link">View all chores →</Link>
    </div>
  );
}
