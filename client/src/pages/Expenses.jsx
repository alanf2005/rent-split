import PageHeader from '../components/PageHeader.jsx';
import Button from '../components/Button.jsx';
import Placeholder from '../components/Placeholder.jsx';

export default function Expenses() {
  return (
    <>
      <PageHeader title="Expenses" subtitle="Shared costs for Apt 4B" action={<Button>+ Add expense</Button>} />
      <Placeholder
        owner="Person 2"
        tasks={[
          'Task 14: balance card + list of expenses and payments, delete with confirm',
          'Task 15: Add expense form (even/custom split, "$X left" warning)',
          'Task 16: Settle up / Pay modal',
        ]}
      />
    </>
  );
}