const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatPrice = (amount) => rupees.format(amount);

// The price before the discount
export const originalPrice = ({ price, discountPercentage = 0 }) => Math.round(price / (1 - discountPercentage / 100));

// "womens-dresses" becomes "Women's dresses"
export const categoryName = (category) => {
  const words = category.replace(/^(wo)?mens-/, (match) => match.replace('s-', "'s ")).replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const productPath = ({ category, title }) => `/${category}/${encodeURIComponent(title)}`;

export const formatAddress = ({ address, area, landmark, city, state, pincode }) =>
  [address, area, landmark, city, state, pincode].filter(Boolean).join(', ');
