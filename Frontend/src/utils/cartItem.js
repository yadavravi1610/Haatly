export const toCartItem = (product, quantity) => {
  const { id, title, price, category, thumbnail, brand = '', discountPercentage, rating, stock } = product;
  return { id, title, price, category, thumbnail, brand, discountPercentage, rating, stock, quantity };
};

// Two categories can have a product with the same title
export const isSameProduct = (a, b) => a.title === b.title && a.category === b.category;
