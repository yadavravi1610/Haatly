import { Link } from 'react-router-dom';

// A market stall: striped awning over a counter shaped like an H
const Logo = ({ light = false, onClick }) => (
  <Link to="/" onClick={onClick} aria-label="Haatly home" className="flex shrink-0 items-center gap-2">
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <rect width="32" height="32" rx="8" className={light ? 'fill-white/10' : 'fill-brand-700'} />
      <path d="M7 8h18l2 7a3 3 0 0 1-5.5 1.6 3 3 0 0 1-5.5 0 3 3 0 0 1-5.5 0A3 3 0 0 1 5 15z" className="fill-marigold" />
      <path d="M9 20v5M23 20v5M9 22.5h14" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
    <span className={`font-display text-2xl font-bold tracking-tight ${light ? 'text-white' : 'text-brand-800'}`}>Haatly</span>
  </Link>
);

export default Logo;
