import { Link } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Button from '../components/Button.jsx';

export default function Join() {
  return (
    <div className="center-page">
      <div className="brand"><FaHome /> Rent Split</div>
      <Card>
        <form className="stack" onSubmit={(e) => e.preventDefault()}>
          <h1 style={{ fontSize: '1.4rem' }}>Join a household</h1>
          <p className="muted">Ask a roommate for their invite code.</p>
          <Field label="Invite code" placeholder="RENT-4B7Q" />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Link to="/welcome" className="btn btn-secondary">Back</Link>
            <Button type="submit">Join household</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}