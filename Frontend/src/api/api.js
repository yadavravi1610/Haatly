import axios from 'axios';

// DummyJSON prices are in US dollars. They are shown in rupees at this fixed rate
// until the products come from our own database.
const USD_TO_INR = 85;

const FIELDS = [
  'title', 'category', 'price', 'rating', 'description', 'brand', 'discountPercentage', 'stock',
  'thumbnail', 'images', 'reviews', 'shippingInformation', 'returnPolicy', 'warrantyInformation',
].join(',');

const toProduct = (product) => ({
  ...product,
  price: Math.round(product.price * USD_TO_INR),
  brand: product.brand ?? '', // Firestore refuses undefined, and some products have no brand
  reviews: (product.reviews ?? []).map(({ rating, comment, reviewerName, date }) => ({ rating, comment, reviewerName, date })),
});

export async function productsData() {
  const { data } = await axios.get(`https://dummyjson.com/products?limit=0&select=${FIELDS}`);
  return data.products.map(toProduct);
}
