import { initializeApp } from 'firebase/app';

// Firebase only runs the Google and Facebook windows. The accounts are in our own database.
// These values are public: they name the project, they do not open it.
const firebaseConfig = {
  apiKey: 'AIzaSyCb9J-iMD2ozBo_XOpiTuOxBA8TyZAePEI',
  authDomain: 'fir-d5c36.firebaseapp.com',
  projectId: 'fir-d5c36',
  storageBucket: 'fir-d5c36.appspot.com',
  messagingSenderId: '651391915109',
  appId: '1:651391915109:web:665924c03559e9df8ca28c',
};

export const app = initializeApp(firebaseConfig);
