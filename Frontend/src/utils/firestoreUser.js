import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase.config';
import { isSameProduct } from './cartItem';

const refFor = (user, list) => doc(collection(db, 'users', user.email, list), user.uid);

export const saveUserDetails = async (user, mobile = user.phoneNumber) => {
  const ref = refFor(user, 'details');
  if ((await getDoc(ref)).exists()) return;
  await setDoc(ref, { id: user.uid, name: user.displayName, email: user.email, image: user.photoURL, mobile, createdOn: new Date() }, { merge: true });
};

export const loadList = async (user, list) => {
  const snapshot = await getDoc(refFor(user, list));
  return snapshot.exists() ? snapshot.data()[list] ?? [] : [];
};

// Adds what the visitor put in the cart before signing in to their saved cart
export const mergeCart = async (user, guestItems) => {
  const cart = await loadList(user, 'cart');
  guestItems.forEach((item) => {
    const saved = cart.find((old) => isSameProduct(old, item));
    if (saved) saved.quantity += item.quantity;
    else cart.push(item);
  });
  if (guestItems.length > 0) await setDoc(refFor(user, 'cart'), { cart }, { merge: true });
  return cart;
};
