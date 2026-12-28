import { useState } from 'react';
import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
import { useSelector } from 'react-redux';
import { states } from '../../constants';
import { useAddress } from '../../context/userAddressContext';
import { db } from '../../firebase.config';
import Field from '../UI/Field';

const empty = { name: '', mobile: '', pincode: '', address: '', area: '', landmark: '', city: '', state: '' };

const rules = {
  name: [/^[\p{L}\p{M}\s.'-]+$/u, 'Enter the full name of the person receiving the order.'],
  mobile: [/^[6-9][0-9]{9}$/, 'Enter a 10-digit mobile number.'],
  pincode: [/^[1-9][0-9]{5}$/, 'Enter a 6-digit pincode.'],
  address: [/\S/, 'Enter the house number or building.'],
  city: [/^[\p{L}\p{M}\s.'-]+$/u, 'Enter the town or city.'],
  state: [/\S/, 'Choose a state.'],
};

const AddressForm = ({ onClose, canCancel }) => {
  const userInfo = useSelector((state) => state.shop.userInfo);
  const { updateUserAddress, updateSelectedAddress } = useAddress();
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({ ...errors, [name]: '', form: '' });
    },
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = Object.fromEntries(
      Object.entries(rules).filter(([name, [pattern]]) => !pattern.test(values[name])).map(([name, [, text]]) => [name, text]));
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const address = { ...values, country: 'India' };
      const ref = doc(collection(db, 'users', userInfo.email, 'shippingAddresses'), userInfo.id);
      const snapshot = await getDoc(ref);
      const addresses = [...(snapshot.exists() ? snapshot.data().Addresses ?? [] : []), address];
      await setDoc(ref, { Addresses: addresses }, { merge: true });
      updateUserAddress(addresses);
      updateSelectedAddress(address);
      onClose();
    } catch (error) {
      console.error('Error saving the address:', error);
      setErrors({ form: 'The address could not be saved. Please try again.' });
      setLoading(false);
    }
  };

  return (
    <section className="panel" aria-label="New address">
      <h2 className="mb-4 text-xl font-bold">Where should we deliver?</h2>
      <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" autoComplete="name" {...field('name')} />
        <Field label="Mobile number" type="tel" maxLength={10} autoComplete="tel-national" {...field('mobile')} />
        <Field label="House number, building" className="sm:col-span-2" autoComplete="address-line1" {...field('address')} />
        <Field label="Street, area or village (optional)" autoComplete="address-line2" {...field('area')} />
        <Field label="Landmark (optional)" {...field('landmark')} />
        <Field label="Pincode" inputMode="numeric" maxLength={6} autoComplete="postal-code" {...field('pincode')} />
        <Field label="Town or city" autoComplete="address-level2" {...field('city')} />
        <Field label="State" as="select" autoComplete="address-level1" {...field('state')}>
          <option value="">Choose a state</option>
          {states.map((state) => <option key={state}>{state}</option>)}
        </Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button className="btn-primary" disabled={loading}>{loading ? 'Saving…' : 'Save address'}</button>
          {canCancel && <button type="button" onClick={onClose} className="btn-outline">Cancel</button>}
          {errors.form && <p role="alert" className="text-sm text-clay">{errors.form}</p>}
        </div>
      </form>
    </section>
  );
};

export default AddressForm;
