// Person 3 · task 22: bell with red dot + notifications panel.
// The red dot shows only when something is newer than the last time you opened the panel.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaBell, FaBroom, FaReceipt, FaMoneyBillWave, FaClock } from 'react-icons/fa';
import { api } from '../../api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { CHORES_CHANGED, timeAgo } from '../chores/choreUtils.js';
import './notifications.css';

const ICONS = { 'chore-due': FaClock, chore: FaBroom, expense: FaReceipt, payment: FaMoneyBillWave };

function readSeen(key) {
  try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
}
function writeSeen(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* storage unavailable */ }
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const seenKey = `notificationsSeen:${user.id}`;

  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [lastSeen, setLastSeen] = useState(() => readSeen(seenKey));
  const [highlightSince, setHighlightSince] = useState(0); // what counts as "new" while the panel is open
  const wrapRef = useRef(null);

  // Load now, every minute, and whenever a chore changes
  useEffect(() => {
    let active = true;
    const load = () =>
      api('/api/notifications')
        .then((data) => { if (active) setItems(data.notifications); })
        .catch(() => { /* the bell just stays quiet if this fails */ });
    load();
    const timer = setInterval(load, 60000);
    window.addEventListener(CHORES_CHANGED, load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener(CHORES_CHANGED, load);
    };
  }, []);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const isNew = (item, since) => new Date(item.date).getTime() > since;
  const hasNew = items.some((item) => isNew(item, lastSeen));

  const toggle = () => {
    if (!open) {
      const now = Date.now();
      setHighlightSince(lastSeen);
      setLastSeen(now);
      writeSeen(seenKey, now);
    }
    setOpen(!open);
  };

  const go = (item) => {
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        className="bell"
        aria-label={hasNew ? 'Notifications (new)' : 'Notifications'}
        aria-expanded={open}
        onClick={toggle}
      >
        <FaBell aria-hidden />
        {hasNew && <span className="bell-dot" />}
      </button>

      {open && (
        <div className="notif-panel" role="dialog" aria-label="Notifications">
          <div className="notif-header">Notifications</div>
          {items.length === 0 ? (
            <p className="notif-empty muted">You're all caught up.</p>
          ) : (
            <ul className="notif-list">
              {items.map((item) => {
                const Icon = ICONS[item.type] ?? FaBell;
                return (
                  <li key={item.id}>
                    <button className={`notif-item ${isNew(item, highlightSince) ? 'is-new' : ''}`} onClick={() => go(item)}>
                      <span className={`notif-icon notif-icon-${item.type}`} aria-hidden><Icon /></span>
                      <span className="notif-text">
                        {item.text}
                        <span className="notif-time">{timeAgo(item.date)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
