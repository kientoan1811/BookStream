import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import HomePage from './pages/Home';
import CategoriesPage from './pages/Categories';
import ProductDetailPage from './pages/ProductDetail';
import CartPage from './pages/Cart';
import CheckoutPage from './pages/Checkout';
import OrderConfirmationPage from './pages/OrderConfirmation';
import VnPayReturnPage from './pages/VnPayReturn';
import AccountDashboardPage from './pages/AccountDashboard';
import AdminDashboardPage from './pages/AdminDashboard';
import LoginPage from './pages/Login';

const App = () => {
  const { customerToken, staffToken } = useAuth();

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/books/:productId" element={<ProductDetailPage />} />
        <Route path="/non-books/:productId" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
        <Route path="/vnpay-return" element={<VnPayReturnPage />} />
        <Route path="/account" element={(customerToken || staffToken) ? <AccountDashboardPage /> : <Navigate to="/" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={staffToken ? <AdminDashboardPage /> : <Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
};

export default App;
