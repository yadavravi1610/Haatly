import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { confirmPayment, errorText, fetchProduct, placeOrder } from '../../api/api';
import { deliveryCharge } from '../../constants';
import { useAddress } from '../../context/userAddressContext';
import { useCart } from '../../context/userCartContext';
import { buyNow, resetBuyNowProduct } from '../../Redux/shopSlice';
import { toCartItem } from '../../utils/cartItem';
import { formatPrice, productPath } from '../../utils/format';
import Totals from '../UI/Totals';
import { imageUrl, SMALL } from '../../utils/imageUrl';
import { loadRazorpay, pay } from '../../utils/razorpay';

const OrderSummary = ({ products, fromCart }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { reloadCart, updateUserCart } = useCart();
  const { selectedAddress, selectedPayment } = useAddress();
  const email = useSelector((state) => state.shop.userInfo?.email);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  // Going back means the visitor gave up on "Buy now"
  useEffect(() => {
    const forget = () => dispatch(resetBuyNowProduct());
    window.addEventListener('popstate', forget);
    return () => window.removeEventListener('popstate', forget);
  }, [dispatch]);

  const quantity = products.reduce((sum, product) => sum + product.quantity, 0);
  const itemsTotal = products.reduce((sum, product) => sum + product.quantity * product.price, 0);

  // Shows today's price and stock after the backend refused the order
  const refresh = async () => {
    try {
      if (fromCart) return await reloadCart();
      const [{ id, quantity }] = products;
      dispatch(buyNow(toCartItem(await fetchProduct(id), quantity)));
    } catch (failure) {
      console.error('Error loading the new prices:', failure);
    }
  };

  // Shows the payment window, and tells how it ended. Null means that nothing was paid.
  const payOnline = async ({ order, payment }) => {
    const proof = await pay(payment, { ...selectedAddress, email });
    if (!proof) return null;
    try {
      const { status } = await confirmPayment(order.id, proof);
      return { placed: 'online', cancelled: 'soldOut' }[status] ?? 'checking';
    } catch (failure) {
      // The money may be paid already. The backend finds such payments by itself.
      console.error('Error confirming the payment:', failure);
      return 'checking';
    }
  };

  const online = selectedPayment === 'online';
  const handleOrder = async () => {
    setPlacing(true);
    setError('');
    let result = 'cod';
    try {
      if (online) await loadRazorpay();
      const placed = await placeOrder({
        addressId: selectedAddress.id,
        paymentMethod: selectedPayment,
        total: itemsTotal + deliveryCharge(itemsTotal),
        // Without items, the backend orders the saved cart
        ...(!fromCart && { items: products.map(({ id, quantity }) => ({ id, quantity })) }),
      });
      if (online) result = await payOnline(placed);
    } catch (failure) {
      console.error('Error placing the order:', failure);
      setError(errorText(failure, 'Your order could not be placed. Please try again.'));
      if (failure.response?.status === 409) await refresh();
      setPlacing(false);
      return;
    }
    if (!result) {
      setError('The payment was not completed, so nothing is ordered yet.');
      setPlacing(false);
      return;
    }
    if (online) reloadCart().catch((failure) => console.error('Error loading the cart:', failure));
    else if (fromCart) updateUserCart([]); // the backend has emptied it
    navigate('/orders', { replace: true, state: { result } });
    dispatch(resetBuyNowProduct());
  };

  const next = !selectedAddress ? 'Choose a delivery address to continue.' : !selectedPayment ? 'Choose how to pay to continue.' : '';
  return (
    <section className="panel lg:sticky lg:top-6" aria-label="Order summary">
      <h2 className="mb-4 text-xl font-bold">Order summary</h2>
      <ul className="mb-5 flex max-h-72 flex-col gap-3 overflow-y-auto">
        {products.map((product) => (
          <li key={productPath(product)} className="flex items-center gap-3">
            <img src={imageUrl(product.thumbnail, SMALL)} alt="" className="h-14 w-14 rounded-xl bg-mist object-contain p-1" />
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{product.title}</span><span className="text-sm text-muted">Quantity {product.quantity}</span></span>
            <span>{formatPrice(product.price * product.quantity)}</span>
          </li>
        ))}
      </ul>
      <Totals quantity={quantity} total={itemsTotal} />
      <button type="button" onClick={handleOrder} disabled={Boolean(next) || placing} className="btn-primary mt-5 w-full">{placing ? (online ? 'Waiting for the payment…' : 'Placing order…') : online ? `Pay ${formatPrice(itemsTotal + deliveryCharge(itemsTotal))}` : 'Place order'}</button>
      {next && <p className="mt-2 text-center text-sm text-muted">{next}</p>}
      {error && <p role="alert" className="mt-2 text-center text-sm text-clay">{error}</p>}
    </section>
  );
};

export default OrderSummary;
