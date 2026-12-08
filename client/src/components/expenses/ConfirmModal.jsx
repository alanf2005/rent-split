import { useState } from 'react';
import Modal from '../Modal.jsx';
import Button from '../Button.jsx';
import './expenses.css';

// Yes/No pop-up for deletes and other "are you sure?" moments.
// onConfirm can be async; errors it throws are shown in the pop-up.
export default function ConfirmModal({ open, title, message, confirmLabel = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    setError('');
    onClose();
  };

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      title={title}
      onClose={close}
      actions={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={confirm} disabled={busy}>{busy ? 'Working…' : confirmLabel}</Button>
        </>
      }
    >
      <p>{message}</p>
      {error && <p className="form-error" role="alert" style={{ marginTop: 12 }}>{error}</p>}
    </Modal>
  );
}
