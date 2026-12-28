import { useCallback, useRef, useState } from 'react';
import { User } from 'lucide-react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { useDismiss } from '../../hooks/useDismiss';
import { useLogout } from '../../hooks/useLogout';

const AccountMenu = () => {
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const userInfo = useSelector((state) => state.shop.userInfo);
  const { pathname } = useLocation();
  const logout = useLogout();
  useDismiss(box, open, close);

  if (!userInfo) {
    return (
      <Link to="/Login" state={{ from: pathname }} className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-semibold hover:bg-mist">
        <User className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="max-sm:sr-only">Sign in</span>
      </Link>
    );
  }
  const name = userInfo.name || userInfo.email;
  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} aria-label="Your account" onClick={() => setOpen(!open)} className="icon-btn">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-sm font-bold uppercase text-white">{name.charAt(0)}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-64 rounded-2xl border border-line bg-white p-2 shadow-xl">
          <p className="truncate px-3 pt-2 font-semibold">{name}</p>
          <p className="truncate px-3 pb-2 text-sm text-muted">{userInfo.email}</p>
          <Link to="/orders" onClick={close} className="block rounded-xl px-3 py-2.5 hover:bg-mist">Your orders</Link>
          <button type="button" onClick={logout} className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-mist">Sign out</button>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
