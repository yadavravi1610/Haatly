// Every word of the search must appear in the product
export const matchesSearch = ({ title, category, brand }, query) => {
  const text = `${title} ${category.replace(/-/g, ' ')} ${brand}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
};
