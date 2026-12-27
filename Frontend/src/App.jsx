import Footer from './Components/Footer/Footer'
import Header from './Components/Header/Header';
import HeaderBottom from './Components/Header/HeaderBottom';
import ErrorPage from './Pages/Error';
import { createBrowserRouter, RouterProvider, Outlet, ScrollRestoration, } from "react-router-dom";
import { productsData } from "./api/api";
import Home from './Pages/Home';
import Login from './Pages/Login';
import SignUp from './Pages/Signup';
import Cart from './Pages/Cart';
import Orders from './Pages/Orders';
import Products from './Pages/Products';
import ProductDetails from './Pages/ProductDetails';
import { UserCartProvider } from './context/userCartContext';
import { UserAddressProvider } from './context/userAddressContext';
import Checkout from './Pages/Checkout';
import ForgotPassword from './Pages/ForgotPassword';
import { UserOrdersProvider } from './context/userOrderContext';

const Layout = () => {
  return (
    <>
      <Header />
      <HeaderBottom />
      <ScrollRestoration />
      <Outlet />
      <Footer />
    </>
  );
}
function App() {

  const router = createBrowserRouter([
    {
      path: "/",
      element: <Layout />,
      loader: productsData,
      errorElement: <ErrorPage />,
      children: [
        {
          index: true,
          loader: productsData,
          element: <Home />,
        },
        {
          path: "/allProducts",
          loader: productsData,
          children: [
            {
              index: true,
              loader: productsData,
              element: <Products />
            },
            {
              path: ":title",
              loader: productsData,
              element: <ProductDetails />,
            },
          ]
        },
        {
          path: ':category',
          children: [
            {
              index: true,
              loader: productsData,
              element: <Products />,
            },
            {
              path: ":title",
              loader: productsData,
              element: <ProductDetails />,
            },
          ],
        },
        {
          path: "/Cart",
          loader: productsData,
          element: <Cart />
        },
        {
          path: "/orders",
          loader: productsData,
          element: <Orders />
        },
      ],
    },
    {
      path: "/Login",
      children: [
        {
          index: true,
          element: <Login />
        },
        {
          path: "forgotPassword",
          element: <ForgotPassword />,
        },

      ],
    },

    {
      path: "/createAccount",
      element: <SignUp />,
    },
    {
      path: "/checkout",
      element: <Checkout />,
    },
  ])


  return (
    <UserOrdersProvider>
      <UserCartProvider>
        < UserAddressProvider>
          <div className='overflow-x-hidden'>
            <RouterProvider router={router} />
          </div>
        </UserAddressProvider>
      </UserCartProvider>
    </UserOrdersProvider>
  );
}

export default App;


