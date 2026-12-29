import { useState } from 'react';
import { ShoppingBasket, Trash2 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Message from '../Components/UI/Message';
import QuantityPicker from '../Components/UI/QuantityPicker';
import Totals from '../Components/UI/Totals';
import { FREE_DELIVERY_FROM } from '../constants';
import { useCart } from '../context/userCartContext';
import { resetBuyNowProduct } from '../Redux/shopSlice';
import { formatPrice, productPath } from '../utils/format';
import { imageUrl, SMALL } from '../utils/imageUrl';

const Cart = () => {
  const dispatch = useDispatch();
  const authenticated = useSelector((state) => state.shop.isAuthenticated);
  const { items, loading, cartTotalQty, cartTotalPrice, updateQuantity, removeItem, clearCart } = useCart();
  const [saving, setSaving] = useState(false);

  // One change at a time, so quick clicks cannot overwrite each other
  const save = async (change) => {
    setSaving(true);
    await change();
    setSaving(false);
  };

  if (loading) return <p role="status" className="shop-width py-20 text-center text-muted">Loading your cart…</p>;

  if (items.length === 0) {
    return (
      <Message icon={ShoppingBasket} title="Your cart is empty">
        <p>Add something you like and it will wait for you here.</p>
        <Link to="/allProducts" className="btn-primary">Browse products</Link>
      </Message>
    );
  }

  const missing = FREE_DELIVERY_FROM - cartTotalPrice;
  return (
    <main className="shop-width pt-8">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-bold sm:text-4xl">Shopping cart</h1>
        <button type="button" disabled={saving} onClick={() => save(clearCart)} className="link">Clear cart</button>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <ul className="divide-y divide-line border-y border-line">
          {items.map((item) => (
            <li key={productPath(item)} className="flex gap-4 py-5 sm:gap-6">
              <Link to={productPath(item)} className="h-24 w-24 shrink-0 rounded-2xl bg-mist p-2 sm:h-32 sm:w-32">
                <img src={imageUrl(item.thumbnail, SMALL)} alt="" className="h-full w-full object-contain" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:gap-4">
                  <Link to={productPath(item)} className="font-semibold hover:underline sm:text-lg">{item.title}</Link>
                  <p className="text-lg font-bold">{formatPrice(item.price * item.quantity)}</p>
                </div>
                {item.quantity > 1 && <p className="text-sm text-muted">{formatPrice(item.price)} each</p>}
                <div className="mt-auto flex items-center gap-2">
                  <QuantityPicker name={item.title} value={item.quantity} max={item.stock} disabled={saving} onChange={(quantity) => save(() => updateQuantity(item, quantity))} />
                  <button type="button" disabled={saving} onClick={() => save(() => removeItem(item))} className="icon-btn text-muted hover:text-clay" aria-label={`Remove ${item.title}`}><Trash2 className="h-5 w-5" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <section aria-label="Order total" className="panel lg:sticky lg:top-36">
          <Totals quantity={cartTotalQty} total={cartTotalPrice} />
          {missing > 0 && <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">Add {formatPrice(missing)} more for free delivery.</p>}
          <Link
            to={authenticated ? '/checkout' : '/Login'} state={{ from: '/checkout' }}
            onClick={() => dispatch(resetBuyNowProduct())} className="btn-primary mt-5 w-full"
          >
            {authenticated ? 'Go to checkout' : 'Sign in to check out'}
          </Link>
        </section>
      </div>
    </main>
  );
};

export default Cart;
