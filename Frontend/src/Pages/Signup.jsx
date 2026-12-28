import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createAccount, sendSignupCode } from '../api/api';
import AuthCard from '../Components/UI/AuthCard';
import Field from '../Components/UI/Field';
import VerifyEmail from '../Components/UI/VerifyEmail';
import { useLogout } from '../hooks/useLogout';
import { findMistakes } from '../utils/accountRules';

const SignUp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const logout = useLogout();
  const [values, setValues] = useState({ name: '', email: '', mobile: '', password: '' });
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);

  const field = (name) => ({
    name,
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
    if (Object.keys(mistakes).length > 0) return;
    logout(); // someone else may still be signed in here, and would look like the new account
    setConfirming(true);
  };

  // The backend makes the account only if the code is right. The new user is not signed in:
  // they do that on the sign-in page.
  const handleCode = async (code) => {
    await createAccount({ ...values, code });
    navigate('/Login', { replace: true, state: { ...location.state, done: { title: 'Account created successfully', email: values.email } } });
  };

  const handleTaken = (message) => {
    setErrors({ email: message });
    setConfirming(false);
  };

  if (confirming) {
    return <VerifyEmail email={values.email} send={sendSignupCode} onCode={handleCode} onTaken={handleTaken} onCancel={() => setConfirming(false)} />;
  }
  return (
    <AuthCard title="Create your account" footer={<>Already have an account? <Link to="/Login" state={location.state} className="link">Sign in</Link></>}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Name" autoComplete="name" maxLength={100} {...field('name')} />
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <Field label="Mobile number (optional)" type="tel" maxLength={10} autoComplete="tel-national" {...field('mobile')} />
        <Field label="Password" type="password" autoComplete="new-password" hint="At least 6 characters with a capital letter and a symbol." {...field('password')} />
        <button className="btn-primary">Create account</button>
      </form>
    </AuthCard>
  );
};

export default SignUp;
