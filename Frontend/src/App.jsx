import { useState } from 'react';
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration } from 'react-router-dom';
import { fetchProducts } from './api/api';
import Footer from './Components/Footer/Footer';
import Header from './Components/Header/Header';
import CartNotice from './Components/UI/CartNotice';
import { UserAddressProvider } from './context/userAddressContext';
import { UserCartProvider } from './context/userCartContext';
import { useSession } from './hooks/useSession';
import Cart from './Pages/Cart';
import Checkout from './Pages/Checkout';
import ErrorPage from './Pages/Error';
import ForgotPassword from './Pages/ForgotPassword';
import Home from './Pages/Home';
import NotFound from './Pages/NotFound';
import Orders from './Pages/Orders';
import ProductDetails from './Pages/ProductDetails';
import Products from './Pages/Products';
import SignUp from './Pages/Signup';

// Every first page of a visit has the key "default", so its path is used instead
const scrollKey = ({ key, pathname }) => (key === 'default' ? pathname : key);

const Layout = () => (
  <>
    <Header />
    <Outlet />
    <Footer />
    <CartNotice />
    <ScrollRestoration getKey={scrollKey} />
  </>
);

const Loading = () => (
  <p role="status" className="flex min-h-screen items-center justify-center font-display text-2xl font-bold text-brand-700">Opening Haatly…</p>
);

const routes = [
  {
    id: 'shop',
    path: '/',
    element: <Layout />,
    errorElement: <ErrorPage />,
    loader: () => fetchProducts(),
    shouldRevalidate: () => false, // the catalogue is loaded once, not on every page
    children: [
      { index: true, element: <Home /> },
      { path: 'allProducts', element: <Products /> },
      { path: 'allProducts/:title', element: <ProductDetails /> },
      { path: 'Cart', element: <Cart /> },
      { path: 'orders', element: <Orders /> },
      { path: ':category', element: <Products /> },
      { path: ':category/:title', element: <ProductDetails /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    errorElement: <ErrorPage />,
    children: [
      // Loaded when it is opened: only this page needs Firebase, which is large
      { path: '/Login', lazy: async () => ({ Component: (await import('./Pages/Login')).default }) },
      { path: '/Login/forgotPassword', element: <ForgotPassword /> },
      { path: '/createAccount', element: <SignUp /> },
      { path: '/checkout', element: <Checkout /> },
    ],
  },
];

const App = () => {
  useSession();
  const [router] = useState(() => createBrowserRouter(routes));
  return (
    <UserCartProvider>
      <UserAddressProvider>
        <RouterProvider router={router} fallbackElement={<Loading />} />
      </UserAddressProvider>
    </UserCartProvider>
  );
};

export default App;
