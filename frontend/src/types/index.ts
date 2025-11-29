export interface CategorySummary {
  name: string;
  productCount: number;
}

export interface PublisherItem {
  publisherId: number;
  name: string;
  address: string | null;
  website: string | null;
  specialization: string | null;
}

export interface AuthorItem {
  authorId: number;
  fullName: string;
  biography: string | null;
  genre: string | null;
}

export interface ManufacturerItem {
  taxIdNumber: string;
  companyName: string;
  address: string;
  website: string | null;
  phoneNo: string;
}

export interface HardcopyItem {
  productId: number;
  productName: string;
  printEdition: string | null;
  size: string | null;
  bindingType: string | null;
}

export interface SoftcopyItem {
  productId: number;
  productName: string;
  fileFormat: string;
  licenseKey: string | null;
}

export interface Review {
  reviewId: number;
  rating: number;
  reviewDate: string;
  content: string | null;
  customerName: string;
  productId?: number;
  productName?: string | null;
}

export interface BookSummary {
  productId: number;
  title: string;
  price: number;
  rating: number;
  reviewCount: number;
  stockQuantity: number;
  publisher?: string | null;
  manufacturer?: string | null;
  categories: string[];
  authors: string[];
}

export interface BookListResponse {
  items: BookSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface BookDetail {
  productId: number;
  name: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  productType?: 'book' | 'non_book';
  isbn?: string | null;
  publicationDate?: string | null;
  edition?: string | null;
  publisher?: string | null;
  manufacturer?: string | null;
  nonBookType?: string | null;
  nonBookMaterial?: string | null;
  nonBookBrand?: string | null;
  categories: string[];
  authors: string[];
  averageRating: number;
  reviewCount: number;
}

export interface CartItem {
  productId: number;
  name: string;
  quantity: number;
  price: number;
  subtotal: number;
  authors: string[];
  categories: string[];
}

export interface CartSummary {
  items: CartItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  voucherId?: number | null;
  shippingMethod?: string | null;
}

export interface VoucherSummary {
  voucherId: number;
  code: string;
  discountPercentage: number;
  expirationDate: string;
  quantity: number;
  isExpired: boolean;
}

export interface CheckoutShipping {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  method: 'standard' | 'express';
}

export interface CheckoutPayment {
  method: 'online' | 'in_person';
  provider?: string;
  transactionReference?: string;
  invoiceId?: string;
}

export interface CheckoutPayload {
  shipping: CheckoutShipping;
  payment: CheckoutPayment;
  voucherId?: number;
}

export interface VnPayInitResponse {
  paymentUrl: string;
  transactionReference: string;
  amount: number;
}

export interface VnPayConfirmResponse {
  orderId: number;
  paymentStatus: string;
  message: string;
}

export interface OrderItemDetail {
  productId: number;
  name: string;
  quantity: number;
  price: number;
  categories: string[];
}

export interface ShippingDetail {
  shippingId: number;
  address: string;
  method?: string | null;
  status?: string | null;
  startDeliveryDate?: string | null;
  arrivalDate?: string | null;
}

export interface PaymentDetail {
  paymentId: number;
  status?: string | null;
  transactionReference?: string | null;
  method: 'online' | 'in_person';
  provider?: string | null;
  paidAt?: string | null;
  invoiceId?: string | null;
}

export interface OrderSummary {
  orderId: number;
  orderStatus: string;
  orderDate: string;
  customerName: string;
  total: number;
   discount?: number;
  voucherId?: number | null;
  items: OrderItemDetail[];
  shipping?: ShippingDetail | null;
  payment?: PaymentDetail | null;
  isCompleted?: boolean;
}

export interface CustomerProfile {
  customerId: number;
  fullName: string;
  username: string;
  email: string;
  defaultAddress: string;
  birthdate: string;
  loyaltyPoints: number;
  phones: string[];
}

export interface AdminProduct {
  productId: number;
  name: string;
  price: number;
  stockQuantity: number;
  productType?: string | null;
  publisher?: string | null;
  manufacturer?: string | null;
  taxIdNumber?: string | null;
  nonBookType?: string | null;
  nonBookBrand?: string | null;
  nonBookMaterial?: string | null;
  categories: string[];
  authors: string[];
  stockStatus?: string | null;
  sold?: number;
}

export interface AdminOrderItem {
  productId: number;
  name: string;
  quantity: number;
  price: number;
}

export interface AdminOrderSummary {
  orderId: number;
  orderStatus: string;
  orderDate: string;
  customerName: string;
  customerEmail?: string | null;
  customerAddress?: string | null;
  total: number;
  paymentStatus?: string | null;
  paymentProvider?: string | null;
  paymentBank?: string | null;
  transactionReference?: string | null;
  shippingAddress?: string | null;
  shippingMethod?: string | null;
  itemCount?: number;
  itemsTotal?: number;
  items: AdminOrderItem[];
}

export interface AdminKpiSummary {
  revenue: number;
  totalOrders: number;
  totalBooks: number;
  uniqueCustomers: number;
}

export interface AdminMonthlyRevenuePoint {
  month: string;
  revenue: number;
}

export interface AdminTopSeller {
  productId: number;
  name: string;
  quantity: number;
}

export interface AdminDashboardSummary {
  kpis: AdminKpiSummary;
  monthlyRevenue: AdminMonthlyRevenuePoint[];
  topSellers: AdminTopSeller[];
  inventory: {
    green: number;
    yellow: number;
    red: number;
  };
}

export interface UpsertProductPayload {
  name: string;
  description?: string;
  price: number;
  stockQuantity: number;
  taxIdNumber?: string;
  productType: 'book' | 'non_book';
  publisherId?: number;
  isbn?: string;
  publicationDate?: string;
  edition?: string;
  authorIds: number[];
  categories: string[];
  isHardcopy: boolean;
  hardcopyBinding?: string;
  hardcopySize?: string;
  hardcopyPrintEdition?: string;
  hasSoftcopy: boolean;
  softcopyLicenseKey?: string;
  softcopyFileFormat?: string;
  nonBookType?: string;
  nonBookMaterial?: string;
  nonBookBrand?: string;
}

export interface NonBookSummary {
  productId: number;
  name: string;
  price: number;
  stockQuantity: number;
  brand?: string | null;
  itemType?: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  scope: 'customer' | 'staff';
}

export interface HomeResponse {
  hero: BookSummary | null;
  featuredBooks: BookSummary[];
  bestSellers: BookSummary[];
  freshPress: BookSummary[];
  topCategories: CategorySummary[];
  nonBooks: NonBookSummary[];
}

export interface CatalogFilters {
  categories: string[];
  publishers: string[];
  minPrice: number;
  maxPrice: number;
}

export interface StaffProfile {
  staffId: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
  salary: number;
}
