import type { FormEvent } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CheckoutPayload } from '../types';
import { useCart } from '../context/CartContext';
import { apiClient } from '../services/ApiClient';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const defaultForm: CheckoutPayload = {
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
    transactionReference: 'WEB-CHECKOUT',
  },
};

const CheckoutPage = () => {
  const { customerToken } = useAuth();
  const { cart, refresh } = useCart();
  const [form, setForm] = useState(defaultForm);
  const [voucherId, setVoucherId] = useState<number | undefined>();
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
    setForm((prev) => ({ ...prev, payment: { ...prev.payment, [field]: value } }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    const payload: CheckoutPayload = { ...form, voucherId };
    const order = await apiClient.checkout(payload, customerToken);
    await refresh();
    setSubmitting(false);
    navigate(`/order-confirmation/${order.orderId}`);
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
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                Transaction Reference
                <input
                  value={form.payment.transactionReference ?? ''}
                  onChange={(event) => handlePaymentChange('transactionReference', event.target.value)}
                />
              </label>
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
    </form>
  );
};

export default CheckoutPage;
