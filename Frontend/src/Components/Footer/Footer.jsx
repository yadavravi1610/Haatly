import { Link } from 'react-router-dom';
import { categoryGroups } from '../../constants';
import { categoryName } from '../../utils/format';
import Logo from '../UI/Logo';

const Footer = () => (
  <footer className="mt-16 bg-brand-900 text-brand-100">
    <div className="shop-width grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-4 lg:grid-cols-6">
      <div className="col-span-2">
        <Logo light />
        <p className="mt-4 max-w-xs">Everyday things from every corner of the market, in one place.</p>
      </div>
      {categoryGroups.slice(0, 3).map(({ name, categories }) => (
        <nav key={name} aria-label={name}>
          <h2 className="font-semibold text-white">{name}</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {categories.slice(0, 4).map((category) => (
              <li key={category}><Link to={`/${category}`} className="hover:text-white hover:underline">{categoryName(category)}</Link></li>
            ))}
          </ul>
        </nav>
      ))}
      <nav aria-label="Your account">
        <h2 className="font-semibold text-white">Your account</h2>
        <ul className="mt-3 flex flex-col gap-2">
          <li><Link to="/orders" className="hover:text-white hover:underline">Orders</Link></li>
          <li><Link to="/Cart" className="hover:text-white hover:underline">Cart</Link></li>
          <li><Link to="/createAccount" className="hover:text-white hover:underline">Create account</Link></li>
        </ul>
      </nav>
    </div>
    <p className="shop-width border-t border-white/15 py-5 text-sm">© {new Date().getFullYear()} Haatly. A portfolio project: products are sample data and nothing is really sold.</p>
  </footer>
);

export default Footer;
