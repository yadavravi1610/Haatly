import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { addToSavedCart } from '../api/api';
import { useCart } from '../context/userCartContext';
import { saveToken } from '../utils/session';
import { resetCart, setUserAuthentication, setUserInfo } from '../Redux/shopSlice';

// The last step of signing in, with the token and the user that the backend gave
export const useOpenAccount = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { updateUserCart } = useCart();
  const guestItems = useSelector((state) => state.shop.products);

  return async ({ token, user }) => {
    saveToken(token);
    // What the visitor put in the cart is added to the saved one. If that fails, the sign-in
    // goes on and the visitor's cart is kept for the next time.
    try {
      // Old carts can hold products from before our database, which have a different kind of id
      const items = guestItems.filter(({ id }) => /^[0-9a-f]{24}$/.test(id)).map(({ id, quantity }) => ({ id, quantity }));
      if (items.length > 0) updateUserCart(await addToSavedCart(items));
      dispatch(resetCart());
    } catch (error) {
      console.error('Error saving the visitor cart:', error);
    }
    dispatch(setUserInfo(user));
    dispatch(setUserAuthentication(true));
    navigate(location.state?.from ?? '/', { replace: true });
  };
};
