// Person 3 · task 23: latest 3-5 expenses, payments, and chores done, newest first.
import { useEffect, useState } from 'react';
import { FaBroom, FaReceipt, FaMoneyBillWave } from 'react-icons/fa';
import { api } from '../../api.js';
import { CHORES_CHANGED, timeAgo } from './choreUtils.js';
import './chores.css';

const ICONS = { chore: FaBroom, expense: FaReceipt, payment: FaMoneyBillWave };

export default function ActivityFeed() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = () =>
      api('/api/chores/activity?limit=5')
        .then((data) => { if (active) { setItems(data.activity); setError(''); } })
        .catch((err) => { if (active) setError(err.message); });
    load();
    window.addEventListener(CHORES_CHANGED, load);
    return () => {
      active = false;
      window.removeEventListener(CHORES_CHANGED, load);
    };
  }, []);

  if (error) return <p className="field-error">{error}</p>;
  if (!items) return <p className="muted">Loading…</p>;
  if (items.length === 0) return <p className="muted">No activity yet. Add an expense or finish a chore to get started.</p>;

  return (
    <ul className="feed">
      {items.map((item) => {
        const Icon = ICONS[item.type] ?? FaBroom;
        return (
          <li key={item.id} className="feed-item">
            <span className={`feed-icon feed-icon-${item.type}`} aria-hidden><Icon /></span>
            <span className="feed-text">{item.text}</span>
            <span className="muted small">{timeAgo(item.date)}</span>
          </li>
        );
      })}
    </ul>
  );
}
