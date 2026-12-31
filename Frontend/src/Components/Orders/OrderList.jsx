import { Link } from 'react-router-dom';
import { paymentNames, paymentStates } from '../../constants';
import { formatAddress, formatPrice, productPath } from '../../utils/format';
import { imageUrl, SMALL } from '../../utils/imageUrl';

const formatDate = (date) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

const OrderList = ({ orders, empty, saving, onClose }) => {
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
        <li key={order.id} className="panel">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-4">
            <p className="break-words text-sm text-muted">Placed {formatDate(order.createdAt)}, {order.number}</p>
            <p className="text-lg font-bold">{formatPrice(order.total)}</p>
          </div>
          <ul className="flex flex-col gap-4">
            {order.items.map((item) => (
              <li key={item.product} className="flex items-center gap-4">
                <Link to={productPath(item)} className="h-20 w-20 shrink-0 rounded-2xl bg-mist p-2">
                  <img src={imageUrl(item.thumbnail, SMALL)} alt="" className="h-full w-full object-contain" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={productPath(item)} className="font-semibold hover:underline">{item.title}</Link>
                  <p className="text-sm text-muted">Quantity {item.quantity}</p>
                </div>
                <p>{formatPrice(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-line pt-4">
            <span className="font-semibold">Deliver to {order.address.name}</span><br />{formatAddress(order.address)}
          </p>
          <p className="mt-2 text-muted">{paymentNames[order.paymentMethod]}{paymentStates[order.paymentStatus] && `, ${paymentStates[order.paymentStatus]}`}{order.delivery > 0 && `, delivery ${formatPrice(order.delivery)}`}</p>
          {onClose && (
            <div className="mt-4 flex gap-5">
              <button type="button" disabled={saving} onClick={() => onClose(order, 'cancelled')} className="link">Cancel order</button>
              <button type="button" disabled={saving} onClick={() => onClose(order, 'returned')} className="link">Return</button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};

export default OrderList;
