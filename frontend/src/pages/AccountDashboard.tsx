import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../context/AuthContext';
import type { CustomerProfile, OrderSummary } from '../types';
import { formatCurrency } from '../utils/format';

const AccountDashboardPage = () => {
  const { customerToken, staffToken, profile, staffProfile, loadingProfile, logoutCustomer, logoutStaff, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [editingProfile, setEditingProfile] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const isStaffOnly = !customerToken && !!staffToken;
  const staffAsCustomerProfile: CustomerProfile | null = staffProfile
    ? {
        customerId: 0,
        fullName: staffProfile.fullName,
        username: staffProfile.username,
        email: staffProfile.email,
        defaultAddress: '',
        birthdate: '',
        loyaltyPoints: 0,
        phones: [],
      }
    : null;
  const [editableProfile, setEditableProfile] = useState<CustomerProfile | null>(profile ?? (isStaffOnly ? staffAsCustomerProfile : null));

  useEffect(() => {
    if (profile) {
      setEditableProfile(profile);
    } else if (isStaffOnly) {
      setEditableProfile(staffAsCustomerProfile);
    } else {
      setEditableProfile(null);
    }
  }, [profile, isStaffOnly, staffAsCustomerProfile]);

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
        fullName: editableProfile.fullName,
        email: editableProfile.email,
        defaultAddress: editableProfile.defaultAddress,
        birthdate: editableProfile.birthdate ?? undefined,
        phones: editableProfile.phones,
      },
      customerToken
    );
    await refreshProfile();
    setEditingProfile(false);
    setToastMessage('Profile updated successfully');
    setTimeout(() => setToastMessage(null), 2500);
  };

  if (!customerToken && !staffToken) {
    return <Navigate to="/login" replace />;
  }

  if (loadingProfile && !editableProfile) {
    return <p>Loading profile...</p>;
  }

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [orderDetail, setOrderDetail] = useState<OrderSummary | null>(null);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [orderDetailError, setOrderDetailError] = useState<string | null>(null);
  const [continuePayLoading, setContinuePayLoading] = useState(false);
  const [continuePayError, setContinuePayError] = useState<string | null>(null);
  const [reviewDraft, setReviewDraft] = useState<{ productId: number; name: string; rating: number; content: string } | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const handleViewOrder = async (orderId: number) => {
    if (!customerToken) return;
    setSelectedOrderId(orderId);
    setOrderDetailLoading(true);
    setOrderDetailError(null);
    setContinuePayError(null);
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

  const handleContinuePayment = async () => {
    if (!orderDetail || !customerToken) return;
    setContinuePayLoading(true);
    setContinuePayError(null);
    try {
      const response = await apiClient.createOrderVnPayPaymentLink(
        orderDetail.orderId,
        {
          transactionReference: orderDetail.payment?.transactionReference || undefined,
          orderInfo: `Payment for order #${orderDetail.orderId}`,
        },
        customerToken,
      );
      window.location.assign(response.paymentUrl);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to continue payment. Please try again.';
      setContinuePayError(message);
    } finally {
      setContinuePayLoading(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 30 }}>
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            padding: '12px 16px',
            background: '#ecfdf3',
            color: '#15803d',
            border: '1px solid #bbf7d0',
            borderRadius: 10,
            boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
            fontWeight: 600,
          }}
        >
          {toastMessage}
        </div>
      )}
      <aside className="panel">
        <h3>My Dashboard</h3>
        <div style={{ marginTop: 18, color: '#94a3b8' }}>
          Manage your profile, orders, and reviews in the panels on the right.
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => {
            logoutCustomer();
            logoutStaff();
            navigate('/');
          }}
        >
          Log Out
        </button>
      </aside>

      <section className="panel">
        <h2>Account Information</h2>
        {(() => {
          const displayProfile = editableProfile ?? staffAsCustomerProfile;
          if (!displayProfile) {
            return <p style={{ color: '#94a3b8' }}>Loading profile...</p>;
          }
          const nameInitial = (displayProfile.fullName || displayProfile.username || 'U').slice(0, 1).toUpperCase();
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 20 }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
                {nameInitial}
              </div>
              <div>
                <h3 style={{ margin: 0 }}>{displayProfile.fullName || displayProfile.username}</h3>
                <p style={{ margin: '4px 0', color: '#94a3b8' }}>Username: {displayProfile.username}</p>
                <p style={{ margin: '4px 0', color: '#94a3b8' }}>Loyalty Points: {displayProfile.loyaltyPoints ?? 0}</p>
                {displayProfile.defaultAddress && (
                  <p style={{ margin: '4px 0', color: '#475569' }}>Address: {displayProfile.defaultAddress}</p>
                )}
              </div>
            </div>
          );
        })()}
        {(
          [
            ['fullName', 'Full Name'],
            ['email', 'Email'],
            ['defaultAddress', 'Address'],
            ['birthdate', 'Birthdate'],
          ] as [keyof CustomerProfile, string][]
        ).map(([field, label]) => (
          <label key={field} style={{ display: 'flex', flexDirection: 'column', marginTop: 16, gap: 6 }}>
            {label}
            <input
              value={(editableProfile ?? staffAsCustomerProfile ?? { [field]: '' as string })[field] ?? ''}
              disabled={!editingProfile}
              onChange={(event) =>
                setEditableProfile((prev) => ({
        ...(prev ?? staffAsCustomerProfile ?? profile ?? {
          customerId: 0,
          fullName: '',
          username: '',
          email: '',
          defaultAddress: '',
          birthdate: '',
          loyaltyPoints: 0,
          phones: [],
        }),
        [field]: event.target.value,
      }))
    }
  />
          </label>
        ))}
        <label style={{ display: 'flex', flexDirection: 'column', marginTop: 16, gap: 6 }}>
          Phone Number(s)
          <input
              value={(editableProfile ?? staffAsCustomerProfile ?? { phones: [] }).phones.join(', ')}
              disabled={!editingProfile}
              onChange={(event) =>
                setEditableProfile((prev) => ({
                  ...(prev ?? staffAsCustomerProfile ?? profile ?? {
                    customerId: 0,
                    fullName: '',
                    username: '',
                    email: '',
                    defaultAddress: '',
                    birthdate: '',
                    loyaltyPoints: 0,
                    phones: [],
                  }),
                  phones: event.target.value.split(',').map((value) => value.trim()),
                }))
              }
            />
          </label>
        <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
          {!editingProfile ? (
            <button className="btn btn-primary" type="button" onClick={() => setEditingProfile(true)}>
              Edit Information
            </button>
          ) : (
            <>
              <button className="btn btn-primary" type="button" onClick={handleSaveProfile}>
                Save Changes
              </button>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => {
                  setEditableProfile(profile ?? staffAsCustomerProfile);
                  setEditingProfile(false);
                }}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </section>

      <section className="panel">
        <h2>Change Password</h2>
        <div className="form-grid" style={{ maxWidth: 520 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            Current Password
            <input
              type="password"
              value={passwordForm.oldPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            New Password
            <input
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            Confirm New Password
            <input
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
            />
          </label>
        </div>
        <button
          className="btn btn-primary"
          style={{ marginTop: 16, maxWidth: 200 }}
          onClick={async () => {
            const { oldPassword, newPassword, confirmPassword } = passwordForm;
            if (!newPassword || newPassword !== confirmPassword) {
              setToastMessage('Passwords do not match');
              setTimeout(() => setToastMessage(null), 2000);
              return;
            }
            try {
              if (customerToken) {
                await apiClient.changeCustomerPassword(oldPassword, newPassword, customerToken);
              } else if (staffToken) {
                await apiClient.changeStaffPassword(oldPassword, newPassword, staffToken);
              }
              setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
              setToastMessage('Password updated');
              setTimeout(() => setToastMessage(null), 2000);
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Unable to change password';
              setToastMessage(message);
              setTimeout(() => setToastMessage(null), 2000);
            }
          }}
        >
          Update Password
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
                  {(order.discount ?? 0) > 0 && (
                    <div style={{ color: '#16a34a', fontSize: 12 }}>
                      -{formatCurrency(order.discount ?? 0)} (voucher)
                    </div>
                  )}
                  <div
                    style={{
                      color: order.isCompleted ? '#16a34a' : '#dc2626',
                      fontWeight: 600,
                      marginTop: 4,
                    }}
                  >
                    {order.payment?.status ?? order.orderStatus ?? 'Pending'}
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
                  <strong style={{ color: orderDetail.isCompleted ? '#16a34a' : '#dc2626' }}>
                    {orderDetail.payment?.status ?? orderDetail.orderStatus}
                  </strong>
                </div>
                {!orderDetail.isCompleted && (
                  <p style={{ color: '#f97316', margin: '4px 0 12px 0' }}>Reviews unlock after the order is completed.</p>
                )}
                {!orderDetail.isCompleted && orderDetail.payment?.method === 'online' && (
                  <div style={{ margin: '8px 0 12px 0', display: 'flex', justifyContent: 'flex-start', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" type="button" onClick={handleContinuePayment} disabled={continuePayLoading}>
                      {continuePayLoading ? 'Redirecting...' : 'Continue Payment'}
                    </button>
                    {continuePayError && <span style={{ color: '#dc2626' }}>{continuePayError}</span>}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Total</span>
                  <strong>{formatCurrency(orderDetail.total)}</strong>
                </div>
                {(orderDetail.discount ?? 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: '#16a34a' }}>
                    <span>Discount</span>
                    <strong>-{formatCurrency(orderDetail.discount ?? 0)}</strong>
                  </div>
                )}
                <p style={{ margin: '8px 0', color: '#475569' }}>
                  Placed on {new Date(orderDetail.orderDate).toLocaleDateString()}
                </p>
                <div style={{ marginTop: 12 }}>
                  <h4>Items</h4>
                  <div style={{ maxHeight: 160, overflowY: 'auto', paddingRight: 8 }}>
                    {orderDetail.items.map((item) => {
                      const canReview = orderDetail.isCompleted;
                      return (
                      <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, alignItems: 'center', gap: 8 }}>
                        <div>
                          <span>{item.name} (x{item.quantity})</span>
                          <small style={{ display: 'block', color: '#94a3b8' }}>{item.categories.join(', ')}</small>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                          <strong>{formatCurrency(item.price)}</strong>
                          {canReview ? (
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
                          ) : (
                            <small style={{ color: '#94a3b8' }}>Pending completion</small>
                          )}
                        </div>
                      </div>
                      );
                    })}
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
            <div key={review.reviewId} style={{ border: '1px solid var(--border-color)', borderRadius: 12, padding: 12, marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{review.productName ?? `Product ${review.productId ?? ''}`}</strong>
                  <div style={{ color: '#94a3b8', fontSize: 12 }}>Reviewed on {new Date(review.reviewDate).toLocaleDateString()}</div>
                </div>
                <div style={{ background: '#fef3c7', color: '#92400e', padding: '4px 8px', borderRadius: 8, fontWeight: 700 }}>
                  {review.rating} / 5
                </div>
              </div>
              <p style={{ margin: '8px 0', color: '#475569' }}>{review.content ?? 'No comment.'}</p>
              <button
                className="btn btn-ghost"
                style={{ marginTop: 4, color: '#ef4444' }}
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
          {!reviewsState.loading && !reviewsState.data?.length && <p>No reviews yet.</p>}
        </div>
      </section>

    </div>
  );
};

export default AccountDashboardPage;
