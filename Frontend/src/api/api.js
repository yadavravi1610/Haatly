import axios from 'axios';
import { endSession, getToken } from '../utils/session';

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

// Signing up, signing in and a new password. These need no token.
const auth = async (path, data) => (await axios.post(`${API}/auth/${path}`, data)).data;

export const sendSignupCode = (email) => auth('signup/otp', { email });
export const createAccount = (details) => auth('signup', details);
export const sendResetCode = (email) => auth('password/otp', { email });
export const resetPassword = (details) => auth('password', details);
// Both answer with { token, user }
export const signIn = (email, password) => auth('login', { email, password });
export const signInWithProvider = (firebaseToken) => auth('provider', { token: firebaseToken });

// Requests for the signed-in user
const request = async (method, path, data) => {
  const token = getToken();
  try {
    const response = await axios.request({ method, url: `${API}${path}`, data, headers: { Authorization: `Bearer ${token}` } });
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) endSession(token);
    throw error;
  }
};

export const fetchCart = async () => (await request('get', '/cart')).items;
export const addToSavedCart = async (items) => (await request('post', '/cart', { items })).items;
export const setSavedQuantity = async (id, quantity) => (await request('patch', `/cart/${id}`, { quantity })).items;
export const removeFromSavedCart = async (id) => (await request('delete', `/cart/${id}`)).items;
export const clearSavedCart = async () => (await request('delete', '/cart')).items;

export const fetchAddresses = async () => (await request('get', '/addresses')).addresses;
export const saveAddress = async (address) => (await request('post', '/addresses', address)).addresses;
export const removeAddress = async (id) => (await request('delete', `/addresses/${id}`)).addresses;

export const fetchOrders = async () => (await request('get', '/orders')).orders;
// Answers with { order }, and for an online order also { payment } for the payment window
export const placeOrder = (order) => request('post', '/orders', order);
export const confirmPayment = async (id, proof) => (await request('post', `/orders/${id}/payment`, proof)).order;
export const updateOrder = async (id, status) => (await request('patch', `/orders/${id}`, { status })).order;

// The backend explains what the user can fix (4xx). Anything else gets the given text.
export const errorText = (error, fallback) => {
  const { status, data } = error.response ?? {};
  return status < 500 && data?.message ? data.message.replace(/\.?$/, '.') : fallback;
};
