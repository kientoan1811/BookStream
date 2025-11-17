import type { FormEvent } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CheckoutPayload } from '../types';
import { useCart } from '../context/CartContext';
import { apiClient } from '../services/ApiClient';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const createDefaultForm = (): CheckoutPayload => ({
  shipping: {
    fullName: 'Lan Anh',
    email: 'lananh94@example.com',
    phone: '+84 912 123 456',
    address: '28 Nguyen Hue, Quan 1',
    city: 'Ho Chi Minh',
    state: 'HCM',
    postalCode: '700000',
    country: 'Vietnam',
    method: 'standard',
  },
  payment: {
    method: 'online',
    provider: 'MoMo',
    transactionReference: '',
  },
});

const CheckoutPage = () => {
  const { customerToken } = useAuth();
  const { cart, refresh } = useCart();
  const [form, setForm] = useState<CheckoutPayload>(() => createDefaultForm());
  const [voucherId, setVoucherId] = useState<number | undefined>();
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  if (!customerToken) {
    return <p>Please log in to check out.</p>;
  }

  if (!cart) {
    return <p>Loading cart...</p>;
  }

  const handleShippingChange = (field: keyof CheckoutPayload['shipping'], value: string) => {
    setForm((prev) => ({ ...prev, shipping: { ...prev.shipping, [field]: value } }));
  };

  const handlePaymentChange = (field: keyof CheckoutPayload['payment'], value: string) => {
    setForm((prev) => {
      const nextPayment: CheckoutPayload['payment'] = { ...prev.payment, [field]: value };
      if (field === 'method' && value !== 'online') {
        nextPayment.transactionReference = undefined;
      }
      return { ...prev, payment: nextPayment };
    });
    if (field === 'method' && value !== 'online') {
      setPaymentError(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customerToken) return;
    setSubmitting(true);
    setPaymentError(null);
    try {
      let transactionReference = form.payment.transactionReference;
      let paymentUrl: string | null = null;
      if (form.payment.method === 'online') {
        const response = await apiClient.createVnPayPaymentLink(
          {
            transactionReference: transactionReference || undefined,
            orderInfo: `Checkout for ${form.shipping.fullName}`,
          },
          customerToken,
        );
        transactionReference = response.transactionReference;
        paymentUrl = response.paymentUrl;
        setForm((prev) => ({
          ...prev,
          payment: { ...prev.payment, transactionReference: response.transactionReference },
        }));
      }
      const payload: CheckoutPayload = {
        ...form,
        payment: { ...form.payment, transactionReference },
        voucherId,
      };
      const order = await apiClient.checkout(payload, customerToken);
      if (form.payment.method === 'online') {
        if (!paymentUrl) {
          throw new Error('Unable to initialize VNPay. Please try again.');
        }
        sessionStorage.setItem('vnpay_pending_order', String(order.orderId));
        window.location.assign(paymentUrl);
        return;
      }
      await refresh();
      navigate(`/order-confirmation/${order.orderId}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to complete checkout';
      setPaymentError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 30 }}>
      <section className="panel">
        <h2>Shipping Information</h2>
        <div className="form-grid">
          {(
            [
              'fullName',
              'email',
              'phone',
              'address',
              'city',
              'state',
              'postalCode',
              'country',
            ] as (keyof CheckoutPayload['shipping'])[]
          ).map((field) => (
            <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {field.replace(/([A-Z])/g, ' $1')}
              <input value={form.shipping[field]} onChange={(event) => handleShippingChange(field, event.target.value)} />
            </label>
          ))}
        </div>
        <div style={{ marginTop: 20 }}>
          <h3>Shipping Method</h3>
          <label style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
            <input
              type="radio"
              checked={form.shipping.method === 'standard'}
              onChange={() => handleShippingChange('method', 'standard')}
            />
            Standard Shipping (3-5 business days)
          </label>
          <label style={{ display: 'flex', gap: 10 }}>
            <input
              type="radio"
              checked={form.shipping.method === 'express'}
              onChange={() => handleShippingChange('method', 'express')}
            />
            Express Shipping (1-2 business days)
          </label>
        </div>

        <div style={{ marginTop: 20 }}>
          <h2>Payment Details</h2>
          <label style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
            <input type="radio" checked={form.payment.method === 'online'} onChange={() => handlePaymentChange('method', 'online')} />
            Online Payment (MoMo, ZaloPay, etc.)
          </label>
          <label style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
            <input type="radio" checked={form.payment.method === 'in_person'} onChange={() => handlePaymentChange('method', 'in_person')} />
            Pay at Store / COD
          </label>

          {form.payment.method === 'online' ? (
            <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                Provider
                <input value={form.payment.provider ?? ''} onChange={(event) => handlePaymentChange('provider', event.target.value)} />
              </label>
              <div style={{ background: '#f1f5f9', borderRadius: 12, padding: 12, marginBottom: 12, textAlign: 'center' }}>
                <p style={{ margin: 0, color: '#0f172a', fontWeight: 600 }}>
                  A VNPay reference will be generated automatically after you click <strong>Place Order</strong>.
                </p>
                <small style={{ color: '#475569' }}>
                  Sandbox TMN Code: <strong>2SB2KEXZ</strong>
                </small>
              </div>
              {form.payment.transactionReference && (
                <div style={{ marginBottom: 12 }}>
                  <small style={{ color: '#64748b' }}>Current VNPay reference</small>
                  <p style={{ margin: '4px 0 0', fontFamily: 'monospace' }}>{form.payment.transactionReference}</p>
                </div>
              )}
              {paymentError && (
                <p style={{ color: '#dc2626', margin: '12px 0 0' }}>
                  {paymentError}
                </p>
              )}
            </>
          ) : (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              Invoice ID
              <input value={form.payment.invoiceId ?? ''} onChange={(event) => handlePaymentChange('invoiceId', event.target.value)} />
            </label>
          )}
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 20 }}>
          Voucher ID (optional)
          <input value={voucherId ?? ''} onChange={(event) => setVoucherId(event.target.value ? Number(event.target.value) : undefined)} />
        </label>
      </section>

      <section className="panel">
        <h3>Order Summary</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {cart.items.map((item) => (
            <div key={item.productId} style={{ display: 'flex', gap: 10 }}>
              <div
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 12,
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {item.name.slice(0, 1)}
              </div>
              <div>
                <p style={{ margin: 0 }}>{item.name}</p>
                <small>Qty: {item.quantity}</small>
                <p style={{ fontWeight: 600 }}>{formatCurrency(item.price)}</p>
              </div>
            </div>
          ))}
        </div>
        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: 16, paddingTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Subtotal</span>
            <span>{formatCurrency(cart.subtotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Shipping</span>
            <span>{cart.shipping ? formatCurrency(cart.shipping) : 'Free'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Estimated Tax</span>
            <span>{formatCurrency(cart.tax)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, fontWeight: 700, fontSize: 18 }}>
            <span>Order Total</span>
            <span>{formatCurrency(cart.total)}</span>
          </div>
        </div>
        <button className="btn btn-primary" style={{ width: '100%', marginTop: 24 }} disabled={submitting}>
          {submitting ? 'Placing Order...' : 'Place Order'}
        </button>
      </section>
      {paymentError && form.payment.method !== 'online' && (
        <p style={{ color: '#dc2626', marginTop: 12 }}>{paymentError}</p>
      )}
    </form>
  );
};

export default CheckoutPage;
