import { useRef, useState } from 'react';
import { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { Link, useLocation } from 'react-router-dom';
import { confirmAccount, fetchVerified, saveAccount, signupCode } from '../api/api';
import AuthCard from '../Components/UI/AuthCard';
import Field from '../Components/UI/Field';
import VerifyEmail from '../Components/UI/VerifyEmail';
import { useOpenAccount } from '../hooks/useOpenAccount';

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
    return { user: (await createUserWithEmailAndPassword(auth, email, password)).user, verified: false };
  } catch (error) {
    if (error.code !== 'auth/email-already-in-use') throw error;
    const signedIn = await signInWithEmailAndPassword(auth, email, password).catch(() => { throw error; });
    return { user: signedIn.user, verified: await fetchVerified() };
  }
};

const SignUp = () => {
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', mobile: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const proof = useRef({}); // the ticket for the email whose code was entered
  const openAccount = useOpenAccount();

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({ ...errors, [name]: '', form: '' });
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = Object.fromEntries(
      Object.entries(rules).filter(([name, [pattern]]) => !pattern.test(values[name])).map(([name, [, text]]) => [name, text]));
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // The code was entered already, but making the account failed: no second code is needed
    if (proof.current.email === values.email) createAccount();
    else setConfirming(true);
  };

  // Runs only after the right code, so Firebase never gets an account with a made-up email
  const createAccount = async () => {
    setLoading(true);
    try {
      const { user, verified } = await createOrResume(values.email, values.password);
      if (!verified) {
        const name = values.name.trim();
        await updateProfile(user, { displayName: name }).catch((error) => console.error('Error saving the name:', error));
        await confirmAccount(proof.current.ticket);
        await saveAccount({ name, mobile: values.mobile })
          .catch((error) => console.error('Error saving the account details:', error));
      }
      await openAccount(user);
    } catch (error) {
      console.error('Error creating the account:', error);
      // The backend refused the ticket (it is too old), so the next try starts with a new code
      if (error.response) proof.current = {};
      setErrors(messages[error.code] ?? { form: 'The account could not be created. Please try again.' });
      setConfirming(false);
      setLoading(false);
    }
  };

  const handleVerified = (ticket) => {
    proof.current = { email: values.email, ticket };
    return createAccount();
  };

  if (confirming) {
    return <VerifyEmail email={values.email} codes={signupCode} cancelText="Change the details" onVerified={handleVerified} onCancel={() => setConfirming(false)} />;
  }
  return (
    <AuthCard title="Create your account" footer={<>Already have an account? <Link to="/Login" state={location.state} className="link">Sign in</Link></>}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Name" autoComplete="name" {...field('name')} />
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <Field label="Mobile number (optional)" type="tel" maxLength={10} autoComplete="tel-national" {...field('mobile')} />
        <Field label="Password" type="password" autoComplete="new-password" hint="At least 6 characters with a capital letter and a symbol." {...field('password')} />
        {errors.form && <p role="alert" className="text-sm text-clay">{errors.form}</p>}
        <button className="btn-primary" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthCard>
  );
};

export default SignUp;
