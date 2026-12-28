import { useEffect, useState } from 'react';
import { accountCode, errorText } from '../../api/api';
import AuthCard from './AuthCard';
import Field from './Field';

// Sends a code to the email, and calls onVerified once the right one is entered
const VerifyEmail = ({ email, codes = accountCode, cancelText = 'Use a different account', onVerified, onCancel }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('sending'); // sending, sent, failed or checking

  const [round, setRound] = useState(1); // every new round sends a new code

  useEffect(() => {
    let current = true;
    codes.send(email)
      .then(() => { if (current) setStatus('sent'); })
      .catch((failure) => {
        console.error('Error sending the code:', failure);
        if (!current) return;
        setError(errorText(failure, 'The code could not be sent. Please try again.'));
        setStatus('failed');
      });
    return () => { current = false; };
  }, [round, codes, email]);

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
      await onVerified(await codes.verify(email, code));
    } catch (failure) {
      console.error('Error checking the code:', failure);
      setError(errorText(failure, 'The code could not be checked. Please try again.'));
      setStatus('sent');
    }
  };

  const busy = status === 'sending' || status === 'checking';
  return (
    <AuthCard title="Confirm your email" footer={<button type="button" onClick={onCancel} className="link">{cancelText}</button>}>
      <p role="status" className="mb-5 break-words">
        {status === 'sending' ? `Sending a code to ${email}…`
          : status === 'failed' ? `We could not send a new code to ${email}.`
            : `We sent a 6-digit code to ${email}. It works for 15 minutes. Look in the spam folder too.`}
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
