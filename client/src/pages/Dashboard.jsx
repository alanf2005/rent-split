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
  return (
    <>
      <PageHeader title={`Hi, ${user.name}`} subtitle={household.name} />
      <div className="grid-2">
        <Card title="Your balance"><BalanceCard /></Card>
        <Card title="Chores this week"><ChoresThisWeekCard /></Card>
        <Card title="Recent activity"><ActivityFeed /></Card>
      </div>
    </>
  );
}