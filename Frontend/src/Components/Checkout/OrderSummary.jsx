import { useEffect, useState } from 'react';
import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAddress } from '../../context/userAddressContext';
import { useCart } from '../../context/userCartContext';
import { db } from '../../firebase.config';
import { addToOrders, resetBuyNowProduct } from '../../Redux/shopSlice';
import { formatPrice, productPath } from '../../utils/format';
import Totals from '../UI/Totals';

const orderNumber = () => `ORD-${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0] % 100000}`;

const OrderSummary = ({ products, fromCart }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const userInfo = useSelector((state) => state.shop.userInfo);
  const { clearCart } = useCart();
  const { selectedAddress, selectedPayment } = useAddress();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  // Going back means the visitor gave up on "Buy now"
  useEffect(() => {
    const forget = () => dispatch(resetBuyNowProduct());
    window.addEventListener('popstate', forget);
    return () => window.removeEventListener('popstate', forget);
  }, [dispatch]);

  const placeOrder = async () => {
    setPlacing(true);
    setError('');
    try {
      const ref = doc(collection(db, 'users', userInfo.email, 'orders'), userInfo.id);
      const snapshot = await getDoc(ref);
      const saved = snapshot.exists() ? snapshot.data().orders ?? [] : [];
      const date = new Date().toISOString();
      const orders = [...saved, ...products.map((product) => ({
        ...product, address: selectedAddress, paymentMethod: selectedPayment, date, uniqueNumber: orderNumber(),
      }))];
      await setDoc(ref, { orders }, { merge: true });
      dispatch(addToOrders(orders));
    } catch (failure) {
      // Nothing was ordered, so the cart is left as it is
      console.error('Error saving the order:', failure);
      setError('Your order could not be placed. Please try again.');
      setPlacing(false);
      return;
    }
    if (fromCart) await clearCart();
    navigate('/orders', { replace: true, state: { placed: true } });
    dispatch(resetBuyNowProduct());
  };

  const next = !selectedAddress ? 'Choose a delivery address to continue.' : !selectedPayment ? 'Choose how to pay to continue.' : '';
  return (
    <section className="panel lg:sticky lg:top-6" aria-label="Order summary">
      <h2 className="mb-4 text-xl font-bold">Order summary</h2>
      <ul className="mb-5 flex max-h-72 flex-col gap-3 overflow-y-auto">
        {products.map((product) => (
          <li key={productPath(product)} className="flex items-center gap-3">
            <img src={product.thumbnail} alt="" className="h-14 w-14 rounded-xl bg-mist object-contain p-1" />
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{product.title}</span><span className="text-sm text-muted">Quantity {product.quantity}</span></span>
            <span>{formatPrice(product.price * product.quantity)}</span>
          </li>
        ))}
      </ul>
      <Totals
        quantity={products.reduce((sum, product) => sum + product.quantity, 0)}
        total={products.reduce((sum, product) => sum + product.quantity * product.price, 0)}
      />
      <button type="button" onClick={placeOrder} disabled={Boolean(next) || placing} className="btn-primary mt-5 w-full">{placing ? 'Placing order…' : 'Place order'}</button>
      {next && <p className="mt-2 text-center text-sm text-muted">{next}</p>}
      {error && <p role="alert" className="mt-2 text-center text-sm text-clay">{error}</p>}
    </section>
  );
};

export default OrderSummary;
