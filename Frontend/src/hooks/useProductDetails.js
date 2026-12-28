import { useEffect, useState } from 'react';
import { fetchProduct } from '../api/api';

// The parts of a product that the catalogue leaves out. They are null until they arrive.
export const useProductDetails = (id) => {
  const [details, setDetails] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    fetchProduct(id)
      .then((product) => { if (current) setDetails(product); })
      .catch((error) => {
        console.error('Error loading the product details:', error);
        if (current) setFailed(true);
      });
    return () => { current = false; };
  }, [id]);

  return { details, failed };
};
