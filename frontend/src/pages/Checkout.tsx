import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CheckoutPayload, VoucherSummary } from '../types';
import { useCart } from '../context/CartContext';
import { apiClient } from '../services/ApiClient';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const SHIPPING_FEES: Record<'standard' | 'express', number> = {
  standard: 10000,
  express: 20000,
};

type PaymentOptionId = 'cod' | 'vnpay' | 'momo' | 'zalopay';

type PaymentOption = {
  id: PaymentOptionId;
  title: string;
  description: string;
  method: CheckoutPayload['payment']['method'];
  provider: string;
  iconUrl: string;
  iconAlt: string;
  comingSoon?: boolean;
};

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: 'cod',
    title: 'Cash - COD',
    description: 'Pay in cash when your package arrives.',
    method: 'in_person',
    provider: 'Cash',
    iconUrl: 'https://icon-library.com/images/money-png-icon/money-png-icon-29.jpg',
    iconAlt: 'Cash on Delivery',
  },
  {
    id: 'vnpay',
    title: 'VNPay',
    description: 'Secure payment via VNPay with your preferred bank.',
    method: 'online',
    provider: 'VNPAY',
    iconUrl: 'https://vinadesign.vn/uploads/thumbnails/800/2023/05/vnpay-logo-vinadesign-25-12-59-16.jpg',
    iconAlt: 'VNPay',
  },
  {
    id: 'momo',
    title: 'MoMo',
    description: 'MoMo e-wallet integration',
    method: 'online',
    provider: 'MoMo',
    iconUrl: 'https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-MoMo-Square.png',
    iconAlt: 'MoMo',
    comingSoon: true,
  },
  {
    id: 'zalopay',
    title: 'ZaloPay',
    description: 'ZaloPay quick checkout',
    method: 'online',
    provider: 'ZaloPay',
    iconUrl: 'https://cdn.moveek.com/bundles/ornweb/partners/zalopay-icon.png',
    iconAlt: 'ZaloPay',
    comingSoon: true,
  },
];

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
    provider: 'VNPAY',
    transactionReference: '',
  },
});

