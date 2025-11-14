import { useEffect, useState } from 'react';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../context/AuthContext';
import type { CustomerProfile } from '../types';
import { formatCurrency } from '../utils/format';

const AccountDashboardPage = () => {
  const { customerToken, profile, loadingProfile, loginCustomer, registerCustomer, logoutCustomer, refreshProfile } = useAuth();
  const [editableProfile, setEditableProfile] = useState<CustomerProfile | null>(profile);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ username: '', password: '', address: '', birthdate: '' });

  useEffect(() => {
    setEditableProfile(profile ?? null);
  }, [profile]);

  const ordersState = useAsyncData(() => {
    if (!customerToken) return Promise.resolve([]);
    return apiClient.getProfileOrders(customerToken);
  }, [customerToken]);

  const reviewsState = useAsyncData(() => {
    if (!customerToken) return Promise.resolve([]);
    return apiClient.getProfileReviews(customerToken);
  }, [customerToken]);

  const handleSaveProfile = async () => {
    if (!customerToken || !editableProfile) return;
    await apiClient.updateProfile(
      {
        address: editableProfile.address,
        birthdate: editableProfile.birthdate ?? undefined,
        phones: editableProfile.phones,
      },
      customerToken
    );
    await refreshProfile();
    alert('Profile updated!');
  };

  if (!customerToken) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 30 }}>
        <section className="panel">
          <h2>Customer Login</h2>
          <label style={{ display: 'flex', flexDirection: 'column', marginTop: 16, gap: 6 }}>
            Username
            <input value={loginForm.username} onChange={(event) => setLoginForm({ ...loginForm, username: event.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', marginTop: 16, gap: 6 }}>
            Password
            <input type="password" value={loginForm.password} onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })} />
          </label>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => loginCustomer(loginForm.username, loginForm.password)}>
            Log In
          </button>
        </section>
        <section className="panel">
          <h2>Register</h2>
          {(['username', 'password', 'address', 'birthdate'] as (keyof typeof registerForm)[]).map((field) => (
            <label key={field} style={{ display: 'flex', flexDirection: 'column', marginTop: 16, gap: 6 }}>
              {field}
              <input value={registerForm[field]} onChange={(event) => setRegisterForm({ ...registerForm, [field]: event.target.value })} />
            </label>
          ))}
          <button className="btn btn-secondary" style={{ marginTop: 16 }} onClick={() => registerCustomer(registerForm.username, registerForm.password, registerForm.address, registerForm.birthdate)}>
            Create Account
          </button>
        </section>
      </div>
    );
  }

  if (loadingProfile || !editableProfile) {
    return <p>Loading profile...</p>;
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 30 }}>
      <aside className="panel">
        <h3>My Dashboard</h3>
        <ul style={{ listStyle: 'none', padding: 0, marginTop: 18 }}>
          <li style={{ padding: '12px 0', fontWeight: 600 }}>Account Information</li>
          <li style={{ padding: '12px 0' }}>Order History</li>
          <li style={{ padding: '12px 0' }}>My Reviews</li>
        </ul>
        <button className="btn btn-secondary" onClick={logoutCustomer}>
          Log Out
        </button>
      </aside>

      <section className="panel">
        <h2>Account Information</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 20 }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
            {editableProfile.username.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h3 style={{ margin: 0 }}>{editableProfile.username}</h3>
            <p style={{ margin: 0, color: '#94a3b8' }}>Loyalty Points: {editableProfile.loyaltyPoints}</p>
          </div>
        </div>
        {(['address', 'birthdate'] as (keyof CustomerProfile)[]).map((field) => (
          <label key={field} style={{ display: 'flex', flexDirection: 'column', marginTop: 16, gap: 6 }}>
            {field}
            <input value={editableProfile[field] ?? ''} onChange={(event) => setEditableProfile({ ...editableProfile, [field]: event.target.value })} />
          </label>
        ))}
        <label style={{ display: 'flex', flexDirection: 'column', marginTop: 16, gap: 6 }}>
          Phone Numbers
          <input value={editableProfile.phones.join(', ')} onChange={(event) => setEditableProfile({ ...editableProfile, phones: event.target.value.split(',').map((value) => value.trim()) })} />
        </label>
        <button className="btn btn-primary" style={{ marginTop: 24 }} onClick={handleSaveProfile}>
          Save Changes
        </button>
      </section>

      <section className="panel" style={{ gridColumn: 'span 2' }}>
        <h2>Order History</h2>
        {ordersState.data?.map((order) => (
          <div key={order.orderId} style={{ borderBottom: '1px solid var(--border-color)', padding: '16px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>Order #{order.orderId}</strong>
              <span>{order.orderStatus}</span>
            </div>
            <p style={{ margin: '4px 0' }}>Total: {formatCurrency(order.total)}</p>
            <small>
              {order.items.length} items - {new Date(order.orderDate).toLocaleDateString()}
            </small>
          </div>
        ))}
      </section>

      <section className="panel" style={{ gridColumn: 'span 2' }}>
        <h2>My Reviews</h2>
        {reviewsState.data?.map((review) => (
          <div key={review.reviewId} style={{ borderBottom: '1px solid var(--border-color)', padding: '12px 0' }}>
            <strong>{review.customerName}</strong>
            <p style={{ margin: 0 }}>{review.content ?? 'No comment.'}</p>
            <small>Rated {review.rating} on {new Date(review.reviewDate).toLocaleDateString()}</small>
            <button
              className="btn btn-ghost"
              style={{ marginTop: 8, color: '#ef4444' }}
              onClick={async () => {
                if (!customerToken) return;
                await apiClient.deleteReview(review.reviewId, customerToken);
                await reviewsState.refresh();
              }}
            >
              Delete Review
            </button>
          </div>
        ))}
      </section>
    </div>
  );
};

export default AccountDashboardPage;
