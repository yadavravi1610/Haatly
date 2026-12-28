import { Link } from 'react-router-dom';
import { formatAddress, formatPrice, productPath } from '../../utils/format';

const formatDate = (date) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

const OrderList = ({ orders, empty, saving, onMove }) => {
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl bg-mist px-6 py-14 text-center">
        <p className="mb-4 text-lg font-semibold">{empty}</p>
        <Link to="/allProducts" className="btn-primary">Browse products</Link>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-4">
      {orders.map((order) => (
        <li key={order.uniqueNumber} className="panel flex flex-col gap-5 sm:flex-row">
          <Link to={productPath(order)} className="h-28 w-28 shrink-0 rounded-2xl bg-mist p-2">
            <img src={order.thumbnail} alt="" className="h-full w-full object-contain" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <Link to={productPath(order)} className="text-lg font-semibold hover:underline">{order.title}</Link>
              <p className="text-lg font-bold">{formatPrice(order.price * order.quantity)}</p>
            </div>
            <p className="mt-1 text-muted">Quantity {order.quantity}, {order.paymentMethod}</p>
            <p className="mt-3"><span className="font-semibold">Deliver to {order.address.name}</span><br />{formatAddress(order.address)}</p>
            <p className="mt-3 break-words text-sm text-muted">Placed {formatDate(order.date)}, {order.uniqueNumber}</p>
            {onMove && (
              <div className="mt-4 flex gap-5">
                <button type="button" disabled={saving} onClick={() => onMove(order, 'cancelOrders')} className="link">Cancel order</button>
                <button type="button" disabled={saving} onClick={() => onMove(order, 'returnOrders')} className="link">Return</button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

export default OrderList;
