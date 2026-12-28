import { useState } from 'react';
import { PackageSearch, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductsSlider from '../Components/Home/ProductSlider';
import Message from '../Components/UI/Message';
import Price from '../Components/UI/Price';
import QuantityPicker from '../Components/UI/QuantityPicker';
import Rating from '../Components/UI/Rating';
import { useCart } from '../context/userCartContext';
import { useProducts } from '../hooks/useProducts';
import { buyNow } from '../Redux/shopSlice';
import { toCartItem } from '../utils/cartItem';
import { categoryName, productPath } from '../utils/format';

const Details = ({ product, similar }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const authenticated = useSelector((state) => state.shop.isAuthenticated);
  const [image, setImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [largeLoaded, setLargeLoaded] = useState(false);
  const { stock, reviews } = product;

  const handleBuyNow = () => {
    if (!authenticated) return navigate('/Login', { state: { from: productPath(product) } });
    dispatch(buyNow(toCartItem(product, quantity)));
    navigate('/checkout');
  };

  const facts = [
    { icon: Truck, text: product.shippingInformation },
    { icon: RotateCcw, text: product.returnPolicy },
    { icon: ShieldCheck, text: product.warrantyInformation },
  ].filter(({ text }) => text);

  return (
    <main>
      <div className="shop-width pt-6">
        <nav aria-label="Breadcrumb" className="mb-5 flex gap-2 text-sm text-muted">
          <Link to="/" className="hover:underline">Home</Link><span aria-hidden="true">/</span>
          <Link to={`/${product.category}`} className="hover:underline">{categoryName(product.category)}</Link>
        </nav>
        <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
          <div>
            <div className="aspect-square rounded-3xl bg-mist p-6">
              {/* The small image, already loaded by the list, shows until the large one arrives */}
              <img src={product.images[image]} alt={product.title} width="1000" height="1000" onLoad={() => setLargeLoaded(true)}
                style={largeLoaded ? undefined : { background: `url("${encodeURI(product.thumbnail)}") center / contain no-repeat` }} className="h-full w-full object-contain" />
            </div>
            {product.images.length > 1 && (
              <ul className="mt-3 flex flex-wrap gap-3">
                {product.images.map((source, index) => (
                  <li key={source}>
                    <button type="button" onClick={() => setImage(index)} aria-label={`Show image ${index + 1}`} aria-pressed={index === image}
                      className={`h-20 w-20 rounded-xl border-2 bg-mist p-1.5 ${index === image ? 'border-brand-700' : 'border-transparent'}`}>
                      <img src={source} alt="" loading="lazy" className="h-full w-full object-contain" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            {product.brand && <p className="font-semibold text-brand-700">{product.brand}</p>}
            <h1 className="mt-1 text-balance text-3xl font-bold sm:text-4xl">{product.title}</h1>
            <div className="mt-3"><Rating value={product.rating} count={reviews.length} /></div>
            <div className="mt-4"><Price product={product} large /></div>
            <p className="mt-5 max-w-prose leading-relaxed">{product.description}</p>
            <p className={`mt-5 font-semibold ${stock > 5 ? 'text-brand-700' : 'text-clay'}`}>
              {stock === 0 ? 'Out of stock' : stock > 5 ? 'In stock' : `Only ${stock} left`}
            </p>
            {stock > 0 && (
              <>
                <div className="mt-3"><QuantityPicker name={product.title} value={quantity} max={stock} onChange={setQuantity} /></div>
                <div className="mt-5 flex max-w-md flex-col gap-3 sm:flex-row">
                  <button type="button" onClick={() => addItem(product, quantity)} className="btn-primary flex-1">Add to cart</button>
                  <button type="button" onClick={handleBuyNow} className="btn flex-1 bg-marigold text-brand-900 hover:brightness-95">Buy now</button>
                </div>
              </>
            )}
            {facts.length > 0 && (
              <ul className="mt-8 flex flex-col gap-3 border-t border-line pt-6">
                {facts.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3"><Icon className="h-5 w-5 text-brand-700" aria-hidden="true" />{text}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {reviews.length > 0 && (
          <section className="mt-14" aria-label="Reviews">
            <h2 className="mb-5 text-2xl font-bold">Reviews</h2>
            <ul className="grid gap-4 md:grid-cols-3">
              {reviews.map((review, index) => (
                <li key={index} className="panel">
                  <Rating value={review.rating} />
                  <p className="mt-2">{review.comment}</p>
                  <p className="mt-3 text-sm text-muted">{review.reviewerName}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {similar.length > 0 && <div className="pt-8"><ProductsSlider title={`More in ${categoryName(product.category)}`} products={similar} link={`/${product.category}`} /></div>}
    </main>
  );
};

const ProductDetails = () => {
  const products = useProducts();
  const { category, title } = useParams();
  const product = products.find((item) => item.title === title && (!category || item.category === category));

  if (!product) {
    return (
      <Message icon={PackageSearch} title="Product not found">
        <p>This product does not exist or is no longer sold.</p>
        <Link to="/allProducts" className="btn-primary">See all products</Link>
      </Message>
    );
  }
  const similar = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 10);
  // The key starts every product with its first image and a quantity of 1
  return <Details key={product.id} product={product} similar={similar} />;
};

export default ProductDetails;
