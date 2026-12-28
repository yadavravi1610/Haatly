import { useState } from 'react';
import { PackageSearch, SlidersHorizontal } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import CategoryList from '../Components/Header/CategoryList';
import ProductCard from '../Components/Products/ProductCard';
import Drawer from '../Components/UI/Drawer';
import Message from '../Components/UI/Message';
import { useProducts } from '../hooks/useProducts';
import { categoryName } from '../utils/format';
import { matchesSearch } from '../utils/search';

const PAGE_SIZE = 24;

const priceRanges = [
  { id: '0-1000', label: 'Under ₹1,000' },
  { id: '1000-5000', label: '₹1,000 to ₹5,000' },
  { id: '5000-25000', label: '₹5,000 to ₹25,000' },
  { id: '25000-', label: 'Over ₹25,000' },
];

const ratings = [
  { id: '4', label: '4 stars and up' },
  { id: '3', label: '3 stars and up' },
];

const sorting = {
  lowToHigh: (a, b) => a.price - b.price,
  highToLow: (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
  discount: (a, b) => b.discountPercentage - a.discountPercentage,
};

const Choices = ({ legend, name, options, value, onChange }) => (
  <fieldset>
    <legend className="mb-2 font-display text-lg font-bold">{legend}</legend>
    {[{ id: '', label: 'Any' }, ...options].map(({ id, label }) => (
      <label key={id} className="flex min-h-9 cursor-pointer items-center gap-3">
        <input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} className="h-4 w-4 accent-brand-700" />{label}
      </label>
    ))}
  </fieldset>
);

const ProductList = ({ products }) => {
  const [shown, setShown] = useState(PAGE_SIZE);
  return (
    <>
      <h2 className="sr-only">Products</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
        {products.slice(0, shown).map((product) => <li key={product.id}><ProductCard product={product} /></li>)}
      </ul>
      {shown < products.length && (
        <div className="mt-10 text-center">
          <button type="button" onClick={() => setShown(shown + PAGE_SIZE)} className="btn-outline">Show more</button>
          <p className="mt-2 text-sm text-muted">Showing {shown} of {products.length}</p>
        </div>
      )}
    </>
  );
};

const Products = () => {
  const allProducts = useProducts();
  const { category } = useParams();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The choices are kept in the address, so Back, reload and sharing a link all work
  const { q = '', price = '', rating = '', sort = '' } = Object.fromEntries(params);
  const choose = (name) => (value) => {
    setParams((old) => {
      const next = new URLSearchParams(old);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    }, { preventScrollReset: true });
  };

  const inCategory = category ? allProducts.filter((product) => product.category === category) : allProducts;
  if (inCategory.length === 0) {
    return (
      <Message icon={PackageSearch} title="Page not found">
        <p>There is no category called “{category}”.</p>
        <Link to="/allProducts" className="btn-primary">See all products</Link>
      </Message>
    );
  }

  const [min, max] = price.split('-').map(Number);
  const products = inCategory.filter((product) =>
    matchesSearch(product, q)
    && (!price || (product.price >= min && (!max || product.price < max)))
    && (!rating || product.rating >= Number(rating)));
  if (sorting[sort]) products.sort(sorting[sort]);

  const title = q ? `Results for “${q}”` : category ? categoryName(category) : 'All products';
  const active = [price, rating].filter(Boolean).length;
  const filters = (
    <div className="flex flex-col gap-7">
      <Choices legend="Price" name="price" options={priceRanges} value={price} onChange={choose('price')} />
      <Choices legend="Rating" name="rating" options={ratings} value={rating} onChange={choose('rating')} />
    </div>
  );

  return (
    <main className="shop-width grid gap-10 pt-8 lg:grid-cols-[14rem_1fr]">
      <aside className="hidden lg:block" aria-label="Filters">
        {filters}
        <h2 className="mb-2 mt-8 text-lg font-bold">Categories</h2>
        <div className="-ml-3"><CategoryList /></div>
      </aside>
      <div className="min-w-0">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
            <p role="status" className="mt-1 text-muted">{products.length} {products.length === 1 ? 'product' : 'products'}</p>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <button type="button" onClick={() => setFiltersOpen(true)} className="btn-outline lg:hidden">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />Filters{active > 0 && ` (${active})`}
            </button>
            <select aria-label="Sort products" value={sort} onChange={(event) => choose('sort')(event.target.value)} className="field min-w-0 flex-1 sm:w-56">
              <option value="">Sort: featured</option>
              <option value="lowToHigh">Price: low to high</option>
              <option value="highToLow">Price: high to low</option>
              <option value="rating">Highest rated</option>
              <option value="discount">Biggest discount</option>
            </select>
          </div>
        </div>
        {products.length > 0
          ? <ProductList key={`${category}?${params}`} products={products} />
          : (
            <div className="rounded-2xl bg-mist px-6 py-14 text-center">
              <p className="mb-4 text-lg font-semibold">Nothing matches these choices.</p>
              <button type="button" onClick={() => setParams({})} className="btn-primary">Clear search and filters</button>
            </div>
          )}
      </div>
      {filtersOpen && (
        <Drawer title="Filters" onClose={() => setFiltersOpen(false)}>
          {filters}
          <button type="button" onClick={() => setFiltersOpen(false)} className="btn-primary mt-8 w-full">Show {products.length} products</button>
        </Drawer>
      )}
    </main>
  );
};

export default Products;
