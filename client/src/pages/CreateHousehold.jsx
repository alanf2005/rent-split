import { Link } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Button from '../components/Button.jsx';

export default function CreateHousehold() {
  return (
    <div className="center-page">
      <div className="brand"><FaHome /> Rent Split</div>
      <Card>
        <form className="stack" onSubmit={(e) => e.preventDefault()}>
          <h1 style={{ fontSize: '1.4rem' }}>Name your household</h1>
          <p className="muted">Roommates will see this name when they join.</p>
          <Field label="Household name" placeholder="Apt 4B" />
          <Field label="Address (optional)" placeholder="1010 W Green St, Urbana, IL" />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Link to="/welcome" className="btn btn-secondary">Back</Link>
            <Button type="submit">Next: Invite roommates →</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}