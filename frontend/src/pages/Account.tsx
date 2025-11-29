import { useState, useEffect } from 'react';
import { FiUser, FiMail, FiPhone, FiMapPin, FiCalendar, FiStar, FiPackage, FiEdit2, FiSave, FiX } from 'react-icons/fi';
import { apiClient } from '../services/ApiClient';
import type { CustomerProfile, OrderSummary, Review } from '../types';
import { formatCurrency } from '../utils/format';

const AccountPage = () => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('customer_token'));
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'reviews'>('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: '',
    email: '',
    defaultAddress: '',
    birthdate: '',
    phones: [''],
  });

  // Login/Register state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    address: '',
    birthdate: '',
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (token) {
      fetchProfile();
      fetchOrders();
      fetchReviews();
    }
  }, [token]);

  const fetchProfile = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiClient.getProfile(token);
      setProfile(data);
      setEditForm({
        fullName: data.fullName || '',
        email: data.email || '',
        defaultAddress: data.defaultAddress || '',
        birthdate: data.birthdate || '',
        phones: data.phones?.length ? data.phones : [''],
      });
    } catch (err: any) {
      setError(err.message);
      // Token might be expired
      if (err.message?.includes('401') || err.message?.includes('unauthorized')) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    if (!token) return;
    try {
      const data = await apiClient.getProfileOrders(token);
      setOrders(data);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    }
  };

  const fetchReviews = async () => {
    if (!token) return;
    try {
      const data = await apiClient.getProfileReviews(token);
      setReviews(data);
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const response = await apiClient.loginCustomer(authForm.username, authForm.password);
      localStorage.setItem('customer_token', response.access_token);
      setToken(response.access_token);
      setAuthForm({ username: '', password: '', confirmPassword: '', address: '', birthdate: '' });
    } catch (err: any) {
      setAuthError(err.message || 'Login failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (authForm.password !== authForm.confirmPassword) {
      setAuthError('Passwords do not match');
      return;
    }
    setAuthLoading(true);
    try {
      const response = await apiClient.registerCustomer(
        authForm.username,
        authForm.password,
        authForm.address || undefined,
        authForm.birthdate || undefined
      );
      localStorage.setItem('customer_token', response.access_token);
      setToken(response.access_token);
      setAuthForm({ username: '', password: '', confirmPassword: '', address: '', birthdate: '' });
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('customer_token');
    setToken(null);
    setProfile(null);
    setOrders([]);
    setReviews([]);
  };

  const handleSaveProfile = async () => {
    if (!token) return;
    setLoading(true);
    try {
      await apiClient.updateProfile({
        fullName: editForm.fullName || null,
        email: editForm.email || null,
        defaultAddress: editForm.defaultAddress || null,
        birthdate: editForm.birthdate || null,
        phones: editForm.phones.filter(p => p.trim()),
      }, token);
      await fetchProfile();
      setIsEditing(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Not logged in - show login/register form
  if (!token) {
    return (
      <div className="container" style={{ maxWidth: 480, paddingTop: 40 }}>
        <div className="panel">
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: '#e0f2fe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <FiUser size={28} color="#0ea5e9" />
            </div>
            <h2 style={{ margin: '0 0 8px' }}>{authMode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
            <p style={{ color: '#64748b', margin: 0 }}>
              {authMode === 'login' ? 'Sign in to your customer account' : 'Register for a new account'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
            <button
              type="button"
              className={`btn ${authMode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => setAuthMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={`btn ${authMode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => setAuthMode('register')}
            >
              Register
            </button>
          </div>

          {authError && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 8,
              padding: '12px 16px',
              marginBottom: 16,
              color: '#dc2626',
              fontSize: 14,
            }}>
              {authError}
            </div>
          )}

          <form onSubmit={authMode === 'login' ? handleLogin : handleRegister}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontWeight: 500, fontSize: 14 }}>Username</span>
                <input
                  type="text"
                  value={authForm.username}
                  onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                  placeholder="Enter your username"
                  required
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontWeight: 500, fontSize: 14 }}>Password</span>
                <input
                  type="password"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  placeholder="Enter your password"
                  required
                />
              </label>

              {authMode === 'register' && (
                <>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>Confirm Password</span>
                    <input
                      type="password"
                      value={authForm.confirmPassword}
                      onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                      placeholder="Confirm your password"
                      required
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>Address (optional)</span>
                    <input
                      type="text"
                      value={authForm.address}
                      onChange={(e) => setAuthForm({ ...authForm, address: e.target.value })}
                      placeholder="Enter your address"
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>Birthdate (optional)</span>
                    <input
                      type="date"
                      value={authForm.birthdate}
                      onChange={(e) => setAuthForm({ ...authForm, birthdate: e.target.value })}
                    />
                  </label>
                </>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ marginTop: 8 }}
                disabled={authLoading}
              >
                {authLoading ? 'Please wait...' : (authMode === 'login' ? 'Sign In' : 'Create Account')}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Logged in - show profile
  return (
    <div className="container" style={{ paddingTop: 32 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24 }}>
        {/* Sidebar */}
        <div>
          <div className="panel" style={{ textAlign: 'center', marginBottom: 16 }}>
            <div style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: '#fff',
              fontSize: 32,
              fontWeight: 700,
            }}>
              {profile?.fullName?.charAt(0) || profile?.username?.charAt(0) || 'U'}
            </div>
            <h3 style={{ margin: '0 0 4px' }}>{profile?.fullName || profile?.username}</h3>
            <p style={{ color: '#64748b', margin: '0 0 12px', fontSize: 14 }}>@{profile?.username}</p>
            {profile?.loyaltyPoints !== undefined && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#fef3c7',
                color: '#d97706',
                padding: '6px 12px',
                borderRadius: 20,
                fontSize: 13,
                fontWeight: 600,
              }}>
                <FiStar size={14} />
                {profile.loyaltyPoints} Points
              </div>
            )}
          </div>

          <div className="panel" style={{ padding: 0 }}>
            {[
              { key: 'profile', label: 'Profile', icon: FiUser },
              { key: 'orders', label: 'Orders', icon: FiPackage },
              { key: 'reviews', label: 'Reviews', icon: FiStar },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  width: '100%',
                  padding: '14px 20px',
                  border: 'none',
                  background: activeTab === tab.key ? '#f0f9ff' : 'transparent',
                  color: activeTab === tab.key ? '#0ea5e9' : '#475569',
                  fontWeight: activeTab === tab.key ? 600 : 500,
                  cursor: 'pointer',
                  borderLeft: activeTab === tab.key ? '3px solid #0ea5e9' : '3px solid transparent',
                  textAlign: 'left',
                  fontSize: 14,
                }}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
            <div style={{ borderTop: '1px solid var(--border-color)' }}>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  width: '100%',
                  padding: '14px 20px',
                  border: 'none',
                  background: 'transparent',
                  color: '#ef4444',
                  fontWeight: 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: 14,
                }}
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div>
          {loading && <p>Loading...</p>}
          {error && <p style={{ color: '#ef4444' }}>{error}</p>}

          {/* Profile Tab */}
          {activeTab === 'profile' && profile && (
            <div className="panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <h2 style={{ margin: 0 }}>Profile Information</h2>
                {!isEditing ? (
                  <button className="btn btn-secondary" onClick={() => setIsEditing(true)}>
                    <FiEdit2 style={{ marginRight: 8 }} /> Edit
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-ghost" onClick={() => setIsEditing(false)}>
                      <FiX style={{ marginRight: 4 }} /> Cancel
                    </button>
                    <button className="btn btn-primary" onClick={handleSaveProfile}>
                      <FiSave style={{ marginRight: 4 }} /> Save
                    </button>
                  </div>
                )}
              </div>

              {!isEditing ? (
                <div style={{ display: 'grid', gap: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FiUser color="#64748b" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>Full Name</div>
                      <div style={{ fontWeight: 500 }}>{profile.fullName || '—'}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FiMail color="#64748b" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>Email</div>
                      <div style={{ fontWeight: 500 }}>{profile.email || '—'}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FiMapPin color="#64748b" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>Address</div>
                      <div style={{ fontWeight: 500 }}>{profile.defaultAddress || '—'}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FiCalendar color="#64748b" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>Birthdate</div>
                      <div style={{ fontWeight: 500 }}>{profile.birthdate ? new Date(profile.birthdate).toLocaleDateString() : '—'}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FiPhone color="#64748b" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>Phone Numbers</div>
                      <div style={{ fontWeight: 500 }}>
                        {profile.phones?.length ? profile.phones.join(', ') : '—'}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>Full Name</span>
                    <input
                      type="text"
                      value={editForm.fullName}
                      onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                      placeholder="Enter your full name"
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>Email</span>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      placeholder="Enter your email"
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>Address</span>
                    <input
                      type="text"
                      value={editForm.defaultAddress}
                      onChange={(e) => setEditForm({ ...editForm, defaultAddress: e.target.value })}
                      placeholder="Enter your address"
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>Birthdate</span>
                    <input
                      type="date"
                      value={editForm.birthdate}
                      onChange={(e) => setEditForm({ ...editForm, birthdate: e.target.value })}
                    />
                  </label>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>Phone Numbers</span>
                    {editForm.phones.map((phone, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => {
                            const newPhones = [...editForm.phones];
                            newPhones[idx] = e.target.value;
                            setEditForm({ ...editForm, phones: newPhones });
                          }}
                          placeholder="Phone number"
                          style={{ flex: 1 }}
                        />
                        {editForm.phones.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => {
                              setEditForm({
                                ...editForm,
                                phones: editForm.phones.filter((_, i) => i !== idx),
                              });
                            }}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ alignSelf: 'flex-start', marginTop: 8 }}
                      onClick={() => setEditForm({ ...editForm, phones: [...editForm.phones, ''] })}
                    >
                      + Add Phone
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="panel">
              <h2 style={{ marginTop: 0 }}>Order History</h2>
              {orders.length === 0 ? (
                <p style={{ color: '#64748b' }}>No orders yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                  {orders.map((order) => (
                    <div
                      key={order.orderId}
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: 12,
                        padding: 16,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>Order #{order.orderId}</div>
                          <div style={{ fontSize: 13, color: '#64748b' }}>
                            {new Date(order.orderDate).toLocaleDateString()}
                          </div>
                        </div>
                        <div style={{
                          padding: '4px 12px',
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 600,
                          background: order.orderStatus === 'Paid' ? '#dcfce7' : '#fef3c7',
                          color: order.orderStatus === 'Paid' ? '#16a34a' : '#d97706',
                        }}>
                          {order.orderStatus}
                        </div>
                      </div>
                      <div style={{ display: 'grid', gap: 8 }}>
                        {order.items.map((item) => (
                          <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                            <span>{item.name} × {item.quantity}</span>
                            <span style={{ fontWeight: 500 }}>{formatCurrency(item.price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ borderTop: '1px solid var(--border-color)', marginTop: 12, paddingTop: 12, display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 600 }}>Total</span>
                        <span style={{ fontWeight: 700, color: 'var(--brand-blue)' }}>{formatCurrency(order.total)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reviews Tab */}
          {activeTab === 'reviews' && (
            <div className="panel">
              <h2 style={{ marginTop: 0 }}>My Reviews</h2>
              {reviews.length === 0 ? (
                <p style={{ color: '#64748b' }}>No reviews yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                  {reviews.map((review) => (
                    <div
                      key={review.reviewId}
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: 12,
                        padding: 16,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{ fontWeight: 600 }}>{review.productName || `Product #${review.productId}`}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#f59e0b' }}>
                          <FiStar fill="#f59e0b" />
                          {review.rating}
                        </div>
                      </div>
                      {review.content && (
                        <p style={{ margin: '0 0 8px', color: '#475569' }}>{review.content}</p>
                      )}
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>
                        {new Date(review.reviewDate).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountPage;
