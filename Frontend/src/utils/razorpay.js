const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

let loading;

// Loads Razorpay's payment window, only when someone wants to pay online
export const loadRazorpay = () => {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.onload = resolve;
    script.onerror = () => {
      loading = undefined; // so that the next click tries again
      script.remove();
      reject(new Error('The payment window could not be loaded'));
    };
    document.head.append(script);
  });
  return loading;
};

// Opens the window. Gives the proof of the payment, or null when the visitor closes it.
export const pay = ({ key, orderId, amount }, { name, email, mobile }) =>
  new Promise((resolve) => {
    new window.Razorpay({
      key,
      amount,
      currency: 'INR',
      order_id: orderId,
      name: 'Haatly',
      prefill: { name, email, contact: `+91${mobile}` },
      theme: { color: '#0E5A40' },
      handler: ({ razorpay_payment_id: paymentId, razorpay_signature: signature }) => resolve({ paymentId, signature }),
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
