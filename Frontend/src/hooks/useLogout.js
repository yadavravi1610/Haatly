import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { setUserAuthentication, userSignOut } from '../Redux/shopSlice';
import { clearToken } from '../utils/session';

export const useLogout = () => {
  const dispatch = useDispatch();
  return useCallback(() => {
    clearToken();
    dispatch(userSignOut());
    dispatch(setUserAuthentication(false));
  }, [dispatch]);
};
