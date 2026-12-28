import { useEffect, useRef, useState } from 'react';
import { errorText } from '../../api/api';
import AuthCard from './AuthCard';
import Field from './Field';

// Sends a code to the email and gives what the user types to onCode, which has to fail for a
// wrong one. onTaken gets the backend's message when the email cannot be used at all.
const VerifyEmail = ({ email, send, onCode, onTaken, onCancel, sentText = `We sent a 6-digit code to ${email}.` }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('sending'); // sending, sent, failed or checking

  const taken = useRef(onTaken);
  const [round, setRound] = useState(1); // every new round sends a new code

  useEffect(() => {
    let current = true;
    send(email)
      .then(() => { if (current) setStatus('sent'); })
      .catch((failure) => {
        if (!current) return;
        if (failure.response?.status === 409 && taken.current) return taken.current(errorText(failure));
        console.error('Error sending the code:', failure);
        setError(errorText(failure, 'The code could not be sent. Please try again.'));
        setStatus('failed');
      });
    return () => { current = false; };
  }, [round, send, email]);

  const sendAgain = () => {
    setCode('');
    setError('');
    setStatus('sending');
    setRound(round + 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!/^[0-9]{6}$/.test(code)) return setError('Enter the 6 digits from the email.');
    setError('');
    setStatus('checking');
    try {
      await onCode(code);
    } catch (failure) {
      console.error('Error checking the code:', failure);
      setError(errorText(failure, 'The code could not be checked. Please try again.'));
      setStatus('sent');
    }
  };

  const busy = status === 'sending' || status === 'checking';
  return (
    <AuthCard title="Confirm your email" footer={<button type="button" onClick={onCancel} className="link">Change the details</button>}>
      <p role="status" className="mb-5 break-words">
        {status === 'sending' ? `Sending a code to ${email}…`
          : status === 'failed' ? `We could not send a new code to ${email}.`
            : `${sentText} It works for 15 minutes. Look in the spam folder too.`}
      </p>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} error={error}
          onChange={(event) => { setCode(event.target.value.replace(/\D/g, '')); setError(''); }} />
        <button className="btn-primary" disabled={busy}>{status === 'checking' ? 'Checking…' : 'Confirm'}</button>
        <button type="button" onClick={sendAgain} disabled={busy} className="btn-outline">Send a new code</button>
      </form>
    </AuthCard>
  );
};

export default VerifyEmail;
