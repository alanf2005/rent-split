import { useState } from 'react';
import Modal from '../Modal.jsx';
import Button from '../Button.jsx';
import Field from '../Field.jsx';
import Avatar from '../Avatar.jsx';
import { api, formatMoney } from '../../api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useToast } from '../Toast.jsx';
import { parseDollars, splitEvenly } from './money.js';
import './expenses.css';

// Task 15: Add expense form (even/custom split, "$X left" warning).
// Render it only while open ({open && <AddExpenseModal .../>}) so the form starts fresh each time.
export default function AddExpenseModal({ onClose, onSaved }) {
  const { user, members } = useAuth();
  const showToast = useToast();

  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  const [paidBy, setPaidBy] = useState(user.id);
  const [splitType, setSplitType] = useState('even');
  const [participants, setParticipants] = useState(members.map((m) => m.id)); // even split
  const [customText, setCustomText] = useState({}); // custom split: { userId: "12.50" }
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const total = parseDollars(amountText); // cents or null

  // Custom split: how much is still unassigned
  const customCents = members.map((m) => ({ userId: m.id, amount: parseDollars(customText[m.id] || '0') }));
  const customInvalid = customCents.some((s) => s.amount === null);
  const assigned = customCents.reduce((sum, s) => sum + (s.amount ?? 0), 0);
  const remaining = (total ?? 0) - assigned;

  // Even split preview
  const evenShares = total && participants.length ? splitEvenly(total, participants) : [];

  const toggleParticipant = (id) =>
    setParticipants((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const validate = () => {
    const e = {};
    if (!description.trim()) e.description = 'Add a description.';
    if (!total || total <= 0) e.amount = 'Enter an amount like 42.50';
    if (splitType === 'even' && participants.length === 0) e.split = 'Pick at least one person.';
    if (splitType === 'custom') {
      if (customInvalid) e.split = 'Each share must be a dollar amount like 12.50';
      else if (total && remaining !== 0) e.split = 'The shares must add up to the total.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const body = { description: description.trim(), amount: total, paidBy, splitType };
      if (splitType === 'even') body.participants = participants;
      else body.splits = customCents.filter((s) => s.amount > 0);
      await api('/api/expenses', { method: 'POST', body });
      showToast(`${description.trim()} added.`);
      onSaved();
      onClose();
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Add expense"
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="add-expense-form" disabled={busy}>{busy ? 'Saving…' : 'Add expense'}</Button>
        </>
      }
    >
      <form id="add-expense-form" className="stack modal-scroll" onSubmit={onSubmit} noValidate>
        <Field
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Groceries, internet bill…"
          maxLength={100}
          error={errors.description}
          autoFocus
        />
        <Field
          label="Amount ($)"
          inputMode="decimal"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          placeholder="0.00"
          error={errors.amount}
        />
        <Field as="select" label="Paid by" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.id === user.id ? `${m.name} (you)` : m.name}</option>
          ))}
        </Field>

        <div className="stack" style={{ gap: 10 }}>
          <span className="field-label">Split</span>
          <div className="segmented" role="group" aria-label="Split type">
            <button type="button" aria-pressed={splitType === 'even'} onClick={() => setSplitType('even')}>Evenly</button>
            <button type="button" aria-pressed={splitType === 'custom'} onClick={() => setSplitType('custom')}>Custom amounts</button>
          </div>

          <ul className="split-list">
            {members.map((m) => (
              <li key={m.id} className="split-row">
                {splitType === 'even' ? (
                  <>
                    <label>
                      <input type="checkbox" checked={participants.includes(m.id)} onChange={() => toggleParticipant(m.id)} />
                      <Avatar name={m.name} initial={m.initial} color={m.color} size={28} />
                      {m.name}
                    </label>
                    <span className="muted">
                      {participants.includes(m.id) && total ? formatMoney(evenShares.find((s) => s.userId === m.id)?.amount ?? 0) : '—'}
                    </span>
                  </>
                ) : (
                  <>
                    <label htmlFor={`share-${m.id}`}>
                      <Avatar name={m.name} initial={m.initial} color={m.color} size={28} />
                      {m.name}
                    </label>
                    <input
                      id={`share-${m.id}`}
                      className="field-input"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={customText[m.id] ?? ''}
                      onChange={(e) => setCustomText((c) => ({ ...c, [m.id]: e.target.value }))}
                      aria-label={`${m.name}'s share`}
                    />
                  </>
                )}
              </li>
            ))}
          </ul>

          {splitType === 'custom' && total > 0 && !customInvalid && (
            <p className={`split-status ${remaining > 0 ? 'left' : remaining < 0 ? 'over' : 'ok'}`} aria-live="polite">
              {remaining > 0 && `${formatMoney(remaining)} left to assign`}
              {remaining < 0 && `${formatMoney(remaining)} over the total`}
              {remaining === 0 && 'Shares add up to the total ✓'}
            </p>
          )}
          {errors.split && <p className="form-error" role="alert">{errors.split}</p>}
        </div>

        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
      </form>
    </Modal>
  );
}
