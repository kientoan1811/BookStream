import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/ApiClient';
import { formatCurrency } from '../utils/format';
import type { AdminOrderSummary, AdminProduct, UpsertProductPayload } from '../types';

type Section = 'overview' | 'books' | 'orders' | 'customers' | 'staff' | 'inventory' | 'vouchers';
type StatusFilter = 'all' | 'pending' | 'confirmed' | 'shipping' | 'completed' | 'cancelled';

const statusColor = (status: string) => {
  const palette: Record<string, string> = {
    pending: '#eab308',
    confirmed: '#2563eb',
    shipping: '#06b6d4',
    completed: '#16a34a',
    cancelled: '#dc2626',
  };
  return palette[status.toLowerCase()] ?? '#475569';
};

const makeBookPayload = (input: {
  name: string;
  price: number;
  stockQuantity: number;
  categories?: string[];
  authors?: string[];
  description?: string;
}): UpsertProductPayload => ({
  name: input.name,
  description: input.description ?? 'Managed from admin dashboard',
  price: input.price,
  stockQuantity: input.stockQuantity,
  taxIdNumber: 'MFRVN01',
  productType: 'book',
  publisherId: 1,
  isbn: undefined,
  publicationDate: undefined,
  edition: undefined,
  authorIds: [1],
  categories: input.categories ?? ['General'],
  isHardcopy: true,
  hardcopyBinding: 'Paperback',
  hardcopySize: 'Standard',
  hardcopyPrintEdition: '1st',
  hasSoftcopy: false,
  softcopyLicenseKey: undefined,
  softcopyFileFormat: undefined,
  nonBookBrand: undefined,
  nonBookMaterial: undefined,
  nonBookType: undefined,
});

