import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaTrash } from 'react-icons/fa';
import PageHeader from '../components/PageHeader.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Avatar from '../components/Avatar.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { api, formatMoney } from '../api.js';
import BalanceLines from '../components/expenses/BalanceLines.jsx';
import AddExpenseModal from '../components/expenses/AddExpenseModal.jsx';
import SettleUpModal from '../components/expenses/SettleUpModal.jsx';
import ConfirmModal from '../components/expenses/ConfirmModal.jsx';
import { findMember, shortDate } from '../components/expenses/money.js';
import '../components/expenses/expenses.css';

// Task 14: balance card + list of expenses and payments, delete with confirm
export default function Expenses() {
  const { user, household, members } = useAuth();
  const showToast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [expenses, setExpenses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(searchParams.get('add') === '1'); // dashboard "+ Add expense" links here
  const [settleLine, setSettleLine] = useState(null);
  const [toDelete, setToDelete] = useState(null); // { kind: 'expense' | 'payment', item }

  const load = useCallback(async () => {
    try {
      const [e, p, b] = await Promise.all([api('/api/expenses'), api('/api/payments'), api('/api/balances')]);
      setExpenses(e.expenses);
      setPayments(p.payments);
      setBalances(b.you);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const closeAdd = () => {
    setAddOpen(false);
    if (searchParams.has('add')) setSearchParams({}, { replace: true });
  };

  // "Got it" / "Didn't get it" on a payment someone sent you
  const respond = async (payment, answer) => {
    const from = findMember(members, payment.from);
    try {
      await api(`/api/payments/${payment.id}/${answer}`, { method: 'POST' });
      showToast(answer === 'confirm'
        ? `Confirmed ${formatMoney(payment.amount)} from ${from.name}.`
        : `Marked as not received. ${from.name}'s balance stays the same.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toConfirm = payments.filter((p) => p.status === 'pending' && String(p.to) === String(user.id));

  const deleteItem = async () => {
    const { kind, item } = toDelete;
    await api(`/api/${kind === 'expense' ? 'expenses' : 'payments'}/${item.id}`, { method: 'DELETE' });
    showToast(kind === 'expense' ? `${item.description} deleted.` : 'Payment deleted.');
    await load();
  };

  // One list, newest first
  const history = [
    ...expenses.map((item) => ({ kind: 'expense', item })),
    ...payments.map((item) => ({ kind: 'payment', item })),
  ].sort((a, b) => new Date(b.item.createdAt) - new Date(a.item.createdAt));

  return (
    <>
      <PageHeader
        title="Expenses"
        subtitle={`Shared costs for ${household.name}`}
        action={<Button onClick={() => setAddOpen(true)}>+ Add expense</Button>}
      />

      {error && <p className="form-error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}

      <div className="stack" style={{ gap: 20 }}>
        {toConfirm.length > 0 && (
          <Card title="Confirm payments" className="confirm-card">
            <p className="muted" style={{ marginBottom: 8 }}>Did you get this money? It only counts once you confirm.</p>
            {toConfirm.map((p) => {
              const from = findMember(members, p.from);
              return (
                <div key={p.id} className="confirm-row">
                  <Avatar name={from.name} initial={from.initial} color={from.color} />
                  <div className="history-main">
                    <p className="history-title">{from.name} says they paid you {formatMoney(p.amount)}</p>
                    <p className="history-meta muted">{shortDate(p.createdAt)}{p.note && ` · ${p.note}`}</p>
                  </div>
                  <div className="confirm-actions">
                    <Button size="sm" variant="success" onClick={() => respond(p, 'confirm')}>Got it</Button>
                    <Button size="sm" variant="secondary" onClick={() => respond(p, 'decline')}>Didn't get it</Button>
                  </div>
                </div>
              );
            })}
          </Card>
        )}

        <Card title="Your balance">
          {loading ? <p className="muted">Loading…</p> : balances && (
            <BalanceLines balances={balances} members={members} onSettle={setSettleLine} />
          )}
        </Card>

        <Card title="History">
          {loading ? (
            <p className="muted">Loading…</p>
          ) : history.length === 0 ? (
            <div className="stack" style={{ alignItems: 'flex-start' }}>
              <p className="muted">No expenses yet. Add the first shared cost, like rent or groceries.</p>
              <Button variant="ghost" onClick={() => setAddOpen(true)}>+ Add expense</Button>
            </div>
          ) : (
            <ul className="history">
              {history.map(({ kind, item }) =>
                kind === 'expense' ? (
                  <ExpenseRow key={item.id} expense={item} me={user.id} members={members} onDelete={() => setToDelete({ kind, item })} />
                ) : (
                  <PaymentRow key={item.id} payment={item} me={user.id} members={members} onDelete={() => setToDelete({ kind, item })} />
                )
              )}
            </ul>
          )}
        </Card>
      </div>

      {addOpen && <AddExpenseModal onClose={closeAdd} onSaved={load} />}
      {settleLine && <SettleUpModal line={settleLine} onClose={() => setSettleLine(null)} onSaved={load} />}
      <ConfirmModal
        open={!!toDelete}
        title={toDelete?.kind === 'payment' ? 'Delete payment?' : 'Delete expense?'}
        message={
          toDelete?.kind === 'payment'
            ? `This removes your ${formatMoney(toDelete.item.amount)} payment, so you'll owe that amount again.`
            : `"${toDelete?.item.description}" (${formatMoney(toDelete?.item.amount ?? 0)}) will be removed, and your roommates won't owe you for it anymore.`
        }
        onConfirm={deleteItem}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

function ExpenseRow({ expense, me, members, onDelete }) {
  const payer = findMember(members, expense.paidBy);
  const myShare = expense.splits.find((s) => String(s.userId) === String(me))?.amount ?? 0;
  const iPaid = String(expense.paidBy) === String(me);

  let share;
  if (iPaid && expense.amount - myShare > 0) share = <span className="money-pos">you lent {formatMoney(expense.amount - myShare)}</span>;
  else if (!iPaid && myShare > 0) share = <span className="money-neg">your share {formatMoney(myShare)}</span>;
  else share = <span className="muted">not involved</span>;

  return (
    <li className="history-row">
      <Avatar name={payer.name} initial={payer.initial} color={payer.color} />
      <div className="history-main">
        <p className="history-title">{expense.description}</p>
        <p className="history-meta muted">
          {iPaid ? 'You' : payer.name} paid · {shortDate(expense.createdAt)}
          {expense.splitType === 'custom' && ' · custom split'}
        </p>
      </div>
      <div className="history-amounts">
        <p className="history-total">{formatMoney(expense.amount)}</p>
        <p className="history-share">{share}</p>
      </div>
      {/* Only the payer can delete (the server checks this too) */}
      {iPaid
        ? <button className="icon-btn" onClick={onDelete} aria-label={`Delete ${expense.description}`}><FaTrash /></button>
        : <span className="icon-btn" aria-hidden style={{ visibility: 'hidden' }}><FaTrash /></span>}
    </li>
  );
}

function PaymentRow({ payment, me, members, onDelete }) {
  const from = findMember(members, payment.from);
  const to = findMember(members, payment.to);
  const name = (m) => (String(m.id) === String(me) ? 'You' : m.name);
  const status = payment.status ?? 'confirmed';
  const tag = {
    confirmed: <span className="tag tag-payment">Payment</span>,
    pending: <span className="tag tag-pending">Waiting for {String(to.id) === String(me) ? 'you' : to.name} to confirm</span>,
    declined: <span className="tag tag-declined">Not received</span>,
  }[status];

  return (
    <li className="history-row">
      <Avatar name={from.name} initial={from.initial} color={from.color} />
      <div className="history-main">
        <p className="history-title">{name(from)} paid {String(to.id) === String(me) ? 'you' : to.name}</p>
        <p className="history-meta muted">
          {tag} {shortDate(payment.createdAt)}
          {payment.note && ` · ${payment.note}`}
        </p>
      </div>
      <div className="history-amounts">
        <p className={`history-total ${status === 'confirmed' ? 'money-pos' : 'muted'}`}
          style={status === 'declined' ? { textDecoration: 'line-through' } : undefined}>
          {formatMoney(payment.amount)}
        </p>
      </div>
      {/* Only the sender can delete (the server checks this too) */}
      {String(from.id) === String(me)
        ? <button className="icon-btn" onClick={onDelete} aria-label={status === 'pending' ? 'Cancel payment' : 'Delete payment'}><FaTrash /></button>
        : <span className="icon-btn" aria-hidden style={{ visibility: 'hidden' }}><FaTrash /></span>}
    </li>
  );
}
