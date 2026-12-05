import PageHeader from '../components/PageHeader.jsx';
import Button from '../components/Button.jsx';
import Placeholder from '../components/Placeholder.jsx';

export default function Chores() {
  return (
    <>
      <PageHeader title="Chores" subtitle="Rotating schedule for Apt 4B" action={<Button>+ Add chore</Button>} />
      <Placeholder
        owner="Person 3"
        tasks={[
          'Task 19: chore table + "Done this month"',
          'Task 20: Add chore form with up/down rotation arrows',
          'Task 21: Mark done with an Undo toast',
        ]}
      />
    </>
  );
}