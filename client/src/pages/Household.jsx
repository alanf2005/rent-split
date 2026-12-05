import PageHeader from '../components/PageHeader.jsx';
import Placeholder from '../components/Placeholder.jsx';

export default function Household() {
  return (
    <>
      <PageHeader title="Household" subtitle="Apt 4B" />
      <Placeholder owner="Person 2" tasks={['Task 10: members list, invite code with Copy, Leave household']} />
    </>
  );
}