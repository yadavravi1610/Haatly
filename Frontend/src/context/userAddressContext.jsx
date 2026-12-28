import { createContext, useContext, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { fetchAddresses, removeAddress, saveAddress } from '../api/api';

const UserAddressContext = createContext();

export const UserAddressProvider = ({ children }) => {
  const [addresses, setAddresses] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedPayment, updateSelectedPayment] = useState('');
  const userId = useSelector((state) => (state.shop.isAuthenticated ? state.shop.userInfo?.id : undefined));

  useEffect(() => {
    if (!userId) return;
    let current = true;
    fetchAddresses()
      .then((saved) => { if (current) setAddresses(saved); })
      .catch((error) => console.error('Error loading the addresses:', error));
    return () => {
      current = false;
      setAddresses([]);
      setSelectedId(null);
      updateSelectedPayment('');
    };
  }, [userId]);

  // A new address is chosen at once. The backend puts it last.
  const addAddress = async (address) => {
    const saved = await saveAddress(address);
    setAddresses(saved);
    setSelectedId(saved.at(-1).id);
  };

  const value = {
    addresses, addAddress,
    deleteAddress: async (id) => setAddresses(await removeAddress(id)),
    selectedAddress: addresses.find(({ id }) => id === selectedId),
    selectAddress: setSelectedId,
    selectedPayment, updateSelectedPayment,
  };
  return <UserAddressContext.Provider value={value}>{children}</UserAddressContext.Provider>;
};

export const useAddress = () => useContext(UserAddressContext);
