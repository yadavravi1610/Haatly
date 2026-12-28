export const toCartItem = (product, quantity) => {
  const { id, title, price, description, category, images, thumbnail, brand = '', discountPercentage, rating, stock } = product;
  return { id, title, price, description, category, images, thumbnail, brand, discountPercentage, rating, stock, quantity };
};
