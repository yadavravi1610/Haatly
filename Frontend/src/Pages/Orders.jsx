import { useEffect, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import { errorText, fetchOrders, updateOrder } from '../api/api';
import OrderList from '../Components/Orders/OrderList';

const tabs = [
  { status: 'placed', label: 'Orders', empty: 'You have not placed an order yet.' },
  { status: 'cancelled', label: 'Cancelled', empty: 'You have no cancelled orders.' },
  { status: 'returned', label: 'Returned', empty: 'You have no returned orders.' },
];

// How the checkout ended
const results = {
  cod: 'Your order is placed. Pay when it arrives.',
  online: 'Your payment is received and your order is placed.',
  soldOut: 'A product was sold out while you were paying. The order is cancelled and your money is sent back.',
  checking: 'We are checking your payment. If it went through, your order appears here in about 10 minutes. Please do not pay again.',
};

const YourOrders = () => {
  const location = useLocation();
  const [orders, setOrders] = useState(null); // null until they are loaded
  const [current, setCurrent] = useState('placed');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchOrders()
      .then((saved) => { if (active) setOrders(saved); })
      .catch((failure) => {
        console.error('Error loading the orders:', failure);
        if (active) setError(errorText(failure, 'Your orders could not be loaded. Please reload the page.'));
      });
    return () => { active = false; };
  }, []);

  const closeOrder = async (order, status) => {
    setSaving(true);
    setError('');
    try {
      const updated = await updateOrder(order.id, status);
      setOrders((old) => old.map((item) => (item.id === updated.id ? updated : item)));
    } catch (failure) {
      console.error('Error updating the order:', failure);
      setError(errorText(failure, 'The order could not be updated. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const withStatus = (status) => (orders ?? []).filter((order) => order.status === status);
  const result = location.state?.result;
  const ResultIcon = ['cod', 'online'].includes(result) ? CheckCircle2 : Info;
  const tab = tabs.find(({ status }) => status === current);
  return (
    <main className="shop-width max-w-4xl pt-8">
      <h1 className="text-3xl font-bold sm:text-4xl">Your orders</h1>
      {results[result] && (
        <p role="status" className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-50 p-4 font-semibold text-brand-800">
          <ResultIcon className="h-6 w-6 shrink-0" aria-hidden="true" />{results[result]}
        </p>
      )}
      <div className="mb-6 mt-6 flex gap-2">
        {tabs.map(({ status, label }) => (
          <button key={status} type="button" aria-pressed={status === current} onClick={() => setCurrent(status)}
            className={`btn px-4 ${status === current ? 'bg-brand-700 text-white' : 'bg-mist hover:bg-brand-50'}`}>{label} ({withStatus(status).length})</button>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 text-clay">{error}</p>}
      {orders
        ? <OrderList orders={withStatus(current)} empty={tab.empty} saving={saving} onClose={current === 'placed' ? closeOrder : null} />
        : !error && <p role="status" className="py-14 text-center text-muted">Loading your orders…</p>}
    </main>
  );
};

const Orders = () => {
  const authenticated = useSelector((state) => state.shop.isAuthenticated);
  return authenticated ? <YourOrders /> : <Navigate to="/Login" state={{ from: '/orders' }} replace />;
};

export default Orders;
