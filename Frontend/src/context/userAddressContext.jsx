import { createContext, useContext, useEffect, useState } from 'react';
import { collection, doc, getDoc } from 'firebase/firestore';
import { useSelector } from 'react-redux';
import { db } from '../firebase.config';

const UserAddressContext = createContext();

export const UserAddressProvider = ({ children }) => {
  const [addresses, setAddresses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selectedPayment, updateSelectedPayment] = useState('');
  const userInfo = useSelector((state) => state.shop.userInfo);
  const authenticated = useSelector((state) => state.shop.isAuthenticated);
  const signedIn = Boolean(authenticated && userInfo);

  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    getDoc(doc(collection(db, 'users', userInfo.email, 'shippingAddresses'), userInfo.id))
      .then((snapshot) => {
        if (current) setAddresses(snapshot.exists() ? snapshot.data().Addresses ?? [] : []);
      })
      .catch((error) => console.error('Error fetching user address data:', error));
    return () => {
      current = false;
      setAddresses([]);
      setSelected(null);
    };
  }, [signedIn, userInfo]);

  const value = {
    userAddress: addresses, updateUserAddress: setAddresses,
    selectedAddress: selected, updateSelectedAddress: setSelected,
    selectedPayment, updateSelectedPayment,
  };
  return <UserAddressContext.Provider value={value}>{children}</UserAddressContext.Provider>;
};

export const useAddress = () => useContext(UserAddressContext);
