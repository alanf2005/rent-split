// Person 3 · task 22: bell with red dot + notifications panel.
// Fetch GET /api/notifications here. Show the dot only when there's something new.
import { FaBell } from 'react-icons/fa';

export default function NotificationBell() {
  return (
    <button className="bell" aria-label="Notifications">
      <FaBell aria-hidden />
      <span className="bell-dot" />
    </button>
  );
}