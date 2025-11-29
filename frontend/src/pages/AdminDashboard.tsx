import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/ApiClient';
import { formatCurrency } from '../utils/format';
import type { AdminDashboardSummary, AdminProduct, UpsertProductPayload } from '../types';

type Section = 'overview' | 'books' | 'nonbooks';

type BookForm = {
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  taxIdNumber: string;
  publisherId: number;
  isbn: string;
  publicationDate: string;
  edition: string;
  categories: string;
  authors: string;
};

type NonBookForm = {
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  taxIdNumber: string;
  nonBookType: string;
  nonBookMaterial: string;
  nonBookBrand: string;
  categories: string;
};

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

const makeBookPayload = (input: BookForm): UpsertProductPayload => {
  const authorIds = input.authors
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean)
    .map((a) => Number(a))
    .filter((a) => !Number.isNaN(a));
  const categories = input.categories
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);

  return {
    name: input.name,
    description: input.description || 'Managed from admin dashboard',
    price: input.price,
    stockQuantity: input.stockQuantity,
    taxIdNumber: input.taxIdNumber || undefined,
    productType: 'book',
    publisherId: input.publisherId || undefined,
    isbn: input.isbn || undefined,
    publicationDate: input.publicationDate || undefined,
    edition: input.edition || undefined,
    authorIds: authorIds.length ? authorIds : [1],
    categories: categories.length ? categories : ['General'],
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
  };
};

const makeNonBookPayload = (input: NonBookForm): UpsertProductPayload => {
  const categories = input.categories
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);

  return {
    name: input.name,
    description: input.description || 'Managed from admin dashboard',
    price: input.price,
    stockQuantity: input.stockQuantity,
    taxIdNumber: input.taxIdNumber || undefined,
    productType: 'non_book',
    publisherId: undefined,
    isbn: undefined,
    publicationDate: undefined,
    edition: undefined,
    authorIds: [],
    categories: categories.length ? categories : ['General'],
    isHardcopy: false,
    hardcopyBinding: undefined,
    hardcopySize: undefined,
    hardcopyPrintEdition: undefined,
    hasSoftcopy: false,
    softcopyLicenseKey: undefined,
    softcopyFileFormat: undefined,
    nonBookBrand: input.nonBookBrand,
    nonBookMaterial: input.nonBookMaterial,
    nonBookType: input.nonBookType,
  };
};

