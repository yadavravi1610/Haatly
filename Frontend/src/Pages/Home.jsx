import { Link } from 'react-router-dom';
import ProductsSlider from '../Components/Home/ProductSlider';
import { categoryGroups } from '../constants';
import { useProducts } from '../hooks/useProducts';
import { categoryName, productPath } from '../utils/format';
import { CARD, imageUrl } from '../utils/imageUrl';

const heroTiles = [
  { category: 'furniture', style: 'col-span-2 aspect-[2/1] bg-marigold' },
  { category: 'womens-bags', style: 'aspect-square bg-white' },
  { category: 'smartphones', style: 'aspect-square bg-brand-200' },
];

const Home = () => {
  const products = useProducts();
  const available = products.filter((product) => product.stock > 0);
  const top = (list, field) => [...list].sort((a, b) => b[field] - a[field]);
  const best = (category) => top(available.filter((product) => product.category === category), 'rating')[0];
  const tiles = categoryGroups.flatMap(({ categories }) => categories.slice(0, 2)).map((category) => ({ category, product: best(category) })).filter(({ product }) => product);

  return (
    <main>
      <section className="bg-brand-700 text-white">
        <div className="shop-width grid items-center gap-10 py-10 md:grid-cols-2 md:py-12">
          <div>
            <h1 className="max-w-lg text-balance text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">The whole haat, on one page.</h1>
            <p className="mt-5 max-w-md text-lg text-brand-100">Phones, dresses, sofas and groceries: {products.length} products to browse, compare and add to your cart.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/allProducts" className="btn bg-marigold text-brand-900 hover:bg-white">Shop all products</Link>
              <Link to="/allProducts?sort=discount" className="btn border border-white/50 hover:bg-white/10">See the biggest discounts</Link>
            </div>
          </div>
          <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
            {heroTiles.map(({ category, style }) => {
              const product = best(category);
              return product && (
                <Link key={category} to={productPath(product)} className={`${style} overflow-hidden rounded-3xl p-3`}>
                  <img src={imageUrl(product.thumbnail, CARD)} alt={product.title} width="300" height="300" className="h-full w-full object-contain transition-transform duration-300 hover:scale-105" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="shop-width pb-4 pt-12" aria-label="Shop by category">
        <h2 className="mb-5 text-2xl font-bold sm:text-3xl">Shop by category</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">
          {tiles.map(({ category, product }) => (
            <li key={category}>
              <Link to={`/${category}`} className="group block text-center">
                <span className="block aspect-square overflow-hidden rounded-2xl bg-mist p-3 group-hover:bg-brand-50">
                  <img src={imageUrl(product.thumbnail, CARD)} alt="" loading="lazy" width="300" height="300" className="h-full w-full object-contain" />
                </span>
                <span className="mt-2 block text-sm font-semibold sm:text-base">{categoryName(category)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <ProductsSlider title="Biggest discounts" products={top(available, 'discountPercentage').slice(0, 12)} link="/allProducts?sort=discount" />
      <ProductsSlider title="Rated highest" products={top(available, 'rating').slice(0, 12)} link="/allProducts?sort=rating" />
    </main>
  );
};

export default Home;
