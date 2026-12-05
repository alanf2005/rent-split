import { useId } from 'react';
import './ui.css';

// <Field label="Amount" value={amount} onChange={e => setAmount(e.target.value)} error={errors.amount} />
export default function Field({ label, hint, error, as = 'input', children, ...inputProps }) {
  const id = useId();
  const Tag = as; // 'input' or 'select'
  return (
    <div className="field">
      {label && <label htmlFor={id} className="field-label">{label}</label>}
      <Tag id={id} className={`field-input ${error ? 'has-error' : ''}`} aria-invalid={!!error} {...inputProps}>
        {children}
      </Tag>
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}