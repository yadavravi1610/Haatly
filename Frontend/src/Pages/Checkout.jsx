import { useState } from 'react';
import { ShoppingBasket } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate } from 'react-router-dom';
import AddressForm from '../Components/Checkout/AddressForm';
import OrderSummary from '../Components/Checkout/OrderSummary';
import PaymentMethod from '../Components/Checkout/PaymentMethod';
import UserAddresses from '../Components/Checkout/UserAddresses';
import Logo from '../Components/UI/Logo';
import Message from '../Components/UI/Message';
import { useAddress } from '../context/userAddressContext';
import { useCart } from '../context/userCartContext';
import { resetBuyNowProduct } from '../Redux/shopSlice';

const Checkout = () => {
  const dispatch = useDispatch();
  const { userAddress } = useAddress();
  const { items } = useCart();
  const authenticated = useSelector((state) => state.shop.isAuthenticated);
  const buyNowProduct = useSelector((state) => state.shop.buyNowProduct);
  const [addingAddress, setAddingAddress] = useState(false);

  if (!authenticated) return <Navigate to="/Login" state={{ from: '/checkout' }} replace />;

  const products = buyNowProduct ? [buyNowProduct] : items;
  return (
    <>
      <header className="border-b border-line">
        <div className="shop-width flex items-center justify-between py-4">
          <Logo onClick={() => dispatch(resetBuyNowProduct())} />
          <Link to="/Cart" onClick={() => dispatch(resetBuyNowProduct())} className="link">Back to cart</Link>
        </div>
      </header>
      {products.length === 0 ? (
        <Message icon={ShoppingBasket} title="Nothing to check out">
          <p>Your cart is empty.</p>
          <Link to="/allProducts" className="btn-primary">Browse products</Link>
        </Message>
      ) : (
        <main className="shop-width pb-16 pt-8">
          <h1 className="mb-6 text-3xl font-bold sm:text-4xl">Checkout</h1>
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem]">
            <div className="flex flex-col gap-6">
              {addingAddress || userAddress.length === 0
                ? <AddressForm onClose={() => setAddingAddress(false)} canCancel={userAddress.length > 0} />
                : <UserAddresses onAdd={() => setAddingAddress(true)} />}
              <PaymentMethod />
            </div>
            <OrderSummary products={products} fromCart={!buyNowProduct} />
          </div>
        </main>
      )}
    </>
  );
};

export default Checkout;
