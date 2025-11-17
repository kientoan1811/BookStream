import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import type { AdminOrderSummary } from '../types';

const AdminProductsPage = () => {
  const { staffToken, logoutStaff } = useAuth();
  const [newProduct, setNewProduct] = useState({ name: '', price: 100000, stockQuantity: 10, publisherName: 'NXB Tre' });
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
        publisherName: newProduct.publisherName,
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
        softcopyLicense: undefined,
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
    return (
      <section className="panel">
        <h2>Staff Access Required</h2>
        <p>Log in from the Login page using a staff account to manage catalog items and orders.</p>
        <Link to="/login" className="btn btn-primary" style={{ marginTop: 12 }}>
          Go to Login
        </Link>
      </section>
    );
  }

  return (
    <div className="panel-stack" style={{ display: 'grid', gap: 24 }}>
      <section className="panel">
        <div className="section-header">
          <div>
            <h2>Product Inventory Management</h2>
            <p style={{ color: '#94a3b8', margin: 0 }}>Manage products sourced directly from MySQL.</p>
          </div>
          <button className="btn btn-secondary" onClick={logoutStaff}>
            Sign Out
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
          {['name', 'publisherName'].map((field) => (
            <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {field === 'publisherName' ? 'Publisher' : 'Name'}
              <input value={(newProduct as Record<string, string | number>)[field] as string} onChange={(event) => setNewProduct({ ...newProduct, [field]: event.target.value })} />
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
        <table className="table-card">
          <thead>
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
                const shippingDestination = order.shippingAddress ?? order.customerAddress ?? 'N/A';
                const logisticsAddress =
                  order.shippingAddress &&
                  order.customerAddress &&
                  order.shippingAddress !== order.customerAddress
                    ? order.shippingAddress
                    : null;
                const placedDate = new Date(order.orderDate).toLocaleString();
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
                          <div style={{ background: '#f8fafc', borderRadius: 12, padding: 16, display: 'grid', gap: 16 }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32 }}>
                              <div style={{ minWidth: 220, flex: '1 1 260px' }}>
                                <h4 style={{ marginTop: 0 }}>Order Details</h4>
                                <p style={{ margin: '4px 0', color: '#475569' }}>Placed on {placedDate}</p>
                                {order.customerEmail && (
                                  <p style={{ margin: '4px 0', color: '#475569' }}>Email: {order.customerEmail}</p>
                                )}
                                <p style={{ margin: '4px 0', color: '#475569' }}>Customer Address: {order.customerAddress ?? 'N/A'}</p>
                                <p style={{ margin: '4px 0', color: '#475569' }}>Shipping To: {shippingDestination}</p>
                                {logisticsAddress && (
                                  <p style={{ margin: '4px 0', color: '#475569' }}>Logistics Route: {logisticsAddress}</p>
                                )}
                                {order.shippingMethod && (
                                  <p style={{ margin: '4px 0', color: '#475569' }}>Method: {order.shippingMethod}</p>
                                )}
                              </div>
                              <div style={{ minWidth: 220, flex: '1 1 240px' }}>
                                <h4 style={{ marginTop: 0 }}>Payment Information</h4>
                                <p style={{ margin: '4px 0', color: '#475569' }}>
                                  Status: <strong>{order.paymentStatus ?? 'Pending'}</strong>
                                </p>
                                <p style={{ margin: '4px 0', color: '#475569' }}>
                                  Provider: {order.paymentProvider ?? 'N/A'}
                                </p>
                                <p style={{ margin: '4px 0', color: '#475569' }}>
                                  Bank: {order.paymentBank ?? 'N/A'}
                                </p>
                                <p style={{ margin: '4px 0', color: '#475569' }}>
                                  Transaction Reference: {order.transactionReference ?? 'N/A'}
                                </p>
                              </div>
                            </div>
                            <div>
                              <h4 style={{ marginTop: 0 }}>Items</h4>
                              <div style={{ display: 'grid', gap: 8 }}>
                                {order.items.map((item) => (
                                  <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>
                                      {item.name} (x{item.quantity})
                                    </span>
                                    <strong>{formatCurrency(item.price)}</strong>
                                  </div>
                                ))}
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
