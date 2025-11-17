import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import HomePage from './pages/Home';
import CategoriesPage from './pages/Categories';
import ProductDetailPage from './pages/ProductDetail';
import CartPage from './pages/Cart';
import CheckoutPage from './pages/Checkout';
import OrderConfirmationPage from './pages/OrderConfirmation';
import VnPayReturnPage from './pages/VnPayReturn';
import AccountDashboardPage from './pages/AccountDashboard';
import AdminProductsPage from './pages/AdminProducts';
import LoginPage from './pages/Login';

const App = () => (
  <Layout>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/categories" element={<CategoriesPage />} />
      <Route path="/books/:productId" element={<ProductDetailPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
      <Route path="/vnpay-return" element={<VnPayReturnPage />} />
      <Route path="/account" element={<AccountDashboardPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin" element={<AdminProductsPage />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  </Layout>
);

export default App;


