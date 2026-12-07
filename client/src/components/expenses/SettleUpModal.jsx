import { useState } from 'react';
import Modal from '../Modal.jsx';
import Button from '../Button.jsx';
import Field from '../Field.jsx';
import { api, formatMoney } from '../../api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useToast } from '../Toast.jsx';
import { findMember, parseDollars } from './money.js';
import './expenses.css';

// Task 16: Settle up / Pay modal.
// line: { userId, amount } from GET /api/balances. amount < 0 -> you owe them; > 0 -> they owe you.
// Render it only while open so the form starts fresh each time.
export default function SettleUpModal({ line, onClose, onSaved }) {
  const { user, members } = useAuth();
  const showToast = useToast();
  const other = findMember(members, line.userId);

  const [direction, setDirection] = useState(line.amount > 0 ? 'theyPaid' : 'iPaid');
  const [amountText, setAmountText] = useState((Math.abs(line.amount) / 100).toFixed(2));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const cents = parseDollars(amountText);
  const owed = Math.abs(line.amount);
  // Only warn when paying in the direction that clears the debt
  const clearsDebt = (direction === 'iPaid' && line.amount < 0) || (direction === 'theyPaid' && line.amount > 0);
  const overBy = clearsDebt && cents ? cents - owed : 0;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!cents || cents <= 0) {
      setError('Enter an amount like 25.00');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const body =
        direction === 'iPaid'
          ? { from: user.id, to: other.id, amount: cents, note }
          : { from: other.id, to: user.id, amount: cents, note };
      await api('/api/payments', { method: 'POST', body });
      showToast(
        direction === 'iPaid'
          ? `Sent to ${other.name} to confirm. Your balance updates once they do.`
          : `Recorded ${formatMoney(cents)} from ${other.name}.`
      );
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title={`Settle up with ${other.name}`}
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="settle-form" variant="success" disabled={busy}>{busy ? 'Saving…' : 'Record payment'}</Button>
        </>
      }
    >
      <form id="settle-form" className="stack" onSubmit={onSubmit} noValidate>
        <p className="muted">
          {line.amount < 0 && <>You owe {other.name} <strong className="money-neg">{formatMoney(owed)}</strong>.</>}
          {line.amount > 0 && <>{other.name} owes you <strong className="money-pos">{formatMoney(owed)}</strong>.</>}
          {line.amount === 0 && <>You and {other.name} are even.</>}
          {' '}Pay outside the app (Venmo, cash…), then record it here.
        </p>
        <p className="muted" style={{ fontSize: '0.85rem' }}>
          {direction === 'iPaid'
            ? `${other.name} will be asked to confirm they got it. It counts once they do.`
            : 'This counts right away, since you are the one who got the money.'}
        </p>

        <div className="segmented" role="group" aria-label="Who paid">
          <button type="button" aria-pressed={direction === 'iPaid'} onClick={() => setDirection('iPaid')}>I paid {other.name}</button>
          <button type="button" aria-pressed={direction === 'theyPaid'} onClick={() => setDirection('theyPaid')}>{other.name} paid me</button>
        </div>

        <Field
          label="Amount ($)"
          inputMode="decimal"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          hint={overBy > 0 ? `That's ${formatMoney(overBy)} more than what's owed.` : undefined}
        />
        <Field label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Venmo" maxLength={100} />
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
}
