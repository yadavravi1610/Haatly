import { useState } from 'react';
import { Menu, Package, ShoppingCart } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { DELIVERY_CHARGE, FREE_DELIVERY_FROM, popularCategories } from '../../constants';
import { useCart } from '../../context/userCartContext';
import { categoryName } from '../../utils/format';
import Drawer from '../UI/Drawer';
import Logo from '../UI/Logo';
import AccountMenu from './AccountMenu';
import CategoryList from './CategoryList';
import DeliveryLocation from './DeliveryLocation';
import Search from './Search';

const Header = () => {
  const { cartTotalQty } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <p className="bg-brand-800 px-4 py-2 text-center text-sm text-white">
        Free delivery from ₹{FREE_DELIVERY_FROM}. Smaller orders ship for ₹{DELIVERY_CHARGE}.
      </p>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="shop-width flex flex-wrap items-center gap-x-2 gap-y-2 py-3 md:flex-nowrap md:gap-x-4">
          <button type="button" onClick={() => setMenuOpen(true)} className="icon-btn -ml-2 lg:hidden" aria-label="All categories"><Menu className="h-6 w-6" /></button>
          <Logo />
          <div className="hidden lg:block"><DeliveryLocation /></div>
          <div className="order-last w-full md:order-none"><Search /></div>
          <nav aria-label="Account" className="ml-auto flex shrink-0 items-center">
            <AccountMenu />
            <Link to="/orders" className="hidden min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold hover:bg-mist lg:flex">
              <Package className="h-5 w-5" aria-hidden="true" />Orders
            </Link>
            <Link to="/Cart" aria-label={`Cart, ${cartTotalQty} items`} className="icon-btn relative">
              <ShoppingCart className="h-6 w-6" aria-hidden="true" />
              {cartTotalQty > 0 && (
                <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-marigold px-1 text-xs font-bold text-brand-900">{cartTotalQty}</span>
              )}
            </Link>
          </nav>
        </div>
        <nav aria-label="Categories" className="hidden lg:block">
          <ul className="shop-width flex items-center gap-1 pb-2 text-sm">
            <li>
              <button type="button" onClick={() => setMenuOpen(true)} className="-ml-3 flex items-center gap-2 rounded-full px-3 py-1.5 font-semibold hover:bg-mist">
                <Menu className="h-4 w-4" aria-hidden="true" />All categories
              </button>
            </li>
            {popularCategories.map((category) => (
              <li key={category}>
                <NavLink to={`/${category}`} className={({ isActive }) => `block rounded-full px-3 py-1.5 hover:bg-mist ${isActive ? 'bg-brand-50 font-semibold text-brand-700' : 'text-muted'}`}>
                  {categoryName(category)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      {menuOpen && (
        <Drawer title="Categories" onClose={() => setMenuOpen(false)}>
          <CategoryList onChoose={() => setMenuOpen(false)} />
        </Drawer>
      )}
    </>
  );
};

export default Header;
