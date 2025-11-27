import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import type { AdminOrderSummary } from '../types';

const AdminProductsPage = () => {
  const { staffToken, logoutStaff } = useAuth();
  const navigate = useNavigate();
  const [newProduct, setNewProduct] = useState({ name: '', price: 100000, stockQuantity: 10, publisherId: 1 });
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const inventoryState = useAsyncData(() => {
    if (!staffToken) return Promise.resolve([]);
    return apiClient.getAdminProducts(staffToken);
  }, [staffToken]);

  const ordersState = useAsyncData(() => {
    if (!staffToken) return Promise.resolve<AdminOrderSummary[]>([]);
    return apiClient.getAdminOrders(staffToken);
  }, [staffToken]);

  const handleCreate = async () => {
    if (!staffToken) return;
    await apiClient.createAdminProduct(
      {
        name: newProduct.name,
        description: 'Created via admin panel',
        price: newProduct.price,
        stockQuantity: newProduct.stockQuantity,
        taxIdNumber: 'MFRVN01',
        productType: 'book',
        publisherId: newProduct.publisherId,
        isbn: undefined,
        publicationDate: undefined,
        edition: undefined,
        authorIds: [1],
        categories: ['Admin'],
        isHardcopy: false,
        hasSoftcopy: false,
        hardcopyBinding: undefined,
        hardcopyPrintEdition: undefined,
        hardcopySize: undefined,
        softcopyFileFormat: undefined,
        softcopyLicenseKey: undefined,
        nonBookBrand: undefined,
        nonBookMaterial: undefined,
        nonBookType: undefined,
      },
      staffToken,
    );
    await inventoryState.refresh();
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!staffToken) return;
    const confirmed = window.confirm('Delete this product?');
    if (!confirmed) return;
    await apiClient.deleteAdminProduct(productId, staffToken);
    await inventoryState.refresh();
  };

  if (!staffToken) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="panel-stack" style={{ display: 'grid', gap: 24 }}>
      <section className="panel">
        <div className="section-header">
          <div>
            <h2>Product Inventory Management</h2>
            <p style={{ color: '#94a3b8', margin: 0 }}>Manage products straight from the catalog backend.</p>
          </div>
          <button
            className="btn btn-secondary"
            onClick={() => {
              logoutStaff();
              navigate('/');
            }}
          >
            Sign Out
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
          {['name', 'publisherId'].map((field) => (
            <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {field === 'publisherId' ? 'Publisher ID' : 'Name'}
              <input
                value={(newProduct as Record<string, string | number>)[field] as string}
                onChange={(event) =>
                  setNewProduct({
                    ...newProduct,
                    [field]: field === 'publisherId' ? Number(event.target.value) : event.target.value,
                  })
                }
              />
            </label>
          ))}
          {['price', 'stockQuantity'].map((field) => (
            <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {field === 'stockQuantity' ? 'Stock Quantity' : 'Price'}
              <input
                type="number"
                value={(newProduct as Record<string, string | number>)[field] as number}
                onChange={(event) => setNewProduct({ ...newProduct, [field]: Number(event.target.value) })}
              />
            </label>
          ))}
          <button className="btn btn-primary" onClick={handleCreate}>
            Add Product
          </button>
        </div>
        {inventoryState.error && <p style={{ color: '#ef4444' }}>{inventoryState.error}</p>}
        <div style={{ maxHeight: 480, overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 12 }}>
          <table className="table-card" style={{ margin: 0 }}>
            <thead style={{ position: 'sticky', top: 0, background: '#fff' }}>
              <tr>
                <th>Title</th>
                <th>Authors</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Publisher</th>
                <th>Manufacturer</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {inventoryState.data?.map((product) => (
                <tr key={product.productId}>
                  <td>{product.name}</td>
                  <td>{product.authors.join(', ')}</td>
                  <td>{formatCurrency(product.price)}</td>
                  <td>{product.stockQuantity}</td>
                  <td>{product.publisher ?? 'N/A'}</td>
                  <td>{product.manufacturer ?? 'N/A'}</td>
                  <td>
                    <button type="button" className="btn btn-ghost" onClick={() => handleDeleteProduct(product.productId)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="section-header">
          <div>
            <h2>Customer Orders</h2>
            <p style={{ color: '#94a3b8', margin: 0 }}>Track customer purchase status, payment, and shipping updates.</p>
          </div>
          <button className="btn btn-secondary" onClick={() => ordersState.refresh()}>
            Refresh Orders
          </button>
        </div>
        {ordersState.error && <p style={{ color: '#ef4444' }}>{ordersState.error}</p>}
        <div style={{ overflowX: 'auto' }}>
          <table className="table-card">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Status</th>
                <th>Payment Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {ordersState.data?.map((order) => {
                const placedDate = new Date(order.orderDate).toLocaleString();
                const itemCount = order.itemCount ?? order.items.reduce((acc, item) => acc + item.quantity, 0);
                const itemsTotal = order.itemsTotal ?? order.items.reduce((acc, item) => acc + item.price * item.quantity, 0);
                const badges = [
                  { label: order.orderStatus, color: order.orderStatus === 'Paid' ? '#16a34a' : '#dc2626' },
                  { label: order.paymentStatus ?? 'Payment Pending', color: '#2563eb' },
                  { label: order.shippingMethod ?? 'Shipping pending', color: '#7c3aed' },
                ];
                return (
                  <>
                    <tr key={order.orderId}>
                      <td>#{order.orderId}</td>
                      <td>{order.customerName}</td>
                      <td>{formatCurrency(order.total)}</td>
                      <td>
                        <span style={{ color: order.orderStatus === 'Paid' ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
                          {order.orderStatus}
                        </span>
                      </td>
                      <td>{order.paymentStatus ?? 'Pending'}</td>
                      <td>
                        <button className="btn btn-ghost" onClick={() => setExpandedOrderId(expandedOrderId === order.orderId ? null : order.orderId)}>
                          {expandedOrderId === order.orderId ? 'Hide Details' : 'View Details'}
                        </button>
                      </td>
                    </tr>
                    {expandedOrderId === order.orderId && (
                      <tr>
                        <td colSpan={6}>
                          <div style={{ background: '#f8fafc', borderRadius: 12, padding: 16, display: 'grid', gap: 16, border: '1px solid var(--border-color)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                              <div>
                                <h4 style={{ margin: '0 0 4px 0' }}>Order #{order.orderId}</h4>
                                <p style={{ margin: 0, color: '#475569' }}>Placed {placedDate}</p>
                              </div>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {badges.map((badge) => (
                                  <span key={badge.label} style={{ background: badge.color + '1a', color: badge.color, padding: '6px 10px', borderRadius: 20, fontWeight: 600, fontSize: 12 }}>
                                    {badge.label}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 16 }}>
                              <div style={{ background: '#fff', borderRadius: 12, padding: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: 12, letterSpacing: 0.4, color: '#475569' }}>Customer</div>
                                <div style={{ fontWeight: 700 }}>{order.customerName}</div>
                                {order.customerEmail && <div style={{ color: '#475569', marginTop: 4 }}>{order.customerEmail}</div>}
                                <div style={{ color: '#475569', marginTop: 6 }}>
                                  {order.customerAddress || 'No customer address recorded'}
                                </div>
                              </div>

                              <div style={{ background: '#fff', borderRadius: 12, padding: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: 12, letterSpacing: 0.4, color: '#475569' }}>Shipping</div>
                                <div style={{ fontWeight: 700 }}>{order.shippingMethod ?? 'Pending'}</div>
                                <div style={{ color: '#475569', marginTop: 6 }}>
                                  {order.shippingAddress ?? 'No shipping address yet'}
                                </div>
                              </div>

                              <div style={{ background: '#fff', borderRadius: 12, padding: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: 12, letterSpacing: 0.4, color: '#475569' }}>Payment</div>
                                <div style={{ fontWeight: 700, color: order.paymentStatus === 'Paid' ? '#16a34a' : '#dc2626' }}>
                                  {order.paymentStatus ?? 'Pending'}
                                </div>
                                <div style={{ color: '#475569', marginTop: 6 }}>
                                  Provider: {order.paymentProvider ?? 'N/A'}
                                </div>
                                <div style={{ color: '#475569' }}>Bank: {order.paymentBank ?? 'N/A'}</div>
                                <div style={{ color: '#475569', wordBreak: 'break-all' }}>
                                  Reference: {order.transactionReference ?? '—'}
                                </div>
                              </div>
                            </div>

                            <div style={{ background: '#fff', borderRadius: 12, padding: 12, border: '1px solid var(--border-color)', display: 'grid', gap: 10 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h4 style={{ margin: 0 }}>Items ({itemCount})</h4>
                                <div style={{ color: '#475569' }}>Items total: {formatCurrency(itemsTotal)}</div>
                              </div>
                              <div style={{ display: 'grid', gap: 8 }}>
                                {order.items.map((item) => (
                                  <div
                                    key={item.productId}
                                    style={{
                                      display: 'grid',
                                      gridTemplateColumns: '1fr 80px 80px',
                                      alignItems: 'center',
                                      gap: 8,
                                      padding: '8px 0',
                                      borderBottom: '1px solid var(--border-color)',
                                    }}
                                  >
                                    <div>
                                      <div style={{ fontWeight: 600 }}>{item.name}</div>
                                      <div style={{ color: '#64748b', fontSize: 12 }}>#{item.productId}</div>
                                    </div>
                                    <div style={{ textAlign: 'right', color: '#475569' }}>Qty: {item.quantity}</div>
                                    <div style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(item.price)}</div>
                                  </div>
                                ))}
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16, fontWeight: 700 }}>
                                <span style={{ color: '#475569' }}>Order Total:</span>
                                <span>{formatCurrency(order.total)}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default AdminProductsPage;
