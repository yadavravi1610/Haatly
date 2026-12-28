import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resetPassword, sendResetCode } from '../api/api';
import AuthCard from '../Components/UI/AuthCard';
import Field from '../Components/UI/Field';
import VerifyEmail from '../Components/UI/VerifyEmail';
import { useLogout } from '../hooks/useLogout';
import { findMistakes } from '../utils/accountRules';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const logout = useLogout();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);

  const field = (name) => ({
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({ ...errors, [name]: '' });
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const mistakes = findMistakes(values);
    setErrors(mistakes);
    setConfirming(Object.keys(mistakes).length === 0);
  };

  const handleCode = async (code) => {
    await resetPassword({ ...values, code });
    logout();
    navigate('/Login', { replace: true, state: { done: { title: 'Password changed', email: values.email } } });
  };

  // The same words with and without an account, so nobody can test which emails have one
  if (confirming) {
    return (
      <VerifyEmail email={values.email} send={sendResetCode} onCode={handleCode} onCancel={() => setConfirming(false)}
        sentText={`If ${values.email} has a Haatly account, we sent a 6-digit code to it.`} />
    );
  }
  return (
    <AuthCard title="Set a new password" footer={<Link to="/Login" className="link">Back to sign in</Link>}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <p className="text-muted">We will email you a code to confirm that it is you.</p>
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <Field label="New password" type="password" autoComplete="new-password" hint="At least 6 characters with a capital letter and a symbol." {...field('password')} />
        <button className="btn-primary">Send code</button>
      </form>
    </AuthCard>
  );
};

export default ForgotPassword;
