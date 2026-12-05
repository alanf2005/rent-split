import PageHeader from '../components/PageHeader.jsx';
import Card from '../components/Card.jsx';
import Placeholder from '../components/Placeholder.jsx';

export default function Dashboard() {
  return (
    <>
      <PageHeader title="Good evening, Resident A" subtitle="Apt 4B · Week of Nov 16" />
      <div className="grid-2">
        <Card title="Your balance">
          <Placeholder owner="Person 2" tasks={['Task 17: BalanceCard']} />
        </Card>
        <Card title="Chores this week">
          <Placeholder owner="Person 3" tasks={['Task 23: ChoresThisWeekCard with Mark done']} />
        </Card>
        <Card title="Recent activity">
          <Placeholder owner="Person 3" tasks={['Task 23: latest expenses, payments, and chores done']} />
        </Card>
      </div>
    </>
  );
}