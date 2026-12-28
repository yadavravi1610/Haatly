import { useRouteLoaderData } from 'react-router-dom';

// The catalogue is loaded once, by the layout route in App.jsx
export const useProducts = () => useRouteLoaderData('shop');
