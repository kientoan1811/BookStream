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

export interface VoucherItem {
  voucherId: number;
  code: string;
  expirationDate: string | null;
  discountPercentage: number;
  dateIssued: string | null;
}

export interface StaffItem {
  staffId: string;
  fullName: string;
  username: string;
  email: string;
  role: string;
  salary: number;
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

export interface AdminProduct {
  productId: number;
  name: string;
  description?: string;
  price: number;
  stockQuantity: number;
  productType?: string | null;
  publisher?: string | null;
  publisherId?: number | null;
  manufacturer?: string | null;
  taxIdNumber?: string | null;
  isbn?: string;
  publicationDate?: string;
  edition?: string;
  authorIds?: number[];
  nonBookType?: string | null;
  nonBookBrand?: string | null;
  nonBookMaterial?: string | null;
  categories: string[];
  authors: string[];
  stockStatus?: string | null;
  sold?: number;
  // Hardcopy info
  hasHardcopy?: boolean;
  hardcopyPrintEdition?: string | null;
  hardcopySize?: string | null;
  hardcopyBinding?: string | null;
  // Softcopy info
  hasSoftcopy?: boolean;
  softcopyFileFormat?: string | null;
  softcopyLicenseKey?: string | null;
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
  paymentMethod?: string | null;  // "Online Payment" or "In-person"
  paymentProvider?: string | null;  // Momo, VNPay, etc. (only for online)
  paymentBank?: string | null;
  transactionReference?: string | null;
  shippingAddress?: string | null;
  shippingMethod?: string | null;
  voucherCode?: string | null;
  voucherDiscount?: number | null;  // discount percentage
  itemCount?: number;
  itemsTotal?: number;
  items: AdminOrderItem[];
}

export interface AdminKpiSummary {
  revenue: number;
  totalOrders: number;
  totalProducts: number;
  totalBooks: number;
  totalNonBooks: number;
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
  taxIdNumber: string;  // Required - manufacturer must be specified
  productType: 'book' | 'non_book';
  publisherId?: number;
  isbn?: string;  // Required for books, validated in backend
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

// Order creation types
export interface OrderItemInput {
  productId: number;
  quantity: number;
}

export interface CreateOrderPayload {
  customerId: number;
  staffId: string;
  voucherId?: number | null;
  items: OrderItemInput[];
  paymentMethod: 'online' | 'in_person';
  paymentProvider?: string;
  shippingAddress?: string;
  shippingMethod: 'Standard' | 'Express';
  markCompleted: boolean;
}

export interface CustomerOption {
  customerId: number;
  fullName: string;
  email: string;
  defaultAddress: string | null;
}

/**
 * Order calculation response from backend.
 * ALL calculation is done in backend - frontend just displays these values.
 */
export interface OrderCalculation {
  subtotal: number;
  subtotal_formatted: string;
  discount_amount: number;
  discount_amount_formatted: string;
  discount_percentage: number;
  total: number;
  total_formatted: string;
  item_count: number;
  unit_count: number;
  voucher_code: string | null;
}
