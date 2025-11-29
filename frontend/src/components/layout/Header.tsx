import { useState } from 'react';
import { FiBookOpen, FiLogOut, FiSearch, FiUser } from 'react-icons/fi';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Header = () => {
  const { staffProfile, logoutStaff } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const links = [
    { label: 'Home', to: '/' },
    { label: 'Categories', to: '/categories' },
    { label: 'Account', to: '/account' },
    ...(staffProfile ? [{ label: 'Admin', to: '/admin' }] : []),
  ];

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
          {!staffProfile ? (
            <Link to="/login" className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FiUser /> Login
            </Link>
          ) : (
            <button
              className="btn btn-primary"
              type="button"
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              onClick={() => {
                logoutStaff();
                navigate('/');
              }}
            >
              <FiLogOut /> Logout
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
