import { useState } from 'react';
import { Plus } from 'lucide-react';
import { collection, doc, setDoc } from 'firebase/firestore';
import { useSelector } from 'react-redux';
import { useAddress } from '../../context/userAddressContext';
import { db } from '../../firebase.config';
import { formatAddress } from '../../utils/format';

const UserAddresses = ({ onAdd }) => {
  const userInfo = useSelector((state) => state.shop.userInfo);
  const { userAddress, updateUserAddress, selectedAddress, updateSelectedAddress } = useAddress();
  const [error, setError] = useState('');

  const handleDelete = async (address) => {
    setError('');
    try {
      const addresses = userAddress.filter((item) => item !== address);
      await setDoc(doc(collection(db, 'users', userInfo.email, 'shippingAddresses'), userInfo.id), { Addresses: addresses }, { merge: true });
      updateUserAddress(addresses);
      if (selectedAddress === address) updateSelectedAddress(null);
    } catch (failure) {
      console.error('Error deleting the address:', failure);
      setError('The address could not be deleted. Please try again.');
    }
  };

  return (
    <section className="panel" aria-label="Delivery address">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Delivery address</h2>
        <button type="button" onClick={onAdd} className="link inline-flex items-center gap-1"><Plus className="h-4 w-4" aria-hidden="true" />New address</button>
      </div>
      <ul className="flex flex-col gap-3">
        {userAddress.map((address, index) => (
          <li key={index} className={`rounded-xl border p-4 ${selectedAddress === address ? 'border-brand-700 bg-brand-50' : 'border-line'}`}>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="radio" name="address" checked={selectedAddress === address} onChange={() => updateSelectedAddress(address)} className="mt-1 h-4 w-4 accent-brand-700" />
              <span>
                <span className="block font-semibold">{address.name}, {address.mobile}</span>
                <span className="text-muted">{formatAddress(address)}</span>
              </span>
            </label>
            <button type="button" onClick={() => handleDelete(address)} className="link ml-7 mt-2 text-sm">Delete</button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-3 text-sm text-clay">{error}</p>}
    </section>
  );
};

export default UserAddresses;
