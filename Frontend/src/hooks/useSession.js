import { useEffect } from 'react';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { useDispatch } from 'react-redux';
import { setUserAuthentication, userSignOut } from '../Redux/shopSlice';

// Redux remembers the user after a reload, but Firebase decides. When Firebase has no
// signed-in user (signed out in another tab, account closed), Redux forgets the user too.
export const useSession = () => {
  const dispatch = useDispatch();
  useEffect(() => onAuthStateChanged(getAuth(), (user) => {
    if (user) return;
    dispatch(userSignOut());
    dispatch(setUserAuthentication(false));
  }), [dispatch]);
};
