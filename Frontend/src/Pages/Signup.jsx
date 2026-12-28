import { useState } from 'react';
import { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { confirmAccount, fetchVerified, saveAccount, signupCode } from '../api/api';
import AuthCard from '../Components/UI/AuthCard';
import Field from '../Components/UI/Field';
import VerifyEmail from '../Components/UI/VerifyEmail';
import { useLogout } from '../hooks/useLogout';

const rules = {
  name: [/\S/, 'Enter your name.'],
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
  mobile: [/^([6-9][0-9]{9})?$/, 'Enter a 10-digit mobile number, or leave this empty.'],
  password: [/^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{6,}$/, 'Use at least 6 characters with a capital letter and a symbol.'],
};

const messages = {
  'auth/email-already-in-use': { email: 'This email already has an account. Sign in instead.' },
  'auth/invalid-email': { email: 'Enter a valid email address.' },
  'auth/weak-password': { password: 'Choose a stronger password.' },
};

// An account with this email and password can be there already, from a sign-up that was not
// finished. It is used then, instead of saying that the email is taken.
const createOrResume = async (email, password) => {
  const auth = getAuth();
  try {
    return (await createUserWithEmailAndPassword(auth, email, password)).user;
  } catch (error) {
    if (error.code !== 'auth/email-already-in-use') throw error;
    const { user } = await signInWithEmailAndPassword(auth, email, password).catch(() => { throw error; });
    if (await fetchVerified()) throw error;
    return user;
  }
};

const SignUp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const logout = useLogout();
  const [values, setValues] = useState({ name: '', email: '', mobile: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({ ...errors, [name]: '', form: '' });
    },
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = Object.fromEntries(
      Object.entries(rules).filter(([name, [pattern]]) => !pattern.test(values[name])).map(([name, [, text]]) => [name, text]));
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Someone else may still be signed in here, and would look like the new account
    setLoading(true);
    await logout().catch((error) => console.error('Error signing out:', error));
    setLoading(false);
    setConfirming(true);
  };

  // Runs only with the ticket that the right code gave, so Firebase never gets an account with
  // a made-up email. The new user is not signed in: they do that on the sign-in page.
  const createAccount = async (ticket) => {
    try {
      const user = await createOrResume(values.email, values.password);
      const name = values.name.trim();
      await updateProfile(user, { displayName: name }).catch((error) => console.error('Error saving the name:', error));
      await confirmAccount(ticket);
      await saveAccount({ name, mobile: values.mobile })
        .catch((error) => console.error('Error saving the account details:', error));
      await logout();
      navigate('/Login', { replace: true, state: { ...location.state, newAccount: user.email } });
    } catch (error) {
      console.error('Error creating the account:', error);
      await logout().catch((failure) => console.error('Error signing out:', failure));
      setErrors(messages[error.code] ?? { form: 'The account could not be created. Please try again.' });
      setConfirming(false);
    }
  };

  if (confirming) {
    return <VerifyEmail email={values.email} codes={signupCode} cancelText="Change the details" onVerified={createAccount} onCancel={() => setConfirming(false)} />;
  }
  return (
    <AuthCard title="Create your account" footer={<>Already have an account? <Link to="/Login" state={location.state} className="link">Sign in</Link></>}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Name" autoComplete="name" {...field('name')} />
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <Field label="Mobile number (optional)" type="tel" maxLength={10} autoComplete="tel-national" {...field('mobile')} />
        <Field label="Password" type="password" autoComplete="new-password" hint="At least 6 characters with a capital letter and a symbol." {...field('password')} />
        {errors.form && <p role="alert" className="text-sm text-clay">{errors.form}</p>}
        <button className="btn-primary" disabled={loading}>Create account</button>
      </form>
    </AuthCard>
  );
};

export default SignUp;
