import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import Avatar from '../components/Avatar.jsx';
import { api, formatMoney } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ConfirmModal from '../components/expenses/ConfirmModal.jsx';
import { findMember } from '../components/expenses/money.js';
import '../components/expenses/expenses.css';

// Task 10: members list, invite code with Copy, Leave household
export default function Household() {
  const { user, household, members, refresh } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [balances, setBalances] = useState(null);
  const [balanceError, setBalanceError] = useState('');
  const [leaveOpen, setLeaveOpen] = useState(false);

  useEffect(() => {
    api('/api/balances')
      .then((b) => setBalances(b.you))
      .catch((err) => setBalanceError(err.message));
  }, []);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(household.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const leave = async () => {
    await api('/api/households/leave', { method: 'POST' });
    await refresh();
    navigate('/welcome');
  };

  // You can only leave when every line with every roommate is $0 and nothing is waiting for confirmation
  const openLines = balances?.roommates.filter((r) => r.amount !== 0 || r.pendingOut > 0 || r.pendingIn > 0) ?? [];
  const canLeave = balances?.settled === true;
  const isAdmin = String(household.adminId) === String(user.id);

  return (
    <>
      <PageHeader title="Household" subtitle={household.address || household.name} />

      <div className="grid-2">
        <Card title={`Members (${members.length})`}>
          <ul className="balance-lines" style={{ marginTop: 0 }}>
            {members.map((m) => (
              <li key={m.id} className="balance-line">
                <Avatar name={m.name} initial={m.initial} color={m.color} />
                <span className="balance-line-text">
                  {m.name}{String(m.id) === String(user.id) && <span className="muted"> (you)</span>}
                </span>
                {String(m.id) === String(household.adminId) && <span className="tag">Admin</span>}
              </li>
            ))}
          </ul>
        </Card>

        <div className="stack" style={{ gap: 20 }}>
          <Card title="Invite roommates">
            <p className="muted" style={{ marginBottom: 12 }}>Share this code. They enter it on “Join with an invite code.”</p>
            <div className="invite-box">
              <strong className="invite-code">{household.inviteCode}</strong>
              <Button variant="ghost" size="sm" onClick={copyCode} aria-live="polite">{copied ? 'Copied!' : 'Copy'}</Button>
            </div>
          </Card>

          <Card title="Leave household">
            {balanceError && <p className="form-error" role="alert">{balanceError}</p>}
            {!balances && !balanceError && <p className="muted">Checking your balance…</p>}
            {balances && !canLeave && (
              <div className="stack" style={{ gap: 8, marginBottom: 12 }}>
                <p>Settle up before you leave:</p>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {openLines.map((line) => {
                    const m = findMember(members, line.userId);
                    return (
                      <li key={line.userId}>
                        {line.amount < 0 && <>You owe {m.name} <strong className="money-neg">{formatMoney(line.amount)}</strong></>}
                        {line.amount > 0 && <>{m.name} owes you <strong className="money-pos">{formatMoney(line.amount)}</strong></>}
                        {line.amount === 0 && <>Payment with {m.name}</>}
                        {(line.pendingOut > 0 || line.pendingIn > 0) && <span className="muted"> (waiting for confirmation)</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {canLeave && <p className="muted" style={{ marginBottom: 12 }}>You're settled up with everyone.</p>}
            <Button variant="danger" disabled={!canLeave} onClick={() => setLeaveOpen(true)}>Leave household</Button>
          </Card>
        </div>
      </div>

      <ConfirmModal
        open={leaveOpen}
        title={`Leave ${household.name}?`}
        message={
          members.length === 1
            ? "You're the only member, so the household will be deleted."
            : `You'll lose access to its expenses and chores.${isAdmin ? ' Admin will pass to another roommate.' : ''} You can rejoin later with the invite code.`
        }
        confirmLabel="Leave"
        onConfirm={leave}
        onClose={() => setLeaveOpen(false)}
      />
    </>
  );
}
