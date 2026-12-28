import { deliveryCharge } from '../../constants';
import { formatPrice } from '../../utils/format';

const Totals = ({ quantity, total }) => {
  const delivery = deliveryCharge(total);
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-2">
      <dt className="text-muted">Items ({quantity})</dt><dd className="text-right">{formatPrice(total)}</dd>
      <dt className="text-muted">Delivery</dt><dd className="text-right">{delivery ? formatPrice(delivery) : 'Free'}</dd>
      <dt className="mt-2 border-t border-line pt-3 text-lg font-bold">Total</dt>
      <dd className="mt-2 border-t border-line pt-3 text-right text-lg font-bold">{formatPrice(total + delivery)}</dd>
    </dl>
  );
};

export default Totals;
