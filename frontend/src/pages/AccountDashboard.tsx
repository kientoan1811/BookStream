import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../context/AuthContext';
import type { CustomerProfile, OrderSummary } from '../types';
import { formatCurrency } from '../utils/format';

const AccountDashboardPage = () => {
  const { customerToken, profile, loadingProfile, loginCustomer, registerCustomer, logoutCustomer, refreshProfile } = useAuth();
  const navigate = useNavigate();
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

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [orderDetail, setOrderDetail] = useState<OrderSummary | null>(null);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [orderDetailError, setOrderDetailError] = useState<string | null>(null);
  const [reviewDraft, setReviewDraft] = useState<{ productId: number; name: string; rating: number; content: string } | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const handleViewOrder = async (orderId: number) => {
    if (!customerToken) return;
    setSelectedOrderId(orderId);
    setOrderDetailLoading(true);
    setOrderDetailError(null);
    try {
      const detail = await apiClient.getOrder(orderId, customerToken);
      setOrderDetail(detail);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load order details.';
      setOrderDetailError(message);
    } finally {
      setOrderDetailLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewDraft || !customerToken) return;
    setSubmittingReview(true);
    try {
      await apiClient.submitReview(reviewDraft.productId, {
        rating: reviewDraft.rating,
        content: reviewDraft.content,
      }, customerToken);
      setReviewDraft(null);
      await reviewsState.refresh();
      alert('Thank you for reviewing this product!');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to submit review.';
      alert(message);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 30 }}>
      <aside className="panel">
        <h3>My Dashboard</h3>
        <div style={{ marginTop: 18, color: '#94a3b8' }}>
          Manage your profile, orders, and reviews in the panels on the right.
        </div>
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

      <section className="panel" style={{ gridColumn: 'span 2', display: 'grid', gridTemplateColumns: '1fr', gap: 20 }}>
        <h2>Order History</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20, marginTop: 16 }}>
          <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, maxHeight: 320, overflowY: 'auto' }}>
            {ordersState.loading && <p style={{ padding: 12 }}>Loading orders...</p>}
            {!ordersState.loading && !ordersState.data?.length && (
              <p style={{ padding: 12 }}>No orders yet.</p>
            )}
            {ordersState.data?.map((order) => (
              <button
                key={order.orderId}
                type="button"
                onClick={() => handleViewOrder(order.orderId)}
                className="btn btn-ghost"
                style={{
                  width: '100%',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  borderBottom: '1px solid var(--border-color)',
                  borderRadius: 0,
                  padding: '12px 16px',
                  background: selectedOrderId === order.orderId ? '#e2e8f0' : 'transparent',
                }}
              >
                <div>
                  <strong>Order #{order.orderId}</strong>
                  <p style={{ margin: 0, color: '#64748b' }}>{new Date(order.orderDate).toLocaleDateString()}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span>{formatCurrency(order.total)}</span>
                  <div style={{ color: order.payment?.status === 'Paid' ? '#16a34a' : '#dc2626', fontWeight: 600, marginTop: 4 }}>
                    {order.payment?.status ?? 'Pending'}
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, padding: 16 }}>
            <h3>Order Details</h3>
            {!orderDetail && <p style={{ color: '#475569' }}>Select an order and click "View Order" to see details.</p>}
            {orderDetailLoading && <p>Loading order...</p>}
            {orderDetailError && <p style={{ color: '#dc2626' }}>{orderDetailError}</p>}
            {orderDetail && !orderDetailLoading && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Status</span>
                  <strong style={{ color: orderDetail.payment?.status === 'Paid' ? '#16a34a' : '#dc2626' }}>
                    {orderDetail.payment?.status ?? orderDetail.orderStatus}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Total</span>
                  <strong>{formatCurrency(orderDetail.total)}</strong>
                </div>
                <p style={{ margin: '8px 0', color: '#475569' }}>
                  Placed on {new Date(orderDetail.orderDate).toLocaleDateString()}
                </p>
                <div style={{ marginTop: 12 }}>
                  <h4>Items</h4>
                  <div style={{ maxHeight: 160, overflowY: 'auto', paddingRight: 8 }}>
                    {orderDetail.items.map((item) => (
                      <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, alignItems: 'center', gap: 8 }}>
                        <div>
                          <span>{item.name} (x{item.quantity})</span>
                          <small style={{ display: 'block', color: '#94a3b8' }}>{item.categories.join(', ')}</small>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                          <strong>{formatCurrency(item.price)}</strong>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px' }}
                            onClick={() => setReviewDraft({
                              productId: item.productId,
                              name: item.name,
                              rating: 5,
                              content: '',
                            })}
                          >
                            Review Product
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {orderDetail.shipping && (
                  <div style={{ marginTop: 12 }}>
                    <h4>Shipping</h4>
                    <p style={{ margin: 0 }}>{orderDetail.shipping.address}</p>
                    <small>{orderDetail.shipping.method}</small>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        <div style={{ marginTop: 12, display: 'flex', gap: 12 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => orderDetail && navigate(`/order-confirmation/${orderDetail.orderId}`)}
            disabled={!orderDetail}
          >
            View Order
          </button>
          {orderDetail && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => reviewsState.refresh()}
            >
              Refresh Reviews
            </button>
          )}
        </div>
      </section>

      {reviewDraft && (
        <section className="panel" style={{ gridColumn: 'span 2' }}>
          <h2>Review {reviewDraft.name}</h2>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            Rating (1-5)
            <input
              type="number"
              min={1}
              max={5}
              value={reviewDraft.rating}
              onChange={(event) => setReviewDraft({ ...reviewDraft, rating: Number(event.target.value) })}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            Review
            <textarea
              rows={3}
              value={reviewDraft.content}
              onChange={(event) => setReviewDraft({ ...reviewDraft, content: event.target.value })}
            />
          </label>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button type="button" className="btn btn-primary" onClick={handleSubmitReview} disabled={submittingReview}>
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setReviewDraft(null)}>
              Cancel
            </button>
          </div>
        </section>
      )}

      <section className="panel" style={{ gridColumn: 'span 2' }}>
        <h2>My Reviews</h2>
        <div style={{ maxHeight: 360, overflowY: 'auto', marginTop: 12 }}>
          {reviewsState.loading && <p>Loading reviews...</p>}
          {reviewsState.error && <p style={{ color: '#dc2626' }}>{reviewsState.error}</p>}
          {reviewsState.data?.map((review) => (
            <div key={review.reviewId} style={{ borderBottom: '1px solid var(--border-color)', padding: '12px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>{review.productName ?? `Product ${review.productId ?? ''}`}</strong>
                <span style={{ fontWeight: 600 }}>{review.rating} ★</span>
              </div>
              <small style={{ color: '#94a3b8' }}>{new Date(review.reviewDate).toLocaleDateString()}</small>
              <p style={{ margin: '6px 0' }}>{review.content ?? 'No comment.'}</p>
            </div>
          ))}
          {!reviewsState.loading && !reviewsState.data?.length && <p>No reviews yet.</p>}
        </div>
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
