import { createSlice } from '@reduxjs/toolkit'
import { isSameProduct } from '../utils/cartItem'

const initialState = {
  products: [],
  userInfo: null,
  isAuthenticated: false,
  buyNowProduct: null,
  orders: [],
  cancelOrders: [],
  returnOrders: [],
};

export const shopSlice = createSlice({
  name: 'shop',
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const product = state.products.find((product) => isSameProduct(product, action.payload));
      if (product) {
        product.quantity += action.payload.quantity;
      } else {
        state.products.push(action.payload);
      }
    },
    deleteProduct: (state, action) => {
      state.products = state.products.filter((product) => !isSameProduct(product, action.payload));
    },
    resetCart: (state) => {
      state.products = [];
    },
    setQuantity: (state, action) => {
      const product = state.products.find((product) => isSameProduct(product, action.payload));
      if (product) product.quantity = Math.max(1, action.payload.quantity);
    },

    // UserInfo Reducers Start Here
    setUserInfo: (state, action) => {
      state.userInfo = action.payload;
    },
    userSignOut: (state) => {
      state.userInfo = null;
    },

    // User Authentication
    setUserAuthentication: (state, action) => {
      state.isAuthenticated = action.payload;
    },

    // Buy Now Product Reducers
    buyNow: (state, action) => {
      state.buyNowProduct = action.payload;
    },
    resetBuyNowProduct: (state) => {
      state.buyNowProduct = null;
    },

    addToOrders: (state, action) => {
      state.orders = action.payload;
    },
    resetOrders: (state) => {
      state.orders = [];
    },

    addTocancelOrders: (state, action) => {
      state.cancelOrders = action.payload;
    },

    resetCancelOrders: (state) => {
      state.cancelOrders = [];
    },


    addToreturnOrders: (state, action) => {
      state.returnOrders = action.payload;
    },

    resetReturnOrders: (state) => {
      state.returnOrders = [];
    },

  },
})

export const { addToCart, deleteProduct, resetCart, setQuantity, setUserInfo, userSignOut, setUserAuthentication, buyNow, resetBuyNowProduct, addToOrders, resetOrders, addToreturnOrders, addTocancelOrders, resetCancelOrders, resetReturnOrders } = shopSlice.actions;

export default shopSlice.reducer;