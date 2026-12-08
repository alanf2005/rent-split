// Person 3 owns this page layout (task 11).
// The cards are separate files so each owner edits only their own:
//   BalanceCard        -> Person 2 (components/expenses/BalanceCard.jsx)
//   ChoresThisWeekCard -> Person 3 (components/chores/ChoresThisWeekCard.jsx)
//   ActivityFeed       -> Person 3 (components/chores/ActivityFeed.jsx)
import PageHeader from '../components/PageHeader.jsx';
import Card from '../components/Card.jsx';
import BalanceCard from '../components/expenses/BalanceCard.jsx';
import ChoresThisWeekCard from '../components/chores/ChoresThisWeekCard.jsx';
import ActivityFeed from '../components/chores/ActivityFeed.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Dashboard() {
  const { user, household } = useAuth();
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const firstName = user.name.split(' ')[0];

  return (
    <>
      <PageHeader title={`Hi, ${firstName}`} subtitle={`${household.name} · ${today}`} />
      <div className="grid-2">
        <Card title="Your balance"><BalanceCard /></Card>
        <Card title="Chores this week"><ChoresThisWeekCard /></Card>
        {/* Full width so the feed reads as one list under the two summary cards */}
        <Card title="Recent activity" style={{ gridColumn: '1 / -1' }}><ActivityFeed /></Card>
      </div>
    </>
  );
}
