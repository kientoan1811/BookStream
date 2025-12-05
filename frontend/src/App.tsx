import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import HomePage from './pages/Home';
import CategoriesPage from './pages/Categories';
import ProductDetailPage from './pages/ProductDetail';
import AdminDashboardPage from './pages/AdminDashboard';
import LoginPage from './pages/Login';
import AccountPage from './pages/Account';

const App = () => {
  const { staffProfile, loadingProfile } = useAuth();

  // Show loading while checking auth state to prevent flash redirect
  const adminElement = loadingProfile 
    ? <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>Loading...</div>
    : staffProfile 
      ? <AdminDashboardPage /> 
      : <Navigate to="/login" replace />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/books/:productId" element={<ProductDetailPage />} />
        <Route path="/non-books/:productId" element={<ProductDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/admin" element={adminElement} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
};

export default App;
