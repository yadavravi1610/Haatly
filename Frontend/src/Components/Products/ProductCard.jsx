import { Link } from 'react-router-dom';
import { useCart } from '../../context/userCartContext';
import { productPath } from '../../utils/format';
import Price from '../UI/Price';
import Rating from '../UI/Rating';
import { CARD, imageUrl } from '../../utils/imageUrl';

const ProductCard = ({ product }) => {
  const { addItem } = useCart();
  const soldOut = product.stock === 0;
  return (
    <article className="group flex h-full flex-col">
      <Link to={productPath(product)} className="flex flex-1 flex-col">
        <div className="aspect-square overflow-hidden rounded-2xl bg-mist p-4">
          <img src={imageUrl(product.thumbnail, CARD)} alt="" loading="lazy" width="300" height="300" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105" />
        </div>
        <h3 className="mt-3 line-clamp-2 font-sans font-semibold leading-snug">{product.title}</h3>
        <div className="mt-1"><Rating value={product.rating} /></div>
        <div className="mt-1"><Price product={product} /></div>
      </Link>
      <button type="button" disabled={soldOut} onClick={() => addItem(product)} className="btn-outline mt-3 w-full">
        {soldOut ? 'Out of stock' : 'Add to cart'}
      </button>
    </article>
  );
};

export default ProductCard;
