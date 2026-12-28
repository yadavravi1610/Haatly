import { getAuth, signOut } from 'firebase/auth';
import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { setUserAuthentication, userSignOut } from '../Redux/shopSlice';

export const useLogout = () => {
  const dispatch = useDispatch();
  return useCallback(async () => {
    await signOut(getAuth());
    dispatch(userSignOut());
    dispatch(setUserAuthentication(false));
  }, [dispatch]);
};