const AdminDashboardPage = () => {
  const { staffProfile } = useAuth();

  const toastTimer = useRef<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (message: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToastMessage(message);
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2400);
  };

  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [bookSearch, setBookSearch] = useState('');
  const [bookSort, setBookSort] = useState<'name' | 'price' | 'stock' | 'sold'>('name');
  const [bookSortDir, setBookSortDir] = useState<'asc' | 'desc'>('asc');
  const [bookStockFilter, setBookStockFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [bookCategoryFilter, setBookCategoryFilter] = useState<string>('');
  const [nonBookSearch, setNonBookSearch] = useState('');
  const [nonBookSort, setNonBookSort] = useState<'name' | 'price' | 'stock' | 'sold'>('name');
  const [nonBookSortDir, setNonBookSortDir] = useState<'asc' | 'desc'>('asc');
  const [nonBookStockFilter, setNonBookStockFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [nonBookCategoryFilter, setNonBookCategoryFilter] = useState<string>('');
  const [newBook, setNewBook] = useState<BookForm>({
    name: '',
    description: '',
    price: 120000,
    stockQuantity: 10,
    taxIdNumber: 'MFRVN01',
    publisherId: 1,
    isbn: '',
    publicationDate: '',
    edition: '',
    categories: 'General',
    authors: '1',
  });
  const [newNonBook, setNewNonBook] = useState<NonBookForm>({
    name: '',
    description: '',
    price: 90000,
    stockQuantity: 15,
    taxIdNumber: '',
    nonBookType: 'Accessory',
    nonBookMaterial: '',
    nonBookBrand: '',
    categories: 'General',
  });
  const [editBook, setEditBook] = useState<
    | (BookForm & {
        productId: number;
      })
    | null
  >(null);
  const [editNonBook, setEditNonBook] = useState<
    | (NonBookForm & {
        productId: number;
      })
    | null
  >(null);

  const bookProductsState = useAsyncData(() => apiClient.getAdminBooks(), []);
  const nonBookProductsState = useAsyncData(() => apiClient.getAdminNonBooks(), []);
  const ordersState = useAsyncData(() => apiClient.getAdminOrders(), []);
  const dashboardState = useAsyncData<AdminDashboardSummary | null>(
    () => apiClient.getAdminDashboardSummary(),
    [],
  );

  const bookProducts = useMemo(() => bookProductsState.data ?? [], [bookProductsState.data]);
  const nonBookProducts = useMemo(() => nonBookProductsState.data ?? [], [nonBookProductsState.data]);

  const filteredBooks = useMemo(
    () =>
      bookProducts.filter((item) => {
        const matchesName = item.name.toLowerCase().includes(bookSearch.toLowerCase());
        const matchesCategory =
          !bookCategoryFilter ||
          (item.categories ?? []).some((c) => c.toLowerCase().includes(bookCategoryFilter.toLowerCase()));
        return matchesName && matchesCategory;
      }),
    [bookProducts, bookSearch, bookCategoryFilter],
  );
  const sortedBooks = useMemo(() => {
    const next = [...filteredBooks];
    if (bookStockFilter !== 'all') {
      next.splice(
        0,
        next.length,
        ...next.filter((item) => {
          const s = (item.stockStatus ?? '').toLowerCase();
          if (bookStockFilter === 'in') return s !== 'out_of_stock' && s !== 'low_stock';
          if (bookStockFilter === 'low') return s === 'low_stock';
          return s === 'out_of_stock';
        }),
      );
    }
    next.sort((a, b) => {
      const dir = bookSortDir === 'asc' ? 1 : -1;
      if (bookSort === 'name') return dir * a.name.localeCompare(b.name);
      if (bookSort === 'price') return dir * (a.price - b.price);
      if (bookSort === 'stock') return dir * (a.stockQuantity - b.stockQuantity);
      return dir * ((a.sold ?? 0) - (b.sold ?? 0));
    });
    return next;
  }, [filteredBooks, bookSort, bookSortDir, bookStockFilter]);
  const filteredNonBooks = useMemo(
    () =>
      nonBookProducts.filter((item) => {
        const matchesName = item.name.toLowerCase().includes(nonBookSearch.toLowerCase());
        const matchesCategory =
          !nonBookCategoryFilter ||
          (item.categories ?? []).some((c) => c.toLowerCase().includes(nonBookCategoryFilter.toLowerCase()));
        return matchesName && matchesCategory;
      }),
    [nonBookProducts, nonBookSearch, nonBookCategoryFilter],
  );
  const sortedNonBooks = useMemo(() => {
    const next = [...filteredNonBooks];
    if (nonBookStockFilter !== 'all') {
      next.splice(
        0,
        next.length,
        ...next.filter((item) => {
          const s = (item.stockStatus ?? '').toLowerCase();
          if (nonBookStockFilter === 'in') return s !== 'out_of_stock' && s !== 'low_stock';
          if (nonBookStockFilter === 'low') return s === 'low_stock';
          return s === 'out_of_stock';
        }),
      );
    }
    next.sort((a, b) => {
      const dir = nonBookSortDir === 'asc' ? 1 : -1;
      if (nonBookSort === 'name') return dir * a.name.localeCompare(b.name);
      if (nonBookSort === 'price') return dir * (a.price - b.price);
      if (nonBookSort === 'stock') return dir * (a.stockQuantity - b.stockQuantity);
      return dir * ((a.sold ?? 0) - (b.sold ?? 0));
    });
    return next;
  }, [filteredNonBooks, nonBookSort, nonBookSortDir, nonBookStockFilter]);

  const dashboardLoading = dashboardState.loading && !dashboardState.data;
  const kpis = dashboardState.data?.kpis ?? { revenue: 0, uniqueCustomers: 0, totalBooks: 0, totalOrders: 0 };
  const monthlyRevenue = dashboardState.data?.monthlyRevenue ?? [];
  const topSellers = dashboardState.data?.topSellers ?? [];
  const maxMonthlyRevenue = monthlyRevenue.length ? Math.max(...monthlyRevenue.map((point) => point.revenue)) : 1;

  const show = (section: Section, node: ReactNode) => (activeSection === section ? node : null);

  const handleCreateBook = async () => {
    if (!staffProfile || !newBook.name.trim()) return;
    try {
      await apiClient.createAdminProduct(makeBookPayload(newBook));
      setNewBook({ ...newBook, name: '' });
      await bookProductsState.refresh();
      showToast('Book created');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create book (possibly duplicate name).';
      showToast(message);
    }
  };

  const handleUpdateBook = async (product: AdminProduct) => {
    if (!staffProfile) return;
    setEditBook({
      productId: product.productId,
      name: product.name,
      description: newBook.description,
      price: product.price,
      stockQuantity: product.stockQuantity,
      taxIdNumber: product.manufacturer ?? newBook.taxIdNumber,
      publisherId: newBook.publisherId,
      isbn: newBook.isbn,
      publicationDate: newBook.publicationDate,
      edition: newBook.edition,
      categories: (product.categories ?? []).join(', ') || newBook.categories,
      authors: (product.authors ?? []).join(', ') || newBook.authors,
    });
  };

  const handleDeleteBook = async (productId: number) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this book?');
    if (!confirmed) return;
    await apiClient.deleteAdminProduct(productId);
    await bookProductsState.refresh();
  };

  const handleCreateNonBook = async () => {
    if (!staffProfile || !newNonBook.name.trim()) return;
    try {
      await apiClient.createAdminProduct(makeNonBookPayload(newNonBook));
      setNewNonBook({ ...newNonBook, name: '' });
      await nonBookProductsState.refresh();
      showToast('Non-book created');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create non-book (possibly duplicate name).';
      showToast(message);
    }
  };

  const handleUpdateNonBook = async (product: AdminProduct) => {
    if (!staffProfile) return;
    setEditNonBook({
      productId: product.productId,
      name: product.name,
      description: newNonBook.description,
      price: product.price,
      stockQuantity: product.stockQuantity,
      taxIdNumber: product.manufacturer ?? newNonBook.taxIdNumber,
      nonBookBrand: product.nonBookBrand ?? '',
      nonBookMaterial: product.nonBookMaterial ?? '',
      nonBookType: product.nonBookType ?? '',
      categories: (product.categories ?? []).join(', ') || newNonBook.categories,
    });
  };

  const handleDeleteNonBook = async (productId: number) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this non-book?');
    if (!confirmed) return;
    await apiClient.deleteAdminProduct(productId);
    await nonBookProductsState.refresh();
  };

  const submitEditBook = async () => {
    if (!editBook) return;
    try {
      await apiClient.updateAdminProduct(
        editBook.productId,
        makeBookPayload({
          name: editBook.name,
          description: editBook.description,
          price: editBook.price,
          stockQuantity: editBook.stockQuantity,
          taxIdNumber: editBook.taxIdNumber,
          publisherId: editBook.publisherId,
          isbn: editBook.isbn,
          publicationDate: editBook.publicationDate,
          edition: editBook.edition,
          categories: editBook.categories,
          authors: editBook.authors,
        }),
      );
      await bookProductsState.refresh();
      showToast('Book updated');
      setEditBook(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update book';
      showToast(message);
    }
  };

  const submitEditNonBook = async () => {
    if (!editNonBook) return;
    try {
      await apiClient.updateAdminProduct(
        editNonBook.productId,
        makeNonBookPayload({
          name: editNonBook.name,
          description: editNonBook.description,
          price: editNonBook.price,
          stockQuantity: editNonBook.stockQuantity,
          taxIdNumber: editNonBook.taxIdNumber,
          nonBookBrand: editNonBook.nonBookBrand,
          nonBookMaterial: editNonBook.nonBookMaterial,
          nonBookType: editNonBook.nonBookType,
          categories: editNonBook.categories,
        }),
      );
      await nonBookProductsState.refresh();
      showToast('Non-book updated');
      setEditNonBook(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update non-book';
      showToast(message);
    }
  };

  if (!staffProfile) {
    return <Navigate to="/" replace />;
  }

  return (
    <div
      style={{
        padding: '16px 12px',
        maxWidth: '1600px',
        margin: '0 auto',
      }}
    >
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
          gridTemplateColumns: '200px minmax(0, 1fr)',
          gap: 12,
          alignItems: 'start',
        }}
      >
        <aside
          style={{
            background: '#f8fafc',
            color: '#0f172a',
            borderRadius: 18,
            padding: 14,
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
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            {([
              ['overview', 'Dashboard Overview'],
              ['books', 'Books'],
              ['nonbooks', 'Non-Books'],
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
          </div>

          {show(
            'overview',
            <section className="panel" style={{ display: 'grid', gap: 16 }}>
              <div className="card-grid">
                <div className="stat-card">
                  <div style={{ color: '#94a3b8', marginBottom: 6 }}>Total Revenue</div>
                  <div style={{ fontSize: 26, fontWeight: 700 }}>
                    {dashboardLoading ? 'Loading...' : formatCurrency(kpis.revenue)}
                  </div>
                </div>
                <div className="stat-card">
                  <div style={{ color: '#94a3b8', marginBottom: 6 }}>Total Orders</div>
                  <div style={{ fontSize: 26, fontWeight: 700 }}>{dashboardLoading ? 'Loading...' : kpis.totalOrders}</div>
                </div>
                <div className="stat-card">
                  <div style={{ color: '#94a3b8', marginBottom: 6 }}>Total Customers</div>
                  <div style={{ fontSize: 26, fontWeight: 700 }}>{dashboardLoading ? 'Loading...' : kpis.uniqueCustomers}</div>
                </div>
                <div className="stat-card">
                  <div style={{ color: '#94a3b8', marginBottom: 6 }}>Total Books</div>
                  <div style={{ fontSize: 26, fontWeight: 700 }}>{dashboardLoading ? 'Loading...' : kpis.totalBooks}</div>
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
                            height: `${(point.revenue / (maxMonthlyRevenue || 1)) * 160}px`,
                            background: 'linear-gradient(180deg, #38bdf8, #0ea5e9)',
                            borderRadius: 10,
                          }}
                        />
                        <div style={{ marginTop: 6, color: '#475569' }}>{point.month}</div>
                      </div>
                    ))}
                    {monthlyRevenue.length === 0 && <div style={{ textAlign: 'center', color: '#94a3b8' }}>No revenue data yet.</div>}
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
                  <p style={{ margin: 0, color: '#64748b' }}>Search, add, edit, delete books.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    className="search-input"
                    placeholder="Search books..."
                    value={bookSearch}
                    onChange={(event) => setBookSearch(event.target.value)}
                  />
                  <input
                    className="search-input"
                    placeholder="Filter category..."
                    value={bookCategoryFilter}
                    onChange={(event) => setBookCategoryFilter(event.target.value)}
                    style={{ width: 170 }}
                  />
                  <select value={bookSort} onChange={(e) => setBookSort(e.target.value as any)} className="search-input" style={{ width: 160 }}>
                    <option value="name">Sort: Name</option>
                    <option value="price">Sort: Price</option>
                    <option value="stock">Sort: Stock</option>
                    <option value="sold">Sort: Sold</option>
                  </select>
                  <select
                    value={bookSortDir}
                    onChange={(e) => setBookSortDir(e.target.value as any)}
                    className="search-input"
                    style={{ width: 130 }}
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                  <select
                    value={bookStockFilter}
                    onChange={(e) => setBookStockFilter(e.target.value as any)}
                    className="search-input"
                    style={{ width: 160 }}
                  >
                    <option value="all">Stock: All</option>
                    <option value="in">Stock: In</option>
                    <option value="low">Stock: Low</option>
                    <option value="out">Stock: Out</option>
                  </select>
                </div>
              </div>

              <div className="form-grid">
                <label style={{ display: 'grid', gap: 6 }}>
                  Title
                  <input value={newBook.name} onChange={(event) => setNewBook({ ...newBook, name: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Description
                  <input value={newBook.description} onChange={(event) => setNewBook({ ...newBook, description: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Price
                  <input type="number" value={newBook.price} onChange={(event) => setNewBook({ ...newBook, price: Number(event.target.value) })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Stock
                  <input type="number" value={newBook.stockQuantity} onChange={(event) => setNewBook({ ...newBook, stockQuantity: Number(event.target.value) })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Tax ID Number
                  <input value={newBook.taxIdNumber} onChange={(event) => setNewBook({ ...newBook, taxIdNumber: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Publisher ID
                  <input type="number" value={newBook.publisherId} onChange={(event) => setNewBook({ ...newBook, publisherId: Number(event.target.value) })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  ISBN
                  <input value={newBook.isbn} onChange={(event) => setNewBook({ ...newBook, isbn: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Publication Date
                  <input type="date" value={newBook.publicationDate} onChange={(event) => setNewBook({ ...newBook, publicationDate: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Edition
                  <input value={newBook.edition} onChange={(event) => setNewBook({ ...newBook, edition: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Categories (comma separated)
                  <input value={newBook.categories} onChange={(event) => setNewBook({ ...newBook, categories: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Author IDs (comma separated)
                  <input value={newBook.authors} onChange={(event) => setNewBook({ ...newBook, authors: event.target.value })} />
                </label>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button className="btn btn-primary" onClick={handleCreateBook}>
                    Add Book
                  </button>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th>Title</th>
                      <th>Authors</th>
                      <th>Categories</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Sold</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {sortedBooks.map((product) => (
                      <tr key={product.productId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td>{product.name}</td>
                        <td>{(product.authors ?? []).join(', ') || 'N/A'}</td>
                        <td>{(product.categories ?? []).join(', ') || 'N/A'}</td>
                        <td>{formatCurrency(product.price)}</td>
                        <td>{product.stockQuantity}</td>
                        <td>{product.sold ?? 0}</td>
                        <td
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            borderLeft: '1px solid var(--border-color)',
                            paddingLeft: 10,
                          }}
                        >
                          <button className="btn btn-ghost" onClick={() => handleUpdateBook(product)}>
                            Edit
                          </button>
                          <span style={{ width: 1, height: 20, background: 'var(--border-color)' }} />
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
            'nonbooks',
            <section className="panel" style={{ display: 'grid', gap: 16 }}>
              <div className="section-header">
                <div>
                  <h2 style={{ margin: 0 }}>Non-Books</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Manage accessories and merchandise.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    className="search-input"
                    placeholder="Search non-books..."
                    value={nonBookSearch}
                    onChange={(event) => setNonBookSearch(event.target.value)}
                  />
                  <input
                    className="search-input"
                    placeholder="Filter category..."
                    value={nonBookCategoryFilter}
                    onChange={(event) => setNonBookCategoryFilter(event.target.value)}
                    style={{ width: 170 }}
                  />
                  <select
                    value={nonBookSort}
                    onChange={(e) => setNonBookSort(e.target.value as any)}
                    className="search-input"
                    style={{ width: 160 }}
                  >
                    <option value="name">Sort: Name</option>
                    <option value="price">Sort: Price</option>
                    <option value="stock">Sort: Stock</option>
                    <option value="sold">Sort: Sold</option>
                  </select>
                  <select
                    value={nonBookSortDir}
                    onChange={(e) => setNonBookSortDir(e.target.value as any)}
                    className="search-input"
                    style={{ width: 130 }}
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                  <select
                    value={nonBookStockFilter}
                    onChange={(e) => setNonBookStockFilter(e.target.value as any)}
                    className="search-input"
                    style={{ width: 160 }}
                  >
                    <option value="all">Stock: All</option>
                    <option value="in">Stock: In</option>
                    <option value="low">Stock: Low</option>
                    <option value="out">Stock: Out</option>
                  </select>
                </div>
              </div>

              <div className="form-grid">
                <label style={{ display: 'grid', gap: 6 }}>
                  Name
                  <input value={newNonBook.name} onChange={(event) => setNewNonBook({ ...newNonBook, name: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Description
                  <input value={newNonBook.description} onChange={(event) => setNewNonBook({ ...newNonBook, description: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Price
                  <input type="number" value={newNonBook.price} onChange={(event) => setNewNonBook({ ...newNonBook, price: Number(event.target.value) })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Stock
                  <input type="number" value={newNonBook.stockQuantity} onChange={(event) => setNewNonBook({ ...newNonBook, stockQuantity: Number(event.target.value) })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Tax ID Number
                  <input value={newNonBook.taxIdNumber} onChange={(event) => setNewNonBook({ ...newNonBook, taxIdNumber: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Type
                  <input value={newNonBook.nonBookType} onChange={(event) => setNewNonBook({ ...newNonBook, nonBookType: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Material
                  <input value={newNonBook.nonBookMaterial} onChange={(event) => setNewNonBook({ ...newNonBook, nonBookMaterial: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Brand
                  <input value={newNonBook.nonBookBrand} onChange={(event) => setNewNonBook({ ...newNonBook, nonBookBrand: event.target.value })} />
                </label>
                <label style={{ display: 'grid', gap: 6 }}>
                  Categories (comma separated)
                  <input value={newNonBook.categories} onChange={(event) => setNewNonBook({ ...newNonBook, categories: event.target.value })} />
                </label>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button className="btn btn-primary" onClick={handleCreateNonBook}>
                    Add Non-Book
                  </button>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Brand</th>
                      <th>Material</th>
                      <th>Categories</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Sold</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {sortedNonBooks.map((product) => (
                      <tr key={product.productId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td>{product.name}</td>
                        <td>{product.nonBookType ?? 'N/A'}</td>
                        <td>{product.nonBookBrand ?? 'N/A'}</td>
                        <td>{product.nonBookMaterial ?? 'N/A'}</td>
                        <td>{(product.categories ?? []).join(', ') || 'N/A'}</td>
                        <td>{formatCurrency(product.price)}</td>
                        <td>{product.stockQuantity}</td>
                        <td>{product.sold ?? 0}</td>
                        <td
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            borderLeft: '1px solid var(--border-color)',
                            paddingLeft: 10,
                          }}
                        >
                          <button className="btn btn-ghost" onClick={() => handleUpdateNonBook(product)}>
                            Edit
                          </button>
                          <span style={{ width: 1, height: 20, background: 'var(--border-color)' }} />
                          <button className="btn btn-ghost" onClick={() => handleDeleteNonBook(product.productId)}>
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

      {editBook && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 16,
              width: '100%',
              maxWidth: 620,
              padding: 20,
              boxShadow: '0 24px 60px rgba(0,0,0,0.18)',
              display: 'grid',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Edit Book</h3>
              <button className="btn btn-ghost" onClick={() => setEditBook(null)} aria-label="Close edit book">
                ×
              </button>
            </div>
            <div className="form-grid">
              <label style={{ display: 'grid', gap: 6 }}>
                Title
                <input value={editBook.name} onChange={(e) => setEditBook({ ...editBook, name: e.target.value })} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Price
                <input
                  type="number"
                  value={editBook.price}
                  onChange={(e) => setEditBook({ ...editBook, price: Number(e.target.value) })}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Stock
                <input
                  type="number"
                  value={editBook.stockQuantity}
                  onChange={(e) => setEditBook({ ...editBook, stockQuantity: Number(e.target.value) })}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Publisher ID
                <input
                  type="number"
                  value={editBook.publisherId}
                  onChange={(e) => setEditBook({ ...editBook, publisherId: Number(e.target.value) })}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Tax ID Number
                <input value={editBook.taxIdNumber} onChange={(e) => setEditBook({ ...editBook, taxIdNumber: e.target.value })} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                ISBN
                <input value={editBook.isbn} onChange={(e) => setEditBook({ ...editBook, isbn: e.target.value })} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Publication Date
                <input
                  type="date"
                  value={editBook.publicationDate}
                  onChange={(e) => setEditBook({ ...editBook, publicationDate: e.target.value })}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Edition
                <input value={editBook.edition} onChange={(e) => setEditBook({ ...editBook, edition: e.target.value })} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Categories
                <input
                  value={editBook.categories}
                  onChange={(e) => setEditBook({ ...editBook, categories: e.target.value })}
                  placeholder="Comma separated"
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Author IDs
                <input
                  value={editBook.authors}
                  onChange={(e) => setEditBook({ ...editBook, authors: e.target.value })}
                  placeholder="Comma separated"
                />
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => setEditBook(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={submitEditBook}>
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}

      {editNonBook && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 16,
              width: '100%',
              maxWidth: 620,
              padding: 20,
              boxShadow: '0 24px 60px rgba(0,0,0,0.18)',
              display: 'grid',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Edit Non-Book</h3>
              <button className="btn btn-ghost" onClick={() => setEditNonBook(null)} aria-label="Close edit non-book">
                ×
              </button>
            </div>
            <div className="form-grid">
              <label style={{ display: 'grid', gap: 6 }}>
                Name
                <input value={editNonBook.name} onChange={(e) => setEditNonBook({ ...editNonBook, name: e.target.value })} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Price
                <input
                  type="number"
                  value={editNonBook.price}
                  onChange={(e) => setEditNonBook({ ...editNonBook, price: Number(e.target.value) })}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Stock
                <input
                  type="number"
                  value={editNonBook.stockQuantity}
                  onChange={(e) => setEditNonBook({ ...editNonBook, stockQuantity: Number(e.target.value) })}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Tax ID Number
                <input value={editNonBook.taxIdNumber} onChange={(e) => setEditNonBook({ ...editNonBook, taxIdNumber: e.target.value })} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Type
                <input value={editNonBook.nonBookType} onChange={(e) => setEditNonBook({ ...editNonBook, nonBookType: e.target.value })} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Material
                <input
                  value={editNonBook.nonBookMaterial}
                  onChange={(e) => setEditNonBook({ ...editNonBook, nonBookMaterial: e.target.value })}
                />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Brand
                <input value={editNonBook.nonBookBrand} onChange={(e) => setEditNonBook({ ...editNonBook, nonBookBrand: e.target.value })} />
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                Categories
                <input
                  value={editNonBook.categories}
                  onChange={(e) => setEditNonBook({ ...editNonBook, categories: e.target.value })}
                  placeholder="Comma separated"
                />
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => setEditNonBook(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={submitEditNonBook}>
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