const CheckoutPage = () => {
  const { customerToken } = useAuth();
  const { cart, vouchers, refresh, refreshVouchers } = useCart();
  const [form, setForm] = useState<CheckoutPayload>(() => createDefaultForm());
  const [voucherId, setVoucherId] = useState<number | undefined>();
  const [selectedVoucher, setSelectedVoucher] = useState<VoucherSummary | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPaymentOption, setSelectedPaymentOption] = useState<PaymentOptionId>('vnpay');
  const [quote, setQuote] = useState(cart);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const navigate = useNavigate();

  if (!customerToken) {
    return <p>Please log in to check out.</p>;
  }

  if (!cart) {
    return <p>Loading cart...</p>;
  }

  useEffect(() => {
    void refreshVouchers();
  }, [refreshVouchers]);

  useEffect(() => {
    setQuote(cart);
  }, [cart]);

  useEffect(() => {
    const loadQuote = async () => {
      if (!customerToken) return;
      try {
        const summary = await apiClient.getCart(customerToken, {
          voucherId,
          shippingMethod: form.shipping.method,
        });
        setQuote(summary);
        setQuoteError(null);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unable to update cart totals.';
        setQuoteError(message);
      }
    };
    void loadQuote();
  }, [customerToken, voucherId, form.shipping.method]);

  const handleShippingChange = (field: keyof CheckoutPayload['shipping'], value: string) => {
    setForm((prev) => ({ ...prev, shipping: { ...prev.shipping, [field]: value } }));
  };

  const handlePaymentOptionSelect = (optionId: PaymentOptionId) => {
    const option = PAYMENT_OPTIONS.find((item) => item.id === optionId);
    if (!option || option.comingSoon) return;
    setSelectedPaymentOption(optionId);
    setForm((prev) => ({
      ...prev,
      payment: {
        ...prev.payment,
        method: option.method,
        provider: option.provider,
        transactionReference: optionId === 'vnpay' ? prev.payment.transactionReference : undefined,
      },
    }));
    if (option.method !== 'online') {
      setPaymentError(null);
    }
  };

  if (cart.items.length === 0) {
    return (
      <section className="panel" style={{ maxWidth: 480, margin: '0 auto' }}>
        <h2>Your cart is empty</h2>
        <p style={{ color: '#64748b' }}>Add at least one product to your cart before proceeding to checkout.</p>
        <button className="btn btn-primary" onClick={() => navigate('/categories')}>
          Browse Products
        </button>
      </section>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customerToken) return;
    setSubmitting(true);
    setPaymentError(null);
    setSuccessMessage(null);
    try {
      let transactionReference = form.payment.transactionReference;
      let paymentUrl: string | null = null;
      if (form.payment.method === 'online') {
        const response = await apiClient.createVnPayPaymentLink(
          {
            transactionReference: transactionReference || undefined,
            orderInfo: `Checkout for ${form.shipping.fullName}`,
            voucherId,
            shippingMethod: form.shipping.method,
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
      setSuccessMessage('Order placed successfully. Our team will contact you soon!');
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
          <label style={{ display: 'flex', gap: 12, marginBottom: 10, alignItems: 'flex-start' }}>
            <input
              type="radio"
              checked={form.shipping.method === 'standard'}
              onChange={() => handleShippingChange('method', 'standard')}
            />
            <span>
              <strong>Standard Shipping</strong>
              <br />
              <small>
                3-5 business days · {formatCurrency(SHIPPING_FEES.standard)}
              </small>
            </span>
          </label>
          <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <input
              type="radio"
              checked={form.shipping.method === 'express'}
              onChange={() => handleShippingChange('method', 'express')}
            />
            <span>
              <strong>Express Shipping</strong>
              <br />
              <small>
                1-2 business days · {formatCurrency(SHIPPING_FEES.express)}
              </small>
            </span>
          </label>
        </div>

        <div style={{ marginTop: 20 }}>
          <h2>Payment Details</h2>
          <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
            {PAYMENT_OPTIONS.map((option) => {
              const isSelected = selectedPaymentOption === option.id;
              return (
                <button
                  type="button"
                  key={option.id}
                  onClick={() => handlePaymentOptionSelect(option.id)}
                  disabled={option.comingSoon}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: '12px 16px',
                    borderRadius: 12,
                    border: isSelected ? '2px solid #0ea5e9' : '1px solid var(--border-color)',
                    background: isSelected ? '#f0f9ff' : '#fff',
                    cursor: option.comingSoon ? 'not-allowed' : 'pointer',
                    opacity: option.comingSoon ? 0.6 : 1,
                    textAlign: 'left',
                  }}
                >
                  <div style={{ width: 48, height: 48, flexShrink: 0 }}>
                    <img
                      src={option.iconUrl}
                      alt={option.iconAlt}
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        objectFit: 'cover',
                        border: '1px solid #e2e8f0',
                      }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <strong>{option.title}</strong>
                    <p style={{ margin: '4px 0 0', color: option.comingSoon ? '#94a3b8' : '#475569' }}>
                      {option.comingSoon ? 'Coming soon' : option.description}
                    </p>
                  </div>
                  {option.comingSoon ? (
                    <span style={{ fontWeight: 600, color: '#f97316' }}>Soon</span>
                  ) : (
                    isSelected && <span style={{ color: '#0ea5e9', fontWeight: 700 }}>Selected</span>
                  )}
                </button>
              );
            })}
          </div>
          {successMessage && (
            <p style={{ marginTop: 12, color: '#16a34a', fontWeight: 600 }}>{successMessage}</p>
          )}
          {selectedPaymentOption === 'vnpay' && form.payment.transactionReference && (
            <div style={{ marginTop: 12 }}>
              <small style={{ color: '#64748b' }}>VNPay reference</small>
              <p style={{ margin: '4px 0 0', fontFamily: 'monospace' }}>{form.payment.transactionReference}</p>
            </div>
          )}
          {paymentError && (
            <p style={{ color: '#dc2626', margin: '12px 0 0' }}>
              {paymentError}
            </p>
          )}
        </div>

        <details style={{ marginTop: 16 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Available vouchers</summary>
          {vouchers.length === 0 && <p style={{ color: '#64748b' }}>No vouchers available.</p>}
          <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
            {vouchers.map((voucher) => (
              <div
                key={voucher.voucherId}
                style={{
                  border: '1px dashed var(--border-color)',
                  borderRadius: 12,
                  padding: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: selectedVoucher?.voucherId === voucher.voucherId ? '#ecfeff' : '#fff',
                  opacity: voucher.isExpired ? 0.6 : 1,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700 }}>{voucher.code}</div>
                  <div style={{ color: '#475569' }}>
                    {voucher.discountPercentage}% off • Expires {voucher.expirationDate}
                  </div>
                  <div style={{ color: '#94a3b8', fontSize: 12 }}>
                    Remaining: {voucher.quantity} {voucher.isExpired ? '(expired)' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setVoucherId(voucher.voucherId);
                    setSelectedVoucher(voucher);
                  }}
                  disabled={voucher.isExpired}
                >
                  Apply
                </button>
              </div>
            ))}
          </div>
        </details>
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
                <small>Quantity: {item.quantity}</small>
                <p style={{ fontWeight: 600 }}>{formatCurrency(item.price)}</p>
              </div>
            </div>
          ))}
        </div>
        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: 16, paddingTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Subtotal</span>
            <span>{formatCurrency(quote?.subtotal ?? cart.subtotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Shipping ({form.shipping.method === 'express' ? 'Express' : 'Standard'})</span>
            <span>{formatCurrency(quote?.shipping ?? 0)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Estimated Tax</span>
            <span>{formatCurrency(quote?.tax ?? cart.tax)}</span>
          </div>
          {selectedVoucher && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
              <span>Voucher ({selectedVoucher.discountPercentage}% off)</span>
              <span>-{formatCurrency(quote?.discount ?? 0)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, fontWeight: 700, fontSize: 18 }}>
            <span>Order Total</span>
            <span>{formatCurrency(quote?.total ?? cart.total)}</span>
          </div>
          {quoteError && <p style={{ color: '#dc2626', marginTop: 8 }}>{quoteError}</p>}
        </div>
        <button className="btn btn-primary" style={{ width: '100%', marginTop: 24 }} disabled={submitting}>
          {submitting ? 'Placing Order...' : 'Place Order'}
        </button>
      </section>
    </form>
  );
};

export default CheckoutPage;
