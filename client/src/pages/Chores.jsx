// Person 3 · tasks 19-21: chore table, "Done this month", add/edit form, Mark done + Undo.
import { useEffect, useState } from 'react';
import { FaPen, FaTrash, FaCheck } from 'react-icons/fa';
import PageHeader from '../components/PageHeader.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Avatar from '../components/Avatar.jsx';
import Modal from '../components/Modal.jsx';
import ChoreFormModal from '../components/chores/ChoreFormModal.jsx';
import { useChores, useMarkDone } from '../components/chores/useChores.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { api } from '../api.js';
import {
  FREQUENCY_LABELS, CHORES_CHANGED, announceChoresChanged,
  dueLabel, dueTone, findMember, isMe, todayKey,
} from '../components/chores/choreUtils.js';
import '../components/chores/chores.css';

function Person({ member, you }) {
  return (
    <span className="person">
      <Avatar name={member.name} initial={member.initial} color={member.color} size={28} />
      <span>{member.name}{you && <span className="muted"> (you)</span>}</span>
    </span>
  );
}

export default function Chores() {
  const { user, household, members } = useAuth();
  const showToast = useToast();
  const { chores, loading, error, reload } = useChores();
  const { markDone, busyId } = useMarkDone();

  const [form, setForm] = useState(null); // null = closed, { chore } = open (chore null for new)
  const [deleting, setDeleting] = useState(null);

  const openAdd = () => setForm({ chore: null });

  const confirmDelete = async () => {
    const chore = deleting;
    setDeleting(null);
    try {
      await api(`/api/chores/${chore.id}`, { method: 'DELETE' });
      announceChoresChanged();
      showToast(`${chore.name} deleted.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <>
      <PageHeader
        title="Chores"
        subtitle={`Rotating schedule for ${household.name}`}
        action={<Button onClick={openAdd}>+ Add chore</Button>}
      />

      <div className="stack">
        <Card title="Schedule">
          {loading ? (
            <p className="muted">Loading chores…</p>
          ) : error ? (
            <div className="row">
              <p className="field-error">{error}</p>
              <Button size="sm" variant="secondary" onClick={reload}>Try again</Button>
            </div>
          ) : chores.length === 0 ? (
            <div className="empty-state">
              <p>No chores yet. Add one and it will rotate between roommates automatically.</p>
              <Button onClick={openAdd}>+ Add your first chore</Button>
            </div>
          ) : (
            <table className="chore-table">
              <thead>
                <tr>
                  <th>Chore</th>
                  <th>Whose turn</th>
                  <th>Next up</th>
                  <th>Due</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {chores.map((c) => {
                  const mine = c.assigneeId && isMe(user, c.assigneeId);
                  return (
                    <tr key={c.id} className={mine ? 'is-mine' : ''}>
                      <td data-label="Chore">
                        <strong>{c.name}</strong>
                        <div className="muted small">{FREQUENCY_LABELS[c.frequency]}</div>
                      </td>
                      <td data-label="Whose turn">
                        {c.assigneeId ? <Person member={findMember(members, c.assigneeId)} you={mine} /> : <span className="muted">No one</span>}
                      </td>
                      <td data-label="Next up">
                        {c.nextUpId ? <Person member={findMember(members, c.nextUpId)} you={isMe(user, c.nextUpId)} /> : '—'}
                      </td>
                      <td data-label="Due">
                        <span className={`due-badge ${dueTone(c.dueDate)}`}>{dueLabel(c.dueDate)}</span>
                      </td>
                      <td className="chore-actions">
                        {mine && (
                          <Button size="sm" variant="success" onClick={() => markDone(c)} disabled={busyId === c.id}>
                            <FaCheck aria-hidden /> {busyId === c.id ? 'Saving…' : 'Mark done'}
                          </Button>
                        )}
                        <button className="icon-btn" onClick={() => setForm({ chore: c })} aria-label={`Edit ${c.name}`}><FaPen /></button>
                        <button className="icon-btn danger" onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`}><FaTrash /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>

        <DoneThisMonth />
      </div>

      {form && <ChoreFormModal key={form.chore?.id ?? 'new'} chore={form.chore} onClose={() => setForm(null)} />}

      <Modal
        open={!!deleting}
        title="Delete chore?"
        onClose={() => setDeleting(null)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDelete}>Delete</Button>
          </>
        }
      >
        <p>
          <strong>{deleting?.name}</strong> will be removed from the schedule. Past “done” records stay in the history.
        </p>
      </Modal>
    </>
  );
}

// "Done this month" (task 19): per-roommate counts + the list of completions.
function DoneThisMonth() {
  const { user, members } = useAuth();
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');
  const month = todayKey().slice(0, 7);
  const monthName = new Date().toLocaleDateString('en-US', { month: 'long' });

  useEffect(() => {
    let active = true;
    const load = () =>
      api(`/api/chores/logs?month=${month}`)
        .then((data) => { if (active) { setLogs(data.logs); setError(''); } })
        .catch((err) => { if (active) setError(err.message); });
    load();
    window.addEventListener(CHORES_CHANGED, load);
    return () => {
      active = false;
      window.removeEventListener(CHORES_CHANGED, load);
    };
  }, [month]);

  const counts = members.map((m) => ({ ...m, count: logs.filter((l) => String(l.userId) === String(m.id)).length }));

  return (
    <Card title={`Done this month · ${monthName}`}>
      {error && <p className="field-error">{error}</p>}
      <div className="done-counts">
        {counts.map((m) => (
          <div key={m.id} className="done-count">
            <Avatar name={m.name} initial={m.initial} color={m.color} size={28} />
            <span>{isMe(user, m.id) ? 'You' : m.name}</span>
            <strong>{m.count}</strong>
          </div>
        ))}
      </div>
      {logs.length === 0 ? (
        <p className="muted">Nothing marked done yet this month.</p>
      ) : (
        <ul className="feed">
          {logs.map((l) => {
            const m = findMember(members, l.userId);
            return (
              <li key={l.id} className="feed-item">
                <Avatar name={l.userName} initial={m.initial} color={m.color} size={28} />
                <span className="feed-text">
                  <strong>{isMe(user, l.userId) ? 'You' : l.userName}</strong> finished {l.choreName}
                </span>
                <span className="muted small">
                  {new Date(l.doneAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
