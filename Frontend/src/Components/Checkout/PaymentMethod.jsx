import { paymentNames } from '../../constants';
import { useAddress } from '../../context/userAddressContext';

// Online payment is switched on when Razorpay is connected
const methods = [
  { id: 'cod', name: paymentNames.cod, note: 'Pay when your order arrives.' },
  { id: 'online', name: 'Card, UPI or net banking', note: 'Coming soon.', disabled: true },
];

const PaymentMethod = () => {
  const { selectedPayment, updateSelectedPayment } = useAddress();
  return (
    <fieldset className="panel">
      <legend className="sr-only">Payment</legend>
      <h2 className="mb-4 text-xl font-bold">Payment</h2>
      <div className="flex flex-col gap-3">
        {methods.map(({ id, name, note, disabled }) => (
          <label key={id} className={`flex items-start gap-3 rounded-xl border p-4 ${selectedPayment === id ? 'border-brand-700 bg-brand-50' : 'border-line'} ${disabled ? 'cursor-not-allowed bg-mist text-muted' : 'cursor-pointer'}`}>
            <input type="radio" name="payment" checked={selectedPayment === id} disabled={disabled} onChange={() => updateSelectedPayment(id)} className="mt-1 h-4 w-4 accent-brand-700" />
            <span><span className="block font-semibold">{name}</span><span className="text-muted">{note}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

export default PaymentMethod;
