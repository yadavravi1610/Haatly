// localStorage for redux-persist. Its own "redux-persist/lib/storage" is an old CommonJS
// module that does not import correctly in the Vite production build.
const storage = {
  getItem: async (key) => localStorage.getItem(key),
  setItem: async (key, value) => localStorage.setItem(key, value),
  removeItem: async (key) => localStorage.removeItem(key),
}

export default storage
