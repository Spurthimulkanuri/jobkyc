import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        TalentTrust
      </Link>
      <div className="nav-links">
        {/* Theme Switcher Widget */}
        <div className="theme-switch" style={{ marginRight: '0.5rem' }}>
          <button 
            onClick={() => setTheme('light')} 
            className={`theme-switch-btn ${theme === 'light' ? 'active' : ''}`}
            title="Switch to Bright Mode"
          >
            ☀️
          </button>
          <button 
            onClick={() => setTheme('dark')} 
            className={`theme-switch-btn ${theme === 'dark' ? 'active' : ''}`}
            title="Switch to Dark Mode"
          >
            🌙
          </button>
        </div>

        {user ? (
          <>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Logged in as: <strong>{user.name}</strong> 
              {user.role === 'employer' && (
                user.is_verified ? (
                  <span className="badge badge-verified" style={{ marginLeft: '8px' }}>✓ Verified</span>
                ) : (
                  <span className="badge badge-pending" style={{ marginLeft: '8px' }}>Pending KYC</span>
                )
              )}
              {user.role === 'admin' && (
                <span className="badge badge-verified" style={{ marginLeft: '8px', background: '#3b82f6', color: '#fff', borderColor: '#3b82f6' }}>Admin</span>
              )}
            </span>
            
            {user.role === 'admin' && <Link to="/admin" className="nav-link">Admin Dashboard</Link>}
            {user.role === 'employer' && <Link to="/employer" className="nav-link">Employer Dashboard</Link>}
            {user.role === 'candidate' && <Link to="/dashboard" className="nav-link">Job Listings</Link>}
            
            <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">Login</Link>
            <Link to="/register" className="nav-link">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
