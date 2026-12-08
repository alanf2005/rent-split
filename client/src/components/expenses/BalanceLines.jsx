import Avatar from '../Avatar.jsx';
import Button from '../Button.jsx';
import { formatMoney } from '../../api.js';
import { findMember } from './money.js';
import './expenses.css';

// Shows "You're owed $X" + one line per roommate.
// balances: the `you` part of GET /api/balances -> { net, roommates: [{ userId, amount }] }
// onSettle(line): optional; shows a Settle up button on lines that aren't $0
// Lines can also carry pendingOut / pendingIn: payments waiting for confirmation
export default function BalanceLines({ balances, members, onSettle }) {
  const { net, roommates } = balances;

  return (
    <div>
      <p className="muted">{net > 0 ? 'Overall, you are owed' : net < 0 ? 'Overall, you owe' : 'Overall'}</p>
      <p className={`balance-big ${net > 0 ? 'money-pos' : net < 0 ? 'money-neg' : ''}`}>
        {net === 0 ? 'All settled up' : formatMoney(net)}
      </p>

      {roommates.length === 0 ? (
        <p className="muted">Invite roommates to start splitting costs.</p>
      ) : (
        <ul className="balance-lines">
          {roommates.map((line) => {
            const m = findMember(members, line.userId);
            return (
              <li key={line.userId} className="balance-line">
                <Avatar name={m.name} initial={m.initial} color={m.color} />
                <span className="balance-line-text">
                  {line.amount > 0 && <>{m.name} owes you <strong className="money-pos">{formatMoney(line.amount)}</strong></>}
                  {line.amount < 0 && <>You owe {m.name} <strong className="money-neg">{formatMoney(line.amount)}</strong></>}
                  {line.amount === 0 && <span className="muted">You and {m.name} are even</span>}
                  {line.pendingOut > 0 && (
                    <span className="pending-note">{formatMoney(line.pendingOut)} sent · waiting for {m.name} to confirm</span>
                  )}
                  {line.pendingIn > 0 && (
                    <span className="pending-note">{m.name} says they paid you {formatMoney(line.pendingIn)} · confirm it</span>
                  )}
                </span>
                {onSettle && line.amount !== 0 && !(line.amount < 0 && line.pendingOut >= -line.amount) && (
                  <Button size="sm" variant={line.amount < 0 ? 'primary' : 'secondary'} onClick={() => onSettle(line)}>
                    {line.amount < 0 ? 'Pay' : 'Record payment'}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
