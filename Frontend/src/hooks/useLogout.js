import { getAuth, signOut } from 'firebase/auth';
import { useDispatch } from 'react-redux';
import { setUserAuthentication, userSignOut, resetOrders, resetCancelOrders, resetReturnOrders } from '../Redux/shopSlice';

export const useLogout = () => {
  const dispatch = useDispatch();
  return async () => {
    await signOut(getAuth());
    [userSignOut(), setUserAuthentication(false), resetOrders(), resetCancelOrders(), resetReturnOrders()].forEach(dispatch);
  };
};
