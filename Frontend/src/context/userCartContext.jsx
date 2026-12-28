import { createContext, useContext, useState, useEffect } from 'react';
import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
import { useDispatch, useSelector } from 'react-redux';
import { db } from '../firebase.config';
import { addToCart, deleteProduct, resetCart, setQuantity } from '../Redux/shopSlice';
import { isSameProduct, toCartItem } from '../utils/cartItem';

const UserCartContext = createContext();

const cartRef = (user) => doc(collection(db, 'users', user.email, 'cart'), user.id);

// One cart for the whole app: a visitor's is kept in Redux (saved in the browser),
// a signed-in user's in Firestore.
export const UserCartProvider = ({ children }) => {
  const dispatch = useDispatch();
  const [userCart, setUserCart] = useState([]);
  const [notice, setNotice] = useState(null);
  const guestCart = useSelector((state) => state.shop.products);
  const userInfo = useSelector((state) => state.shop.userInfo);
  const authenticated = useSelector((state) => state.shop.isAuthenticated);
  const signedIn = Boolean(authenticated && userInfo);

  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    getDoc(cartRef(userInfo))
      .then((snapshot) => {
        if (current) setUserCart(snapshot.exists() ? snapshot.data().cart : []);
      })
      .catch((error) => console.error('Error fetching user cart data:', error));
    return () => { current = false; };
  }, [signedIn, userInfo]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const items = signedIn ? userCart : guestCart;

  // Applies the change to the newest saved cart. Returns false if it could not be saved.
  const changeCart = async (guestAction, change) => {
    if (!signedIn) {
      dispatch(guestAction);
      return true;
    }
    try {
      const snapshot = await getDoc(cartRef(userInfo));
      const cart = change(snapshot.exists() ? snapshot.data().cart ?? [] : []);
      await setDoc(cartRef(userInfo), { cart }, { merge: true });
      setUserCart(cart);
      return true;
    } catch (error) {
      console.error('Error saving the cart:', error);
      setNotice({ text: 'Your cart could not be updated. Please try again.', error: true });
      return false;
    }
  };

  const addItem = async (product, quantity = 1) => {
    const item = toCartItem(product, quantity);
    const saved = await changeCart(addToCart(item), (cart) =>
      cart.some((old) => isSameProduct(old, item))
        ? cart.map((old) => (isSameProduct(old, item) ? { ...old, quantity: old.quantity + quantity } : old))
        : [...cart, item]);
    if (saved) setNotice({ text: `${product.title} added to cart` });
  };

  const updateQuantity = (product, quantity) =>
    changeCart(setQuantity({ ...product, quantity }), (cart) =>
      cart.map((item) => (isSameProduct(item, product) ? { ...item, quantity } : item)));

  const removeItem = (product) => changeCart(deleteProduct(product), (cart) => cart.filter((item) => !isSameProduct(item, product)));

  const clearCart = () => changeCart(resetCart(), () => []);

  const value = {
    items, notice, addItem, updateQuantity, removeItem, clearCart,
    updateUserCart: setUserCart,
    cartTotalQty: items.reduce((sum, item) => sum + item.quantity, 0),
    cartTotalPrice: items.reduce((sum, item) => sum + item.quantity * item.price, 0),
  };

  return <UserCartContext.Provider value={value}>{children}</UserCartContext.Provider>;
};

export const useCart = () => useContext(UserCartContext);
