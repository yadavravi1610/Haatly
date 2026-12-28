import { Link } from 'react-router-dom';
import { useCart } from '../../context/userCartContext';

const CartNotice = () => {
  const { notice } = useCart();
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center">
      {notice && (
        <p className="pointer-events-auto flex max-w-md items-center gap-4 rounded-2xl bg-ink px-5 py-3 text-white shadow-xl">
          <span>{notice.text}</span>
          {!notice.error && <Link to="/Cart" className="shrink-0 font-semibold text-marigold hover:underline">View cart</Link>}
        </p>
      )}
    </div>
  );
};

export default CartNotice;
