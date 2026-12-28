import { NavLink } from 'react-router-dom';
import { categoryGroups } from '../../constants';
import { categoryName } from '../../utils/format';

const linkStyle = ({ isActive }) => `block rounded-lg px-3 py-2 hover:bg-mist ${isActive ? 'bg-brand-50 font-semibold text-brand-700' : ''}`;

const CategoryList = ({ onChoose }) => (
  <div className="flex flex-col gap-5">
    <NavLink to="/allProducts" onClick={onChoose} className={linkStyle}>All products</NavLink>
    {categoryGroups.map(({ name, categories }) => (
      <section key={name}>
        <h3 className="px-3 pb-1 text-sm font-semibold text-muted">{name}</h3>
        <ul>
          {categories.map((category) => (
            <li key={category}><NavLink to={`/${category}`} onClick={onChoose} className={linkStyle}>{categoryName(category)}</NavLink></li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);

export default CategoryList;
