import { FiMinus, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/format';

const CartPage = () => {
  const navigate = useNavigate();
  const { customerToken } = useAuth();
  const { cart, loading, updateQuantity, removeItem } = useCart();

  if (!customerToken) {
    return <p>Please log in to view your cart.</p>;
  }

  if (loading || !cart) {
    return <p>Loading cart...</p>;
  }

  const isCartEmpty = cart.items.length === 0;
  const discount = cart.discount ?? 0;
  const previewTotal = Math.max(0, cart.subtotal + cart.tax - discount);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 30, alignItems: 'start' }}>
      <section className="panel">
        <h2>Your Shopping Cart</h2>
        {isCartEmpty && <p style={{ color: '#94a3b8' }}>Your cart is empty. Add items from the store to continue.</p>}
        {cart.items.map((item) => (
          <div key={item.productId} style={{ display: 'flex', gap: 20, borderBottom: '1px solid var(--border-color)', padding: '20px 0' }}>
            <div
              style={{
                width: 100,
                height: 100,
                borderRadius: 16,
                background: '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span>{item.name.slice(0, 1)}</span>
            </div>
            <div style={{ flex: 1 }}>
              <h3 style={{ margin: '0 0 4px' }}>{item.name}</h3>
              <p style={{ color: '#94a3b8' }}>{item.authors.join(', ')}</p>
              <strong>{formatCurrency(item.price)}</strong>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid var(--border-color)', borderRadius: 999, padding: '6px 12px' }}>
                <button type="button" className="btn btn-ghost" onClick={() => updateQuantity(item.productId, Math.max(1, item.quantity - 1))}>
                  <FiMinus />
                </button>
                <span style={{ minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                <button type="button" className="btn btn-ghost" onClick={() => updateQuantity(item.productId, item.quantity + 1)}>
                  <FiPlus />
                </button>
              </div>
              <button type="button" className="btn btn-ghost" onClick={() => removeItem(item.productId)} style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: 6 }}>
                <FiTrash2 /> Remove
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <h3>Order Summary</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', margin: '12px 0' }}>
          <span>Subtotal</span>
          <span>{formatCurrency(cart.subtotal)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', margin: '12px 0' }}>
          <span>Estimated Tax</span>
          <span>{formatCurrency(cart.tax)}</span>
        </div>
        {discount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '12px 0', color: '#16a34a' }}>
            <span>Discount</span>
            <span>-{formatCurrency(discount)}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', margin: '20px 0', fontWeight: 700, fontSize: 18 }}>
          <span>Order Total</span>
          <span>{formatCurrency(previewTotal)}</span>
        </div>
        <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => !isCartEmpty && navigate('/checkout')} disabled={isCartEmpty}>
          Proceed to Checkout
        </button>
        <button className="btn btn-secondary" style={{ width: '100%', marginTop: 12 }} onClick={() => navigate('/categories')}>
          Continue Shopping
        </button>
      </section>
    </div>
  );
};

export default CartPage;
