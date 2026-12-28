import { useState } from 'react';
import {
  FacebookAuthProvider, GoogleAuthProvider, fetchSignInMethodsForEmail, getAuth, linkWithCredential,
  signInWithEmailAndPassword, signInWithPopup,
} from 'firebase/auth';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthCard from '../Components/UI/AuthCard';
import Field from '../Components/UI/Field';
import { useCart } from '../context/userCartContext';
import { addToOrders, addTocancelOrders, addToreturnOrders, resetCart, setUserAuthentication, setUserInfo } from '../Redux/shopSlice';
import { loadList, mergeCart, saveUserDetails } from '../utils/firestoreUser';

const messages = {
  'auth/invalid-email': { email: 'Enter a valid email address.' },
  'auth/user-not-found': { email: 'No account uses this email.' },
  'auth/wrong-password': { password: 'This password is not correct.' },
  'auth/invalid-credential': { password: 'The email or password is not correct.' },
  'auth/invalid-login-credentials': { password: 'The email or password is not correct.' },
  'auth/too-many-requests': { form: 'Too many tries. Wait a few minutes, or reset your password.' },
  'auth/popup-closed-by-user': {},
  'auth/cancelled-popup-request': {},
};

const GoogleLogo = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
    <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.6z" />
    <path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z" />
    <path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z" />
    <path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.1 9 5.1 12 5.1z" />
  </svg>
);

const FacebookLogo = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="#1877F2" />
    <path fill="#fff" d="M16.7 15.5l.5-3.5h-3.3V9.8c0-1 .5-1.9 2-1.9h1.5v-3s-1.4-.2-2.7-.2c-2.7 0-4.5 1.6-4.5 4.6V12H7.1v3.5h3.1V24h3.7v-8.5z" />
  </svg>
);

const Login = () => {
  const auth = getAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { updateUserCart } = useCart();
  const guestItems = useSelector((state) => state.shop.products);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const openAccount = async (user) => {
    // A failure here must not stop the sign-in: the guest cart is only cleared once it is saved
    const loaded = await Promise.allSettled([
      saveUserDetails(user),
      mergeCart(user, guestItems).then((cart) => { updateUserCart(cart); dispatch(resetCart()); }),
      loadList(user, 'orders').then((orders) => dispatch(addToOrders(orders))),
      loadList(user, 'cancelOrders').then((orders) => dispatch(addTocancelOrders(orders))),
      loadList(user, 'returnOrders').then((orders) => dispatch(addToreturnOrders(orders))),
    ]);
    loaded.filter(({ reason }) => reason).forEach(({ reason }) => console.error('Error loading the account:', reason));
    dispatch(setUserInfo({ id: user.uid, name: user.displayName, email: user.email, image: user.photoURL }));
    dispatch(setUserAuthentication(true));
    navigate(location.state?.from ?? '/', { replace: true });
  };

  const signIn = async (start) => {
    setErrors({});
    setLoading(true);
    try {
      const { user } = await start();
      await openAccount(user);
    } catch (error) {
      setErrors(messages[error.code] ?? { form: 'You could not be signed in. Please try again.' });
      setPassword('');
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const missing = {
      ...(!email && { email: 'Enter your email.' }),
      ...(!password && { password: 'Enter your password.' }),
    };
    if (Object.keys(missing).length > 0) return setErrors(missing);
    signIn(() => signInWithEmailAndPassword(auth, email, password));
  };

  // An email that already has a Google or password account is linked to Facebook after signing in to it
  const facebook = async () => {
    try {
      return await signInWithPopup(auth, new FacebookAuthProvider());
    } catch (error) {
      if (error.code !== 'auth/account-exists-with-different-credential') throw error;
      const credential = FacebookAuthProvider.credentialFromError(error);
      const existingEmail = error.customData.email;
      const [method] = await fetchSignInMethodsForEmail(auth, existingEmail);
      let existing;
      if (method === 'google.com') {
        existing = await signInWithPopup(auth, new GoogleAuthProvider());
      } else if (method === 'password') {
        const typed = window.prompt('This email already has a Haatly account. Enter its password to connect Facebook.');
        if (!typed) throw Object.assign(new Error('cancelled'), { code: 'auth/popup-closed-by-user' });
        existing = await signInWithEmailAndPassword(auth, existingEmail, typed);
      } else throw error;
      return linkWithCredential(existing.user, credential);
    }
  };

  return (
    <AuthCard title="Sign in" footer={<>New to Haatly? <Link to="/createAccount" state={location.state} className="link">Create an account</Link></>}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Email" type="email" autoComplete="email" value={email} error={errors.email} onChange={(event) => { setEmail(event.target.value); setErrors({}); }} />
        <Field label="Password" type="password" autoComplete="current-password" value={password} error={errors.password} onChange={(event) => { setPassword(event.target.value); setErrors({}); }} />
        <Link to="forgotPassword" className="link -mt-1 self-start text-sm">Forgot password?</Link>
        {errors.form && <p role="alert" className="text-sm text-clay">{errors.form}</p>}
        <button className="btn-primary" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="my-5 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
      <div className="flex flex-col gap-3">
        <button type="button" disabled={loading} onClick={() => signIn(() => signInWithPopup(auth, new GoogleAuthProvider()))} className="btn border border-line hover:bg-mist"><GoogleLogo />Continue with Google</button>
        <button type="button" disabled={loading} onClick={() => signIn(facebook)} className="btn border border-line hover:bg-mist"><FacebookLogo />Continue with Facebook</button>
      </div>
    </AuthCard>
  );
};

export default Login;
