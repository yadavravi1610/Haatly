import { useMemo, useRef, useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useProducts } from '../../hooks/useProducts';
import { useDismiss } from '../../hooks/useDismiss';
import { matchesSearch } from '../../utils/search';
import { categoryName, formatPrice, productPath } from '../../utils/format';
import { imageUrl, SMALL } from '../../utils/imageUrl';

const Search = () => {
  const products = useProducts();
  const navigate = useNavigate();
  const box = useRef(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  useDismiss(box, open, () => setOpen(false));

  const query = text.trim();
  const results = useMemo(
    () => (query.length > 1 ? products.filter((product) => matchesSearch(product, query)).slice(0, 6) : []),
    [products, query],
  );

  const close = () => {
    setOpen(false);
    setText('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!query) return;
    navigate(`/allProducts?q=${encodeURIComponent(query)}`);
    close();
  };

  return (
    <form ref={box} role="search" onSubmit={handleSubmit} className="relative w-full">
      <SearchIcon className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-muted" aria-hidden="true" />
      <input
        type="search" value={text} aria-label="Search products" placeholder="Search phones, dresses, furniture"
        onChange={(event) => { setText(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        className="h-11 w-full rounded-full border border-line bg-mist pl-12 pr-4 text-base placeholder:text-muted focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
      />
      {open && query.length > 1 && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          {results.length === 0 ? <p className="p-4 text-muted">No products match “{query}”.</p> : (
            <ul>
              {results.map((product) => (
                <li key={product.id}>
                  <Link to={productPath(product)} onClick={close} className="flex items-center gap-3 px-4 py-2 hover:bg-mist focus:bg-mist">
                    <img src={imageUrl(product.thumbnail, SMALL)} alt="" className="h-11 w-11 rounded-lg bg-mist object-contain" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{product.title}</span>
                      <span className="text-sm text-muted">{categoryName(product.category)}</span>
                    </span>
                    <span className="font-semibold">{formatPrice(product.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
};

export default Search;
