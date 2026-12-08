// Add / edit chore pop-up (task 20): name, how often, first due date,
// and the rotation order with up/down arrows.
import { useState } from 'react';
import { FaArrowUp, FaArrowDown, FaTimes, FaPlus } from 'react-icons/fa';
import Modal from '../Modal.jsx';
import Field from '../Field.jsx';
import Button from '../Button.jsx';
import Avatar from '../Avatar.jsx';
import { api } from '../../api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useToast } from '../Toast.jsx';
import { FREQUENCY_LABELS, todayKey, findMember, announceChoresChanged } from './choreUtils.js';
import './chores.css';

// Render with a `key` so it starts fresh every time it opens:
//   {formOpen && <ChoreFormModal chore={editing} onClose={...} />}
export default function ChoreFormModal({ chore = null, onClose }) {
  const { members } = useAuth();
  const showToast = useToast();
  const editing = !!chore;

  const [name, setName] = useState(chore?.name ?? '');
  const [frequency, setFrequency] = useState(chore?.frequency ?? 'weekly');
  const [dueDate, setDueDate] = useState(chore?.dueDate ?? todayKey());
  const [rotation, setRotation] = useState(
    chore ? chore.rotation.map(String) : members.map((m) => String(m.id))
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const notInRotation = members.filter((m) => !rotation.includes(String(m.id)));

  const move = (index, delta) => {
    const to = index + delta;
    if (to < 0 || to >= rotation.length) return;
    const next = [...rotation];
    [next[index], next[to]] = [next[to], next[index]];
    setRotation(next);
  };
  const remove = (id) => setRotation(rotation.filter((r) => r !== id));
  const add = (id) => setRotation([...rotation, String(id)]);

  const submit = async (e) => {
    e?.preventDefault();
    const found = {};
    if (!name.trim()) found.name = 'Give the chore a name.';
    if (!dueDate) found.dueDate = 'Pick a date.';
    if (rotation.length === 0) found.rotation = 'Add at least one roommate.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const body = { name: name.trim(), frequency, dueDate, rotation };
      if (editing) await api(`/api/chores/${chore.id}`, { method: 'PATCH', body });
      else await api('/api/chores', { method: 'POST', body });
      announceChoresChanged();
      showToast(editing ? `${body.name} updated.` : `${body.name} added.`);
      onClose();
    } catch (err) {
      setErrors({ form: err.message });
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={editing ? 'Edit chore' : 'Add chore'}
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add chore'}</Button>
        </>
      }
    >
      <form className="stack chore-form" onSubmit={submit} noValidate>
        <Field
          label="Chore"
          placeholder="e.g. Take out trash"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          autoFocus
        />
        <div className="chore-form-row">
          <Field label="Repeats" as="select" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Field>
          <Field
            label={editing ? 'Next due' : 'First due'}
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            error={errors.dueDate}
          />
        </div>

        <div className="field">
          <span className="field-label">Rotation order</span>
          <span className="field-hint">First person goes first, then it moves down the list.</span>
          <ol className="rotation-list">
            {rotation.map((id, i) => {
              const m = findMember(members, id);
              return (
                <li key={id} className="rotation-item">
                  <span className="rotation-num">{i + 1}</span>
                  <Avatar name={m.name} initial={m.initial} color={m.color} size={28} />
                  <span className="rotation-name">{m.name}</span>
                  <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${m.name} up`}>
                    <FaArrowUp />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === rotation.length - 1} aria-label={`Move ${m.name} down`}>
                    <FaArrowDown />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => remove(id)} aria-label={`Remove ${m.name} from rotation`}>
                    <FaTimes />
                  </button>
                </li>
              );
            })}
          </ol>
          {notInRotation.length > 0 && (
            <div className="rotation-add">
              {notInRotation.map((m) => (
                <button type="button" key={m.id} className="chip-btn" onClick={() => add(m.id)}>
                  <FaPlus aria-hidden /> {m.name}
                </button>
              ))}
            </div>
          )}
          {errors.rotation && <span className="field-error">{errors.rotation}</span>}
        </div>

        {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
