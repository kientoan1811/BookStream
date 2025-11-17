import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/ApiClient';

const VnPayReturnPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { customerToken } = useAuth();
  const [status, setStatus] = useState<'success' | 'failed'>('failed');
  const [message, setMessage] = useState('Processing VNPay response...');
  const [orderId, setOrderId] = useState<number | null>(null);

  const queryParams = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const result: Record<string, string> = {};
    params.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }, [location.search]);

  const applyQueryStatus = () => {
    const responseCode = queryParams.vnp_ResponseCode;
    const txnStatus = queryParams.vnp_TransactionStatus;
    if (responseCode === '00' && txnStatus === '00') {
      setStatus('success');
      setMessage('Payment confirmed by VNPay.');
    } else {
      setStatus('failed');
      setMessage('VNPay reported an unsuccessful transaction.');
    }
  };

  useEffect(() => {
    applyQueryStatus();
    if (!customerToken || !queryParams.vnp_TxnRef) {
      setStatus('failed');
      setMessage('Missing authentication or VNPay reference.');
      return;
    }
    const pendingOrderId = sessionStorage.getItem('vnpay_pending_order');
    if (pendingOrderId) {
      setOrderId(Number(pendingOrderId));
    }
    apiClient.confirmVnPayPayment(queryParams, customerToken)
      .then((response) => {
        setOrderId(response.orderId);
        if (response.paymentStatus === 'Paid') {
          setStatus('success');
          setMessage('Payment confirmed.');
          sessionStorage.removeItem('vnpay_pending_order');
        } else if (response.paymentStatus === 'Failed') {
          setStatus('failed');
          setMessage('Payment failed.');
        }
      })
      .catch((error) => {
        const err = error instanceof Error ? error.message : 'Unable to verify payment.';
        setStatus('failed');
        setMessage(err);
      });
  }, [customerToken, queryParams]);

  useEffect(() => {
    if (status === 'success' && orderId) {
      const handle = setTimeout(() => {
        navigate(`/order-confirmation/${orderId}`);
      }, 1500);
      return () => clearTimeout(handle);
    }
    return undefined;
  }, [status, orderId, navigate]);

  const statusConfig = {
    success: {
      gradient: 'linear-gradient(135deg, #dcfce7, #a7f3d0)',
      icon: '✅',
      title: 'Payment Successful',
      accent: '#16a34a',
    },
    failed: {
      gradient: 'linear-gradient(135deg, #fee2e2, #fecaca)',
      icon: '⚠️',
      title: 'Payment Failed',
      accent: '#dc2626',
    },
  } as const;

  const current = statusConfig[status];

  return (
    <section className="panel" style={{ maxWidth: 520, margin: '0 auto' }}>
      <div
        style={{
          textAlign: 'center',
          padding: '36px 24px',
          borderRadius: 20,
          background: current.gradient,
          boxShadow: '0 18px 45px rgba(15, 23, 42, 0.14)',
        }}
      >
        <div style={{ fontSize: 68, marginBottom: 14 }}>
          <span role="img" aria-label={current.title}>{current.icon}</span>
        </div>
        <h1 style={{ margin: '0 0 8px', color: current.accent }}>{current.title}</h1>
        <p style={{ color: '#475569', marginBottom: 8, fontWeight: 600 }}>
          {status === 'success' && orderId ? `Order #${orderId}` : 'Order status will update shortly.'}
        </p>
        <p style={{ color: '#1f2937', marginBottom: 28 }}>
          {message}
        </p>
        {status === 'success' && orderId && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Link to={`/order-confirmation/${orderId}`} className="btn btn-primary">
              Go to Order
            </Link>
            <Link to="/" className="btn btn-ghost">
              Continue Shopping
            </Link>
          </div>
        )}
        {status === 'failed' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {orderId && (
              <Link to={`/order-confirmation/${orderId}`} className="btn btn-secondary">
                Review Order Status
              </Link>
            )}
            <Link to="/" className="btn btn-ghost">
              Back to Home
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};

export default VnPayReturnPage;
