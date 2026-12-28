import { Star } from 'lucide-react';

const Rating = ({ value, count }) => (
  <span className="inline-flex items-center gap-1 text-sm text-muted" aria-label={`Rated ${value} out of 5`}>
    <Star className="h-4 w-4 fill-marigold text-marigold" aria-hidden="true" />
    <span className="font-semibold text-ink">{Number(value).toFixed(1)}</span>
    {count > 0 && <span>({count} reviews)</span>}
  </span>
);

export default Rating;
