import { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addToSavedCart, clearSavedCart, errorText, fetchCart, removeFromSavedCart, setSavedQuantity } from '../api/api';
import { useLogout } from '../hooks/useLogout';
import { addToCart, deleteProduct, resetCart, setQuantity } from '../Redux/shopSlice';
import { toCartItem } from '../utils/cartItem';

const UserCartContext = createContext();

// One cart for the whole app: a visitor's is kept in Redux (saved in the browser),
// a signed-in user's in our database.
export const UserCartProvider = ({ children }) => {
  const dispatch = useDispatch();
  const [userCart, setUserCart] = useState(null); // null until it is loaded
  const [notice, setNotice] = useState(null);
  const guestCart = useSelector((state) => state.shop.products);
  const userId = useSelector((state) => (state.shop.isAuthenticated ? state.shop.userInfo?.id : undefined));
  const signedIn = Boolean(userId);
  const logout = useLogout();

  const fail = useCallback((error, fallback) => {
    console.error(fallback, error);
    setNotice({ text: errorText(error, fallback), error: true });
  }, []);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    fetchCart()
      .then((items) => { if (current) setUserCart(items); })
      .catch((error) => {
        if (!current) return;
        setUserCart((cart) => cart ?? []);
        // Signed in before emails had to be confirmed: the next sign-in asks for the code
        if (error.response?.status === 403) logout().catch((failure) => console.error('Error signing out:', failure));
        fail(error, 'Your cart could not be loaded. Please reload the page.');
      });
    return () => {
      current = false;
      setUserCart(null);
    };
  }, [userId, fail, logout]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const items = signedIn ? userCart ?? [] : guestCart;

  // The backend answers every change with the whole new cart. Returns false if it failed.
  const changeCart = async (guestAction, change) => {
    if (!signedIn) {
      dispatch(guestAction);
      return true;
    }
    try {
      setUserCart(await change());
      return true;
    } catch (error) {
      fail(error, 'Your cart could not be updated. Please try again.');
      return false;
    }
  };

  const addItem = async (product, quantity = 1) => {
    const added = await changeCart(addToCart(toCartItem(product, quantity)), () => addToSavedCart([{ id: product.id, quantity }]));
    if (added) setNotice({ text: `${product.title} added to cart` });
  };

  const value = {
    items, notice, addItem,
    loading: signedIn && userCart === null,
    updateQuantity: (product, quantity) => changeCart(setQuantity({ ...product, quantity }), () => setSavedQuantity(product.id, quantity)),
    removeItem: (product) => changeCart(deleteProduct(product), () => removeFromSavedCart(product.id)),
    clearCart: () => changeCart(resetCart(), clearSavedCart),
    reloadCart: async () => setUserCart(await fetchCart()),
    updateUserCart: setUserCart,
    cartTotalQty: items.reduce((sum, item) => sum + item.quantity, 0),
    cartTotalPrice: items.reduce((sum, item) => sum + item.quantity * item.price, 0),
  };

  return <UserCartContext.Provider value={value}>{children}</UserCartContext.Provider>;
};

export const useCart = () => useContext(UserCartContext);
