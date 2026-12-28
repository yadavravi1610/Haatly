import axios from 'axios';
import { getAuth } from 'firebase/auth';
import '../firebase.config';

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

// Requests for the signed-in user. Firebase gives the token, the backend checks it.
const request = async (method, path, data) => {
  const auth = getAuth();
  await auth.authStateReady();
  const token = await auth.currentUser?.getIdToken();
  const response = await axios.request({ method, url: `${API}${path}`, data, headers: { Authorization: `Bearer ${token}` } });
  return response.data;
};

// False for a password account whose email code has not been entered yet
export const fetchVerified = async () => (await request('get', '/account')).verified;
// The code for an account that was made without one
export const accountCode = {
  send: () => request('post', '/account/otp'),
  verify: (email, code) => request('post', '/account/verify', { code }),
};
// The code for a new account. It comes before the account, so there is no token yet.
export const signupCode = {
  send: (email) => axios.post(`${API}/signup/otp`, { email }),
  verify: async (email, code) => (await axios.post(`${API}/signup/verify`, { email, code })).data.ticket,
};
// Shows the backend the ticket that the right sign-up code gave
export const confirmAccount = (ticket) => request('post', '/account/confirm', { ticket });
export const saveAccount = (details) => request('put', '/account', details);

export const fetchCart = async () => (await request('get', '/cart')).items;
export const addToSavedCart = async (items) => (await request('post', '/cart', { items })).items;
export const setSavedQuantity = async (id, quantity) => (await request('patch', `/cart/${id}`, { quantity })).items;
export const removeFromSavedCart = async (id) => (await request('delete', `/cart/${id}`)).items;
export const clearSavedCart = async () => (await request('delete', '/cart')).items;

export const fetchAddresses = async () => (await request('get', '/addresses')).addresses;
export const saveAddress = async (address) => (await request('post', '/addresses', address)).addresses;
export const removeAddress = async (id) => (await request('delete', `/addresses/${id}`)).addresses;

export const fetchOrders = async () => (await request('get', '/orders')).orders;
export const placeOrder = async (order) => (await request('post', '/orders', order)).order;
export const updateOrder = async (id, status) => (await request('patch', `/orders/${id}`, { status })).order;

// The backend explains what the user can fix (4xx). Anything else gets the given text.
export const errorText = (error, fallback) => {
  const { status, data } = error.response ?? {};
  return status < 500 && data?.message ? data.message.replace(/\.?$/, '.') : fallback;
};
