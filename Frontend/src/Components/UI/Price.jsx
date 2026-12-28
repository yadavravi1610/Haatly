import { formatPrice, originalPrice } from '../../utils/format';

const Price = ({ product, large = false }) => {
  const discount = Math.round(product.discountPercentage ?? 0);
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-bold ${large ? 'text-3xl' : 'text-lg'}`}>{formatPrice(product.price)}</span>
      {discount > 0 && (
        <>
          <s className="text-sm text-muted">{formatPrice(originalPrice(product))}</s>
          <span className="text-sm font-semibold text-clay">{discount}% off</span>
        </>
      )}
    </p>
  );
};

export default Price;