const AdminDashboardPage = () => {
  const { staffToken, logoutStaff } = useAuth();
  const navigate = useNavigate();

  const toastTimer = useRef<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (message: string) => {
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    setToastMessage(message);
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2400);
  };

  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [bookSearch, setBookSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<StatusFilter>('all');
  const [voucherForm, setVoucherForm] = useState({ code: '', discountPercentage: 5, dateIssued: '', expirationDate: '' });
  const [newBook, setNewBook] = useState({ name: '', price: 120000, stockQuantity: 10, categories: 'General', authors: 'Unknown' });
  const [staffForm, setStaffForm] = useState({
    staffId: '',
    username: '',
    password: '',
    fullName: '',
    role: 'Manager',
    email: '',
    salary: 0,
  });

  const productsState = useAsyncData(() => (staffToken ? apiClient.getAdminProducts(staffToken) : Promise.resolve<AdminProduct[]>([])), [staffToken]);
  const ordersState = useAsyncData(() => (staffToken ? apiClient.getAdminOrders(staffToken) : Promise.resolve<AdminOrderSummary[]>([])), [staffToken]);
  const vouchersState = useAsyncData(() => (staffToken ? apiClient.getAdminVouchers(staffToken) : Promise.resolve<any[]>([])), [staffToken]);
  const staffState = useAsyncData(() => (staffToken ? apiClient.getAdminStaff(staffToken) : Promise.resolve<any[]>([])), [staffToken]);
  const customersState = useAsyncData(() => (staffToken ? apiClient.getAdminCustomers(staffToken) : Promise.resolve<any[]>([])), [staffToken]);
  const filteredProducts = useMemo(
    () => (productsState.data ?? []).filter((item) => item.name.toLowerCase().includes(bookSearch.toLowerCase())),
    [productsState.data, bookSearch],
  );

  const filteredOrders = useMemo(() => {
    if (!ordersState.data) return [];
    if (orderStatusFilter === 'all') return ordersState.data;
    return ordersState.data.filter((order) => order.orderStatus.toLowerCase() === orderStatusFilter);
  }, [ordersState.data, orderStatusFilter]);

  const kpis = useMemo(() => {
    const revenue = (ordersState.data ?? []).reduce((sum, order) => sum + Number(order.total ?? 0), 0);
    const uniqueCustomers = new Set((ordersState.data ?? []).map((order) => order.customerName)).size;
    const totalBooks = (productsState.data ?? []).length;
    const totalOrders = (ordersState.data ?? []).length;
    return { revenue, uniqueCustomers, totalBooks, totalOrders };
  }, [ordersState.data, productsState.data]);

  const monthlyRevenue = useMemo(() => {
    const map = new Map<string, number>();
    (ordersState.data ?? []).forEach((order) => {
      const date = new Date(order.orderDate);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, (map.get(key) ?? 0) + Number(order.total ?? 0));
    });
    return Array.from(map.entries())
      .sort()
      .slice(-6)
      .map(([key, value]) => {
        const [, month] = key.split('-');
        return { month, value };
      });
  }, [ordersState.data]);

  const topSellers = useMemo(() => {
    const counts: Record<string, { name: string; qty: number }> = {};
    (ordersState.data ?? []).forEach((order) => {
      (order.items ?? []).forEach((item) => {
        const entry = counts[item.productId] ?? { name: item.name, qty: 0 };
        entry.qty += item.quantity;
        counts[item.productId] = entry;
      });
    });
    return Object.entries(counts)
      .map(([productId, { name, qty }]) => ({ productId: Number(productId), name, quantity: qty }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [ordersState.data]);

  const show = (section: Section, node: ReactNode) => (activeSection === section ? node : null);

  const handleCreateBook = async () => {
    if (!staffToken || !newBook.name.trim()) return;
    await apiClient.createAdminProduct(
      makeBookPayload({
        name: newBook.name,
        price: newBook.price,
        stockQuantity: newBook.stockQuantity,
        categories: newBook.categories
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        authors: newBook.authors
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
      }),
      staffToken,
    );
    setNewBook({ ...newBook, name: '' });
    await productsState.refresh();
  };

  const handleUpdateBook = async (product: AdminProduct) => {
    if (!staffToken) return;
    const price = Number(prompt('Update price', String(product.price)));
    if (Number.isNaN(price)) return;
    const stock = Number(prompt('Update stock quantity', String(product.stockQuantity)));
    if (Number.isNaN(stock)) return;
    await apiClient.updateAdminProduct(
      product.productId,
      makeBookPayload({
        name: product.name,
        price,
        stockQuantity: stock,
        categories: product.categories,
        authors: product.authors,
      }),
      staffToken,
    );
    await productsState.refresh();
  };

  const handleDeleteBook = async (productId: number) => {
    if (!staffToken) return;
    const confirmed = window.confirm('Delete this book?');
    if (!confirmed) return;
    await apiClient.deleteAdminProduct(productId, staffToken);
    await productsState.refresh();
  };

  const handleOrderStatus = async (orderId: number, status: string) => {
    if (!staffToken) return;
    await apiClient.updateAdminOrderStatus(orderId, status, staffToken);
    await ordersState.refresh();
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!staffToken) return;
    const confirmed = window.confirm('Cancel this order?');
    if (!confirmed) return;
    await apiClient.updateAdminOrderStatus(orderId, 'cancelled', staffToken);
    await ordersState.refresh();
  };

  const handleCreateVoucher = async () => {
    if (!staffToken || !voucherForm.code.trim()) return;
    await apiClient.createAdminVoucher(
      {
        code: voucherForm.code.trim(),
        discountPercentage: voucherForm.discountPercentage,
        dateIssued: voucherForm.dateIssued || undefined,
        expirationDate: voucherForm.expirationDate || undefined,
      },
      staffToken,
    );
    setVoucherForm({ code: '', discountPercentage: 5, dateIssued: '', expirationDate: '' });
    await vouchersState.refresh();
    showToast('Voucher created');
  };

  const handleDeleteVoucher = async (voucherId: number) => {
    if (!staffToken) return;
    const confirmed = window.confirm('Delete this voucher?');
    if (!confirmed) return;
    await apiClient.deleteAdminVoucher(voucherId, staffToken);
    await vouchersState.refresh();
  };

  const handleCreateStaff = async () => {
    if (!staffToken || !staffForm.username || !staffForm.password || !staffForm.fullName || !staffForm.staffId) return;
    await apiClient.createAdminStaff(
      {
        staff_id: staffForm.staffId,
        full_name: staffForm.fullName,
        username: staffForm.username,
        password: staffForm.password,
        role: staffForm.role,
        email: staffForm.email || undefined,
        salary: staffForm.salary,
      },
      staffToken,
    );
    setStaffForm({ staffId: '', username: '', password: '', fullName: '', role: 'Manager', email: '', salary: 0 });
    await staffState.refresh();
  };

  const handleUpdateStaff = async (staffId: string, currentRole: string) => {
    if (!staffToken) return;
    const nextRole = prompt('Update role', currentRole);
    if (!nextRole) return;
    await apiClient.updateAdminStaff(staffId, { role: nextRole }, staffToken);
    await staffState.refresh();
    showToast('Staff role updated');
  };

  const handleDeleteStaff = async (staffId: string) => {
    if (!staffToken) return;
    const confirmed = window.confirm('Delete this staff account?');
    if (!confirmed) return;
    await apiClient.deleteAdminStaff(staffId, staffToken);
    await staffState.refresh();
    showToast('Staff deleted');
  };

  const handleDeleteCustomer = async (customerId: number) => {
    if (!staffToken) return;
    const confirmed = window.confirm('Delete this customer?');
    if (!confirmed) return;
    await apiClient.deleteAdminCustomer(customerId, staffToken);
    await customersState.refresh();
  };

  if (!staffToken) {
    return <Navigate to="/" replace />;
  }

  return (
    <div style={{ padding: '24px 32px' }}>
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#ecfdf3',
            color: '#15803d',
            border: '1px solid #bbf7d0',
            borderRadius: 12,
            padding: '12px 18px',
            boxShadow: '0 12px 30px rgba(0,0,0,0.15)',
            fontWeight: 700,
            zIndex: 1200,
          }}
        >
          {toastMessage}
        </div>
      )}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '260px 1fr',
          gap: 20,
          alignItems: 'start',
        }}
      >
        <aside
          style={{
            background: '#f8fafc',
            color: '#0f172a',
            borderRadius: 18,
            padding: 20,
            boxShadow: '0 12px 36px rgba(15,23,42,0.12)',
            position: 'sticky',
            top: 100,
            height: 'fit-content',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>Admin Panel</div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>Bookstore</div>
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => {
                logoutStaff();
                navigate('/');
              }}
            >
              Sign out
            </button>
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            {([
              ['overview', 'Dashboard Overview'],
              ['books', 'Books'],
              ['orders', 'Orders'],
              ['customers', 'Customers'],
              ['staff', 'Staff & Roles'],
              ['inventory', 'Inventory'],
              ['vouchers', 'Vouchers'],
            ] as [Section, string][]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveSection(key)}
                style={{
                  border: 'none',
                  borderRadius: 12,
                  padding: '12px 14px',
                  textAlign: 'left',
                  background: activeSection === key ? '#e0f2fe' : 'transparent',
                  color: '#0f172a',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background 0.2s ease',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </aside>

        <div style={{ display: 'grid', gap: 20 }}>
          <div
            style={{
              background: '#fff',
              padding: '18px 20px',
              borderRadius: 18,
              border: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 16px 45px rgba(15,23,42,0.08)',
              position: 'static',
            }}
          >
            <div>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Admin / {activeSection}</div>
              <h1 style={{ margin: 0 }}>Book Store Management</h1>
            </div>
            <button className="btn btn-primary" onClick={() => navigate('/account')}>
              Account
            </button>
          </div>

          {show(
            'overview',
            <section className="panel" style={{ display: 'grid', gap: 16 }}>
              <div className="card-grid">
                <div className="stat-card">
                  <div style={{ color: '#94a3b8', marginBottom: 6 }}>Total Revenue</div>
                  <div style={{ fontSize: 26, fontWeight: 700 }}>{formatCurrency(kpis.revenue)}</div>
                </div>
                <div className="stat-card">
                  <div style={{ color: '#94a3b8', marginBottom: 6 }}>Total Orders</div>
                  <div style={{ fontSize: 26, fontWeight: 700 }}>{kpis.totalOrders}</div>
                </div>
                <div className="stat-card">
                  <div style={{ color: '#94a3b8', marginBottom: 6 }}>Total Customers</div>
                  <div style={{ fontSize: 26, fontWeight: 700 }}>{kpis.uniqueCustomers}</div>
                </div>
                <div className="stat-card">
                  <div style={{ color: '#94a3b8', marginBottom: 6 }}>Total Books</div>
                  <div style={{ fontSize: 26, fontWeight: 700 }}>{kpis.totalBooks}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
                <div className="panel" style={{ background: '#fff', color: '#0f172a' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 style={{ margin: 0 }}>Monthly Revenue</h3>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${monthlyRevenue.length || 1}, 1fr)`, gap: 10, alignItems: 'end', height: 180 }}>
                    {monthlyRevenue.map((point) => (
                      <div key={point.month} style={{ textAlign: 'center' }}>
                        <div
                          style={{
                            margin: '0 auto',
                            width: '70%',
                            height: `${(point.value / Math.max(...monthlyRevenue.map((p) => p.value))) * 160}px`,
                            background: 'linear-gradient(180deg, #38bdf8, #0ea5e9)',
                            borderRadius: 10,
                          }}
                        />
                        <div style={{ marginTop: 6, color: '#475569' }}>{point.month}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="panel" style={{ display: 'grid', gap: 12 }}>
                  <h3 style={{ margin: '12px 0 4px 0' }}>Top Selling</h3>
                  <div style={{ maxHeight: 220, overflow: 'auto', border: '1px solid var(--border-color)', borderRadius: 12 }}>
                    <table className="table-card" style={{ margin: 0 }}>
                      <thead style={{ position: 'sticky', top: 0, background: '#fff' }}>
                        <tr>
                          <th style={{ textAlign: 'left' }}>Product</th>
                          <th style={{ textAlign: 'right' }}>Sold</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topSellers.map((item) => (
                          <tr key={item.productId}>
                            <td>{item.name}</td>
                            <td style={{ textAlign: 'right', color: '#16a34a', fontWeight: 700 }}>{item.quantity}</td>
                          </tr>
                        ))}
                        {topSellers.length === 0 && (
                          <tr>
                            <td colSpan={2} style={{ color: '#94a3b8', textAlign: 'center' }}>
                              No sales yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="panel">
                <div className="section-header">
                  <div>
                    <h3 style={{ margin: 0 }}>Recent Orders</h3>
                  </div>
                  <button className="btn btn-secondary" onClick={() => ordersState.refresh()}>
                    Refresh
                  </button>
                </div>
                <div style={{ maxHeight: 320, overflow: 'auto', border: '1px solid var(--border-color)', borderRadius: 12 }}>
                  <table className="table-card" style={{ margin: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
                      <tr>
                        <th>ID</th>
                        <th>Customer</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(ordersState.data ?? []).map((order) => (
                        <tr key={order.orderId}>
                          <td>#{order.orderId}</td>
                          <td>{order.customerName}</td>
                          <td style={{ color: statusColor(order.orderStatus), fontWeight: 600 }}>{order.orderStatus}</td>
                          <td>{order.paymentStatus ?? 'Pending'}</td>
                          <td>{formatCurrency(order.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>,
          )}

          {show(
            'books',
            <section className="panel" style={{ display: 'grid', gap: 16 }}>
              <div className="section-header">
                <div>
                  <h2 style={{ margin: 0 }}>Books Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Search, add, edit, delete books (real DB).</p>
                </div>
                <input
                  className="search-input"
                  placeholder="Search books..."
                  value={bookSearch}
                  onChange={(event) => setBookSearch(event.target.value)}
                />
              </div>

              <div className="form-grid">
                <label style={{ display: 'grid', gap: 6 }}>
                  Title
                  <input value={newBook.name} onChange={(event) => setNewBook({ ...newBook, name: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Price
                  <input
                    type="number"
                    value={newBook.price}
                    onChange={(event) => setNewBook({ ...newBook, price: Number(event.target.value) })}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Stock
                  <input
                    type="number"
                    value={newBook.stockQuantity}
                    onChange={(event) => setNewBook({ ...newBook, stockQuantity: Number(event.target.value) })}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Categories (comma separated)
                  <input value={newBook.categories} onChange={(event) => setNewBook({ ...newBook, categories: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Authors (comma separated)
                  <input value={newBook.authors} onChange={(event) => setNewBook({ ...newBook, authors: event.target.value })} />
                </label>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button className="btn btn-primary" onClick={handleCreateBook}>
                    Add Book
                  </button>
                </div>
              </div>

              <div style={{ maxHeight: 520, overflow: 'auto', border: '1px solid var(--border-color)', borderRadius: 14 }}>
                <table className="table-card" style={{ margin: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th>Title</th>
                      <th>Authors</th>
                      <th>Categories</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product.productId}>
                        <td>{product.name}</td>
                        <td>{product.authors.join(', ') || 'N/A'}</td>
                        <td>{product.categories.join(', ') || 'N/A'}</td>
                        <td>{formatCurrency(product.price)}</td>
                        <td>{product.stockQuantity}</td>
                        <td style={{ display: 'flex', gap: 8 }}>
                          <button className="btn btn-ghost" onClick={() => handleUpdateBook(product)}>
                            Edit
                          </button>
                          <button className="btn btn-ghost" onClick={() => handleDeleteBook(product.productId)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>,
          )}

          {show(
            'orders',
            <section className="panel" style={{ display: 'grid', gap: 12 }}>
              <div className="section-header">
                <div>
                  <h2 style={{ margin: 0 }}>Orders Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Update status directly in database.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {(['all', 'pending', 'confirmed', 'shipping', 'completed', 'cancelled'] as StatusFilter[]).map((status) => (
                    <button
                      key={status}
                      className="btn btn-secondary"
                      style={{ background: orderStatusFilter === status ? '#0ea5e9' : '#eaf5ff', color: orderStatusFilter === status ? '#fff' : '#0ea5e9' }}
                      onClick={() => setOrderStatusFilter(status)}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ maxHeight: 540, overflow: 'auto' }}>
                <table className="table-card">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th>Payment</th>
                      <th>Total</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr key={order.orderId}>
                        <td>#{order.orderId}</td>
                        <td>{order.customerName}</td>
                        <td style={{ color: statusColor(order.orderStatus), fontWeight: 600 }}>{order.orderStatus}</td>
                        <td>{order.paymentStatus ?? 'Pending'}</td>
                        <td>{formatCurrency(order.total)}</td>
                        <td style={{ display: 'flex', gap: 8 }}>
                          <select value={order.orderStatus} onChange={(event) => handleOrderStatus(order.orderId, event.target.value)}>
                            {['pending', 'confirmed', 'shipping', 'completed', 'cancelled'].map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          <button className="btn btn-ghost" onClick={() => handleCancelOrder(order.orderId)}>
                            Cancel
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>,
          )}

          {show(
            'customers',
            <section className="panel" style={{ display: 'grid', gap: 12 }}>
              <div className="section-header">
                <div>
                  <h2 style={{ margin: 0 }}>Customers Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Data synced from database.</p>
                </div>
                <button className="btn btn-secondary" onClick={() => customersState.refresh()}>
                  Refresh
                </button>
              </div>
              <div style={{ maxHeight: 520, overflow: 'auto' }}>
                <table className="table-card">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Total Orders</th>
                      <th>Total Spent</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {(customersState.data ?? []).map((customer) => (
                      <tr key={customer.customer_id ?? customer.customerId}>
                        <td>{customer.name ?? customer.username}</td>
                        <td>{customer.email ?? 'N/A'}</td>
                        <td>{customer.total_orders ?? customer.totalOrders ?? 0}</td>
                        <td>{formatCurrency(Number(customer.total_spent ?? customer.totalSpent ?? 0))}</td>
                        <td>
                          <button className="btn btn-ghost" onClick={() => handleDeleteCustomer(customer.customer_id ?? customer.customerId)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>,
          )}

          {show(
            'staff',
            <section className="panel" style={{ display: 'grid', gap: 12 }}>
              <div className="section-header">
                <div>
                  <h2 style={{ margin: 0 }}>Staff & Roles</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Manage staff accounts and roles.</p>
                </div>
              </div>
              <div className="form-grid">
                <label style={{ display: 'grid', gap: 6 }}>
                  Staff ID
                  <input value={staffForm.staffId} onChange={(event) => setStaffForm({ ...staffForm, staffId: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Username
                  <input value={staffForm.username} onChange={(event) => setStaffForm({ ...staffForm, username: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Password
                  <input value={staffForm.password} onChange={(event) => setStaffForm({ ...staffForm, password: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Full Name
                  <input value={staffForm.fullName} onChange={(event) => setStaffForm({ ...staffForm, fullName: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Role
                  <input value={staffForm.role} onChange={(event) => setStaffForm({ ...staffForm, role: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Email
                  <input value={staffForm.email} onChange={(event) => setStaffForm({ ...staffForm, email: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Salary
                  <input
                    type="number"
                    value={staffForm.salary}
                    onChange={(event) => setStaffForm({ ...staffForm, salary: Number(event.target.value) })}
                  />
                </label>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button className="btn btn-primary" onClick={handleCreateStaff}>
                    Add Staff
                  </button>
                </div>
              </div>

              <div style={{ maxHeight: 520, overflow: 'auto' }}>
                <table className="table-card">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Role</th>
                      <th>Email</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {(staffState.data ?? []).map((staff) => (
                      <tr key={staff.staff_id ?? staff.staffId}>
                        <td>{staff.full_name ?? staff.name ?? staff.username}</td>
                        <td>{staff.role ?? staff.staff_role ?? 'staff'}</td>
                        <td>{staff.email ?? 'N/A'}</td>
                        <td style={{ display: 'flex', gap: 8 }}>
                          <button className="btn btn-ghost" onClick={() => handleUpdateStaff(staff.staff_id ?? staff.staffId, staff.role ?? staff.staff_role ?? 'staff')}>
                            Edit
                          </button>
                          <button className="btn btn-ghost" onClick={() => handleDeleteStaff(staff.staff_id ?? staff.staffId)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>,
          )}

          {show(
            'inventory',
            <section className="panel" style={{ display: 'grid', gap: 12 }}>
              <div className="section-header">
                <div>
                  <h2 style={{ margin: 0 }}>Inventory</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Stock tracking at a glance.</p>
                </div>
                <button className="btn btn-secondary" onClick={() => productsState.refresh()}>
                  Refresh
                </button>
              </div>
              <div style={{ display: 'flex', gap: 12, color: '#475569', fontSize: 14, alignItems: 'center' }}>
                <span style={{ color: '#16a34a', fontWeight: 700 }}>
                  {(productsState.data ?? []).filter((p) => p.stockQuantity >= 10).length} Green (&ge;10)
                </span>
                <span style={{ color: '#f59e0b', fontWeight: 700 }}>
                  {(productsState.data ?? []).filter((p) => p.stockQuantity > 0 && p.stockQuantity < 10).length} Yellow (&lt;10)
                </span>
                <span style={{ color: '#dc2626', fontWeight: 700 }}>
                  { (productsState.data ?? []).filter((p) => p.stockQuantity === 0).length } Red (0)
                </span>
              </div>
              <div style={{ maxHeight: 520, overflow: 'auto' }}>
                <table className="table-card">
                  <thead>
                    <tr>
                      <th>Book</th>
                      <th>Stock</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(productsState.data ?? []).map((product) => {
                      let status = 'OK';
                      if (product.stockQuantity === 0) status = 'Out of Stock';
                      else if (product.stockQuantity < 10) status = 'Low Stock';
                      return (
                        <tr key={product.productId}>
                          <td>{product.name}</td>
                          <td>{product.stockQuantity}</td>
                          <td
                            style={{
                              color: status === 'OK' ? '#16a34a' : status === 'Low Stock' ? '#f59e0b' : '#dc2626',
                              fontWeight: 600,
                            }}
                          >
                            {status}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>,
          )}

          {show(
            'vouchers',
            <section className="panel" style={{ display: 'grid', gap: 12 }}>
              <div className="section-header">
                <div>
                  <h2 style={{ margin: 0 }}>Voucher / Promotions</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Create and manage voucher codes.</p>
                </div>
              </div>
              <div className="form-grid">
                <label style={{ display: 'grid', gap: 6 }}>
                  Voucher Code
                  <input value={voucherForm.code} onChange={(event) => setVoucherForm({ ...voucherForm, code: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Discount %
                  <input
                    type="number"
                    value={voucherForm.discountPercentage}
                    onChange={(event) => setVoucherForm({ ...voucherForm, discountPercentage: Number(event.target.value) })}
                  />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Issued Date
                  <input type="date" value={voucherForm.dateIssued} onChange={(event) => setVoucherForm({ ...voucherForm, dateIssued: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Expiration Date
                  <input type="date" value={voucherForm.expirationDate} onChange={(event) => setVoucherForm({ ...voucherForm, expirationDate: event.target.value })} />
                </label>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button className="btn btn-primary" onClick={handleCreateVoucher}>
                    Create Voucher
                  </button>
                </div>
              </div>
              <div style={{ maxHeight: 520, overflow: 'auto' }}>
                <table className="table-card">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Discount</th>
                      <th>Issued</th>
                      <th>Expires</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {(vouchersState.data ?? []).map((voucher) => (
                      <tr key={voucher.voucher_id ?? voucher.voucherId}>
                        <td>{voucher.code ?? `VOUCHER-${voucher.voucher_id ?? voucher.voucherId}`}</td>
                        <td>{voucher.discount_percentage ?? voucher.discountPercentage}%</td>
                        <td>{voucher.date_issued ?? voucher.dateIssued ?? 'N/A'}</td>
                        <td>{voucher.expiration_date ?? voucher.expirationDate ?? 'N/A'}</td>
                        <td>
                          <button className="btn btn-ghost" onClick={() => handleDeleteVoucher(voucher.voucher_id ?? voucher.voucherId)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>,
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
