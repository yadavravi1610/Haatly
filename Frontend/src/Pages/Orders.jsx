import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import OrderList from '../Components/Orders/OrderList';
import { db } from '../firebase.config';
import { addToOrders, addTocancelOrders, addToreturnOrders } from '../Redux/shopSlice';

const tabs = [
  { id: 'orders', label: 'Orders', empty: 'You have not placed an order yet.' },
  { id: 'cancelOrders', label: 'Cancelled', empty: 'You have no cancelled orders.', action: addTocancelOrders },
  { id: 'returnOrders', label: 'Returned', empty: 'You have no returned orders.', action: addToreturnOrders },
];

const Orders = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const { orders, cancelOrders, returnOrders, isAuthenticated, userInfo } = useSelector((state) => state.shop);
  const lists = { orders, cancelOrders, returnOrders };
  const [current, setCurrent] = useState('orders');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isAuthenticated) return <Navigate to="/Login" state={{ from: '/orders' }} replace />;

  // Copies the order to the cancelled or returned list first. It leaves "orders" only
  // once that copy is saved, so a failure cannot lose it.
  const moveOrder = async (order, target) => {
    setSaving(true);
    setError('');
    const refFor = (list) => doc(collection(db, 'users', userInfo.email, list), userInfo.id);
    const read = async (list) => {
      const snapshot = await getDoc(refFor(list));
      return snapshot.exists() ? snapshot.data()[list] ?? [] : [];
    };
    const others = (list) => list.filter(({ uniqueNumber }) => uniqueNumber !== order.uniqueNumber);
    try {
      const moved = [...others(await read(target)), order];
      await setDoc(refFor(target), { [target]: moved }, { merge: true });
      const remaining = others(await read('orders'));
      await setDoc(refFor('orders'), { orders: remaining }, { merge: true });
      dispatch(tabs.find(({ id }) => id === target).action(moved));
      dispatch(addToOrders(remaining));
    } catch (failure) {
      console.error('Error updating the order:', failure);
      setError('The order could not be updated. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const tab = tabs.find(({ id }) => id === current);
  return (
    <main className="shop-width max-w-4xl pt-8">
      <h1 className="text-3xl font-bold sm:text-4xl">Your orders</h1>
      {location.state?.placed && (
        <p role="status" className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-50 p-4 font-semibold text-brand-800">
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />Your order is placed. Pay when it arrives.
        </p>
      )}
      <div className="mb-6 mt-6 flex gap-2">
        {tabs.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={id === current} onClick={() => setCurrent(id)}
            className={`btn px-4 ${id === current ? 'bg-brand-700 text-white' : 'bg-mist hover:bg-brand-50'}`}>{label} ({lists[id].length})</button>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 text-clay">{error}</p>}
      <OrderList orders={[...lists[current]].reverse()} empty={tab.empty} saving={saving} onMove={current === 'orders' ? moveOrder : null} />
    </main>
  );
};

export default Orders;
