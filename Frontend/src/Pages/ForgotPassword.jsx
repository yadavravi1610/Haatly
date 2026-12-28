import { useState } from 'react';
import { getAuth, sendPasswordResetEmail } from 'firebase/auth';
import { Link } from 'react-router-dom';
import AuthCard from '../Components/UI/AuthCard';
import Field from '../Components/UI/Field';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    setLoading(true);
    try {
      await sendPasswordResetEmail(getAuth(), email);
      setSentTo(email);
    } catch (failure) {
      // The same answer either way, so nobody can test which emails have accounts
      if (failure.code === 'auth/user-not-found') setSentTo(email);
      else setError('The email could not be sent. Please try again in a few minutes.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Reset your password" footer={<Link to="/Login" className="link">Back to sign in</Link>}>
      {sentTo ? <p role="status">If {sentTo} has a Haatly account, a link to set a new password is on its way.</p> : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <p className="text-muted">We will email you a link to set a new password.</p>
          <Field label="Email" type="email" autoComplete="email" value={email} error={error} onChange={(event) => { setEmail(event.target.value); setError(''); }} />
          <button className="btn-primary" disabled={loading}>{loading ? 'Sending…' : 'Send link'}</button>
        </form>
      )}
    </AuthCard>
  );
};

export default ForgotPassword;
