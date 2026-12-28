import { useId } from 'react';

// A labelled input (or select, with children) that shows its error below
const Field = ({ label, error, hint, as: Input = 'input', className = '', ...props }) => {
  const id = useId();
  const note = error || hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <Input id={id} className={`field ${error ? 'border-clay' : ''}`} aria-invalid={Boolean(error)} aria-describedby={note ? `${id}-note` : undefined} {...props} />
      {note && <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-clay' : 'text-muted'}`}>{note}</p>}
    </div>
  );
};

export default Field;
