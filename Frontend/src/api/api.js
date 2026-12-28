import axios from 'axios';

// Empty while developing: Vite passes /api on to the backend (see vite.config.js)
const API = `${import.meta.env.VITE_API_URL ?? ''}/api`;

// All products, with what the cards, the search and the filters need
export async function fetchProducts() {
  const { data } = await axios.get(`${API}/products`);
  return data.products;
}

// One product, with its description, images and reviews too
export async function fetchProduct(id) {
  const { data } = await axios.get(`${API}/products/${id}`);
  return data.product;
}
