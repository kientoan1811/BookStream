import { useState } from 'react';
import { FiBookOpen, FiSearch, FiShoppingCart, FiUser } from 'react-icons/fi';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

const Header = () => {
  const { cart } = useCart();
  const { profile, customerToken, staffToken } = useAuth();
  const cartCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const links = [
    { label: 'Home', to: '/' },
    { label: 'Categories', to: '/categories' },
    ...(customerToken ? [{ label: 'Account', to: '/account' }] : []),
    ...(staffToken ? [{ label: 'Admin', to: '/admin' }] : []),
    { label: 'Cart', to: '/cart' },
  ];

  const loginCta = (() => {
    if (staffToken) return { to: '/account', label: profile?.username ?? 'Staff' };
    if (customerToken && profile) return { to: '/account', label: profile.username };
    if (customerToken) return { to: '/account', label: 'Account' };
    return { to: '/login', label: 'Login' };
  })();

  return (
    <header>
      <div className="container navbar">
        <Link to="/" className="brand" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: '#e1f4ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#09a5f0',
            }}
          >
            <FiBookOpen size={20} />
          </div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>BookStream</div>
        </Link>

        <nav className="nav-links">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                color: isActive ? '#0f172a' : '#6b7085',
                fontWeight: isActive ? 600 : 500,
              })}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const query = searchTerm.trim();
              navigate(query ? `/categories?search=${encodeURIComponent(query)}` : '/categories');
            }}
            style={{ position: 'relative', display: 'flex', alignItems: 'center' }}
          >
            <FiSearch style={{ position: 'absolute', left: 16, color: '#94a3b8' }} />
            <input
              className="search-input"
              placeholder="Search books, authors... (press Enter)"
              style={{ paddingLeft: 40 }}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </form>
          <Link to={loginCta.to} className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FiUser /> {loginCta.label}
          </Link>
          <Link to="/cart" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FiShoppingCart /> Cart ({cartCount})
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
