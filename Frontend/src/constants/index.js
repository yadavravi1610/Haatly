export const FREE_DELIVERY_FROM = 499;
export const DELIVERY_CHARGE = 40;

export const deliveryCharge = (total) => (total < FREE_DELIVERY_FROM ? DELIVERY_CHARGE : 0);

export const paymentNames = { cod: 'Cash on delivery', online: 'Online payment' };
export const paymentStates = { paid: 'paid', refund_due: 'your refund is on its way', refunded: 'refunded' };

export const categoryGroups = [
  { name: 'Electronics', categories: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'] },
  { name: 'Women', categories: ['womens-dresses', 'tops', 'womens-bags', 'womens-shoes', 'womens-jewellery', 'womens-watches'] },
  { name: 'Men', categories: ['mens-shirts', 'mens-shoes', 'mens-watches', 'sunglasses'] },
  { name: 'Beauty', categories: ['beauty', 'skin-care', 'fragrances'] },
  { name: 'Home', categories: ['furniture', 'home-decoration', 'kitchen-accessories', 'groceries'] },
  { name: 'Sports and motors', categories: ['sports-accessories', 'motorcycle', 'vehicle'] },
];

export const popularCategories = ['smartphones', 'laptops', 'womens-dresses', 'mens-shirts', 'beauty', 'furniture', 'groceries', 'sunglasses'];

export const states = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman & Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttarakhand', 'Uttar Pradesh', 'West Bengal',
];
