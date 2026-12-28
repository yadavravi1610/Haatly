import { useState } from 'react';
import { createUserWithEmailAndPassword, getAuth, sendEmailVerification, updateProfile } from 'firebase/auth';
import { Link, useLocation } from 'react-router-dom';
import { saveAccount } from '../api/api';
import AuthCard from '../Components/UI/AuthCard';
import Field from '../Components/UI/Field';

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

const SignUp = () => {
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', mobile: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(false);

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

    setLoading(true);
    try {
      const { user } = await createUserWithEmailAndPassword(getAuth(), values.email, values.password);
      setCreated(true);
      // The account exists now, so a failure below must not look like a failed sign-up
      await updateProfile(user, { displayName: values.name.trim() });
      await Promise.all([saveAccount({ name: values.name.trim(), mobile: values.mobile }), sendEmailVerification(user)]);
    } catch (error) {
      console.error('Error creating the account:', error);
      setErrors(messages[error.code] ?? { form: 'The account could not be created. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  if (created) {
    return (
      <AuthCard title="Account created">
        <p role="status" className="mb-6">Open the email we sent to {values.email} to confirm your address, then sign in.</p>
        <Link to="/Login" state={location.state} className="btn-primary w-full">Sign in</Link>
      </AuthCard>
    );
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
