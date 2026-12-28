import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductCard from '../Products/ProductCard';

const ProductsSlider = ({ title, products, link }) => {
  const row = useRef(null);
  const scroll = (direction) => row.current.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <section className="shop-width py-8" aria-label={title}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
        <div className="flex items-center gap-1">
          {link && <Link to={link} className="link mr-2 whitespace-nowrap">See all</Link>}
          <button type="button" onClick={() => scroll(-1)} className="icon-btn hidden border border-line md:inline-flex" aria-label={`${title}: previous`}><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={() => scroll(1)} className="icon-btn hidden border border-line md:inline-flex" aria-label={`${title}: next`}><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
      <ul ref={row} className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:scroll-px-0 sm:gap-5 sm:px-0">
        {products.map((product) => (
          <li key={product.id} className="w-44 shrink-0 snap-start sm:w-56"><ProductCard product={product} /></li>
        ))}
      </ul>
    </section>
  );
};

export default ProductsSlider;
