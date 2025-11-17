import { useParams } from 'react-router-dom';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const OrderConfirmationPage = () => {
  const { orderId = '' } = useParams();
  const { customerToken } = useAuth();
  const numericId = Number(orderId);

  const state = useAsyncData(() => {
    if (!customerToken) {
      return Promise.reject(new Error('Please log in to view order details.'));
    }
    if (!Number.isFinite(numericId) || numericId <= 0) {
      return Promise.reject(new Error('Invalid order reference.'));
    }
    return apiClient.getOrder(numericId, customerToken);
  }, [numericId, customerToken]);

  if (!customerToken) {
    return <p>Please log in to view order details.</p>;
  }

  if (state.loading || !state.data) {
    return <p>{state.error ? String(state.error) : 'Loading order...'}</p>;
  }

  const data = state.data;

  const paymentMethod = data.payment?.method ?? 'online';
  const paymentStatus = data.payment?.status ?? 'Pending';
  const paymentCopy =
    paymentMethod === 'in_person'
      ? {
          title: 'Cash Payment Confirmed',
          description: 'We will collect payment upon delivery. No further action is needed.',
          accent: '#15803d',
          bg: '#dcfce7',
        }
      : paymentStatus === 'Paid'
        ? {
            title: 'Payment Successful',
            description: 'Your VNPay transaction has been confirmed.',
            accent: '#15803d',
            bg: '#dcfce7',
          }
        : {
            title: 'Payment Pending',
            description: 'Awaiting confirmation from VNPay. You can safely leave this page.',
            accent: '#b45309',
            bg: '#fef3c7',
          };

  return (
    <section className="panel" style={{ textAlign: 'center' }}>
      <h1>Order Confirmed!</h1>
      <p>Your purchase has been placed successfully and is being processed.</p>
      <div style={{ border: '1px solid var(--border-color)', borderRadius: 16, padding: 24, textAlign: 'left', marginTop: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Order ID</span>
          <strong>{data.orderId}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          <span>Status</span>
          <strong>{data.orderStatus}</strong>
        </div>
        <div style={{ marginTop: 16, padding: 16, borderRadius: 12, background: paymentCopy.bg }}>
          <strong style={{ color: paymentCopy.accent }}>{paymentCopy.title}</strong>
          <p style={{ margin: '6px 0 0', color: '#475569' }}>{paymentCopy.description}</p>
          {paymentMethod !== 'in_person' && data.payment?.transactionReference && (
            <small style={{ color: '#475569' }}>Reference: {data.payment.transactionReference}</small>
          )}
        </div>
        <div style={{ marginTop: 20 }}>
          <h3>Purchased Items</h3>
          {data.items.map((item) => (
            <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span>
                {item.name} (Quantity: {item.quantity})
              </span>
              <strong>{formatCurrency(item.price)}</strong>
            </div>
          ))}
        </div>
        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: 16, paddingTop: 16 }}>
          <span>Total</span>
          <strong style={{ float: 'right' }}>{formatCurrency(data.total)}</strong>
        </div>
        {data.shipping && (
          <div style={{ marginTop: 16 }}>
            <h4>Shipping</h4>
            <p style={{ margin: 0 }}>{data.shipping.address}</p>
            <small>{data.shipping.method}</small>
          </div>
        )}
      </div>
    </section>
  );
};

export default OrderConfirmationPage;
