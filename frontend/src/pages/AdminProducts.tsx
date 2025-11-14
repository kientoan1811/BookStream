import { useState } from 'react';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const AdminProductsPage = () => {
  const { staffToken, loginStaff, logoutStaff } = useAuth();
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [newProduct, setNewProduct] = useState({ name: '', price: 100000, stockQuantity: 10, publisherName: 'NXB Trẻ' });

  const inventoryState = useAsyncData(() => {
    if (!staffToken) return Promise.resolve([]);
    return apiClient.getAdminProducts(staffToken);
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
      staffToken
    );
    await inventoryState.refresh();
  };

  if (!staffToken) {
    return (
      <section className="panel">
        <h2>Staff Login</h2>
        <label style={{ display: 'flex', flexDirection: 'column', marginTop: 16 }}>
          Username
          <input value={loginForm.username} onChange={(event) => setLoginForm({ ...loginForm, username: event.target.value })} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', marginTop: 16 }}>
          Password
          <input type="password" value={loginForm.password} onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })} />
        </label>
        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => loginStaff(loginForm.username, loginForm.password)}>
          Log In as Staff
        </button>
      </section>
    );
  }

  if (inventoryState.loading) {
    return <p>Loading inventory...</p>;
  }

  return (
    <section className="panel">
      <div className="section-header">
        <div>
          <h2>Product Inventory Management</h2>
          <p style={{ color: '#94a3b8', margin: 0 }}>All data below is fetched from MySQL via the admin API.</p>
        </div>
        <button className="btn btn-secondary" onClick={logoutStaff}>
          Sign Out
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
        {['name', 'publisherName'].map((field) => (
          <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {field}
            <input value={(newProduct as Record<string, string | number>)[field] as string} onChange={(event) => setNewProduct({ ...newProduct, [field]: event.target.value })} />
          </label>
        ))}
        {['price', 'stockQuantity'].map((field) => (
          <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {field}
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
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default AdminProductsPage;
