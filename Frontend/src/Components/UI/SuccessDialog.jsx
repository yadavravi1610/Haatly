import { useEffect, useRef } from 'react';

// A small pop-up with good news. The button, Escape and a click outside all close it.
const SuccessDialog = ({ title, children, buttonText, onClose }) => {
  const button = useRef(null);
  useEffect(() => { button.current.focus(); }, []);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') onClose();
    if (event.key === 'Tab') event.preventDefault(); // the button is the only control here
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={onClose} onKeyDown={handleKeyDown}>
      <div role="dialog" aria-modal="true" aria-labelledby="success-title" aria-describedby="success-text"
        onClick={(event) => event.stopPropagation()} className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl sm:p-8">
        <svg viewBox="0 0 48 48" className="mx-auto mb-4 h-14 w-14 text-brand-700" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="24" cy="24" r="21" /><path d="M15 24.5l6.5 6.5L33.5 18.5" />
        </svg>
        <h2 id="success-title" className="mb-2 text-2xl font-bold">{title}</h2>
        <p id="success-text" className="mb-6 text-muted">{children}</p>
        <button ref={button} type="button" onClick={onClose} className="btn-primary w-full">{buttonText}</button>
      </div>
    </div>
  );
};

export default SuccessDialog;
