import { getAuth, signOut } from 'firebase/auth';
import { useDispatch } from 'react-redux';
import { setUserAuthentication, userSignOut } from '../Redux/shopSlice';

export const useLogout = () => {
  const dispatch = useDispatch();
  return async () => {
    await signOut(getAuth());
    dispatch(userSignOut());
    dispatch(setUserAuthentication(false));
  };
};
