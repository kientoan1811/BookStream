import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/ApiClient';
import { formatCurrency } from '../utils/format';
import type { AdminDashboardSummary, AdminProduct, AdminOrderSummary } from '../types';
import AddBookModal from '../components/admin/AddBookModal';
import AddNonBookModal from '../components/admin/AddNonBookModal';
import CreateOrderModal from '../components/admin/CreateOrderModal';
import {
  AuthorModal,
  PublisherModal,
  ManufacturerModal,
  VoucherModal,
  StaffModal,
  VoucherAssignmentModal,
  type AuthorFormData,
  type PublisherFormData,
  type ManufacturerFormData,
  type VoucherFormData,
  type StaffFormData,
} from '../components/admin/EntityModals';
import '../styles/admin.css';

type Section = 'overview' | 'books' | 'nonbooks' | 'orders' | 'authors' | 'publishers' | 'manufacturers' | 'vouchers' | 'staff';

// Navigation items
const navItems: { key: Section; label: string }[] = [
  { key: 'overview', label: 'Dashboard' },
  { key: 'books', label: 'Books' },
  { key: 'nonbooks', label: 'Non-Books' },
  { key: 'orders', label: 'Orders' },
  { key: 'authors', label: 'Authors' },
  { key: 'publishers', label: 'Publishers' },
  { key: 'manufacturers', label: 'Manufacturers' },
  { key: 'vouchers', label: 'Vouchers' },
  { key: 'staff', label: 'Staff' },
];

const AdminDashboardPage = () => {
  const { staffProfile } = useAuth();

  const toastTimer = useRef<number | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToastMessage({ text: message, type });
    toastTimer.current = window.setTimeout(() => setToastMessage(null), type === 'error' ? 4000 : 2400);
  };

  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [isAddBookModalOpen, setIsAddBookModalOpen] = useState(false);
  const [isAddNonBookModalOpen, setIsAddNonBookModalOpen] = useState(false);
  const [editBookModalData, setEditBookModalData] = useState<{
    productId: number;
    name: string;
    description: string;
    price: number;
    stockQuantity: number;
    manufacturerId: string | null;
    manufacturerName: string;
    isbn: string;
    publicationDate: string;
    publisherId: number | null;
    publisherName: string;
    authorIds: number[];
    authorNames: string[];
    edition: string;
    categories: string[];
    // Hardcopy fields
    isHardcopy: boolean;
    hardcopyPrintEdition: string;
    hardcopySize: string;
    hardcopyBinding: string;
    // Softcopy fields
    hasSoftcopy: boolean;
    softcopyFileFormat: string;
    softcopyLicenseKey: string;
  } | null>(null);
  const [editNonBookModalData, setEditNonBookModalData] = useState<{
    productId: number;
    name: string;
    description: string;
    price: number;
    stockQuantity: number;
    manufacturerId: string | null;
    manufacturerName: string;
    taxIdNumber: string;
    nonBookType: string;
    nonBookMaterial: string;
    nonBookBrand: string;
    categories: string[];
  } | null>(null);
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

  // Entity modal states
  const [isAddAuthorModalOpen, setIsAddAuthorModalOpen] = useState(false);
  const [editAuthorData, setEditAuthorData] = useState<{ authorId: number; data: AuthorFormData } | null>(null);
  const [isAddPublisherModalOpen, setIsAddPublisherModalOpen] = useState(false);
  const [editPublisherData, setEditPublisherData] = useState<{ publisherId: number; data: PublisherFormData } | null>(null);
  const [isAddManufacturerModalOpen, setIsAddManufacturerModalOpen] = useState(false);
  const [editManufacturerData, setEditManufacturerData] = useState<{ taxIdNumber: string; data: ManufacturerFormData } | null>(null);
  const [isAddVoucherModalOpen, setIsAddVoucherModalOpen] = useState(false);
  const [editVoucherData, setEditVoucherData] = useState<{ voucherId: number; data: VoucherFormData } | null>(null);
  const [voucherAssignmentData, setVoucherAssignmentData] = useState<{ voucherId: number; code: string } | null>(null);
  const [voucherAssignments, setVoucherAssignments] = useState<Array<{ customerId: number; fullName: string; email: string; quantity: number }>>([]);
  const [isAddStaffModalOpen, setIsAddStaffModalOpen] = useState(false);
  const [editStaffData, setEditStaffData] = useState<{ staffId: string; data: StaffFormData } | null>(null);
  const [isCreateOrderModalOpen, setIsCreateOrderModalOpen] = useState(false);
  
  // Order detail modal state
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<AdminOrderSummary | null>(null);

  // Delete confirmation modal state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Force delete warning modal state (supports products, non-books, publishers, and vouchers)
  const [forceDeleteWarning, setForceDeleteWarning] = useState<{
    isOpen: boolean;
    entityType: 'product' | 'nonbook' | 'publisher' | 'voucher';
    entityId: number;
    entityName: string;
    warningMessage: string;
  } | null>(null);

  // New section states
  const [authorSearch, setAuthorSearch] = useState('');
  const [authorSort, setAuthorSort] = useState<'none' | 'authorId' | 'fullName' | 'genre'>('none');
  const [authorSortDir, setAuthorSortDir] = useState<'asc' | 'desc'>('asc');

  const [publisherSearch, setPublisherSearch] = useState('');
  const [publisherSort, setPublisherSort] = useState<'none' | 'publisherId' | 'name' | 'specialization'>('none');
  const [publisherSortDir, setPublisherSortDir] = useState<'asc' | 'desc'>('asc');

  const [manufacturerSearch, setManufacturerSearch] = useState('');
  const [manufacturerSort, setManufacturerSort] = useState<'none' | 'taxIdNumber' | 'companyName'>('none');
  const [manufacturerSortDir, setManufacturerSortDir] = useState<'asc' | 'desc'>('asc');

  const [voucherSearch, setVoucherSearch] = useState('');
  const [voucherSort, setVoucherSort] = useState<'none' | 'voucherId' | 'code' | 'discountPercentage' | 'expirationDate'>('none');
  const [voucherSortDir, setVoucherSortDir] = useState<'asc' | 'desc'>('asc');
  const [voucherStatusFilter, setVoucherStatusFilter] = useState<'all' | 'active' | 'expired'>('all');

  const [staffSearch, setStaffSearch] = useState('');
  const [staffSort, setStaffSort] = useState<'none' | 'staffId' | 'fullName' | 'role' | 'salary'>('none');
  const [staffSortDir, setStaffSortDir] = useState<'asc' | 'desc'>('asc');
  const [staffRoleFilter, setStaffRoleFilter] = useState<'all' | 'admin' | 'manager' | 'staff'>('all');

  // Expanded book row for showing format details
  const [expandedBookId, setExpandedBookId] = useState<number | null>(null);

  // Orders section states
  const [orderSearch, setOrderSearch] = useState('');
  const [orderSort, setOrderSort] = useState<'none' | 'orderId' | 'orderDate' | 'total' | 'customerName'>('none');
  const [orderSortDir, setOrderSortDir] = useState<'asc' | 'desc'>('desc');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'Pending' | 'Processing' | 'Completed' | 'Cancelled'>('all');

  // =============================================================================
  // DATA FETCHING - All filtering/sorting done in BACKEND via query API
  // Frontend just displays data, NO logic here
  // =============================================================================
  
  // Books - filtered and sorted by backend
  const bookProductsState = useAsyncData(
    () => apiClient.queryBooks({
      search: bookSearch || undefined,
      category: bookCategoryFilter || undefined,
      stockFilter: bookStockFilter,
      sortBy: bookSort,
      sortDir: bookSortDir,
    }),
    [bookSearch, bookCategoryFilter, bookStockFilter, bookSort, bookSortDir]
  );

  // Non-books - filtered and sorted by backend
  const nonBookProductsState = useAsyncData(
    () => apiClient.queryNonBooks({
      search: nonBookSearch || undefined,
      category: nonBookCategoryFilter || undefined,
      stockFilter: nonBookStockFilter,
      sortBy: nonBookSort,
      sortDir: nonBookSortDir,
    }),
    [nonBookSearch, nonBookCategoryFilter, nonBookStockFilter, nonBookSort, nonBookSortDir]
  );

  // Orders - filtered and sorted by backend
  const ordersState = useAsyncData(
    () => apiClient.queryOrders({
      search: orderSearch || undefined,
      statusFilter: orderStatusFilter,
      sortBy: orderSort,
      sortDir: orderSortDir,
    }),
    [orderSearch, orderStatusFilter, orderSort, orderSortDir]
  );

  // Dashboard summary
  const dashboardState = useAsyncData<AdminDashboardSummary | null>(
    () => apiClient.getAdminDashboardSummary(),
    [],
  );

  // Authors - filtered and sorted by backend
  const authorsState = useAsyncData(
    () => apiClient.queryAuthors({
      search: authorSearch || undefined,
      sortBy: authorSort,
      sortDir: authorSortDir,
    }),
    [authorSearch, authorSort, authorSortDir]
  );

  // Publishers - filtered and sorted by backend
  const publishersState = useAsyncData(
    () => apiClient.queryPublishers({
      search: publisherSearch || undefined,
      sortBy: publisherSort,
      sortDir: publisherSortDir,
    }),
    [publisherSearch, publisherSort, publisherSortDir]
  );

  // Manufacturers - filtered and sorted by backend
  const manufacturersState = useAsyncData(
    () => apiClient.queryManufacturers({
      search: manufacturerSearch || undefined,
      sortBy: manufacturerSort,
      sortDir: manufacturerSortDir,
    }),
    [manufacturerSearch, manufacturerSort, manufacturerSortDir]
  );

  // Vouchers - filtered and sorted by backend
  const vouchersState = useAsyncData(
    () => apiClient.queryVouchers({
      search: voucherSearch || undefined,
      statusFilter: voucherStatusFilter,
      sortBy: voucherSort,
      sortDir: voucherSortDir,
    }),
    [voucherSearch, voucherStatusFilter, voucherSort, voucherSortDir]
  );

  // Staff - filtered and sorted by backend
  const staffState = useAsyncData(
    () => apiClient.queryStaff({
      search: staffSearch || undefined,
      roleFilter: staffRoleFilter,
      sortBy: staffSort,
      sortDir: staffSortDir,
    }),
    [staffSearch, staffRoleFilter, staffSort, staffSortDir]
  );

  // Customers - for voucher assignment
  const customersState = useAsyncData(() => apiClient.getCustomers(), []);

  // =============================================================================
  // DATA - Already filtered/sorted from backend, just use directly
  // =============================================================================
  const sortedBooks = bookProductsState.data ?? [];
  const sortedNonBooks = nonBookProductsState.data ?? [];
  const sortedAuthors = authorsState.data ?? [];
  const sortedPublishers = publishersState.data ?? [];
  const sortedManufacturers = manufacturersState.data ?? [];
  const sortedVouchers = vouchersState.data ?? [];
  const sortedStaff = staffState.data ?? [];
  const sortedOrders = ordersState.data ?? [];
  const allCustomers = customersState.data ?? [];

  const dashboardLoading = dashboardState.loading && !dashboardState.data;
  const kpis = dashboardState.data?.kpis ?? { revenue: 0, uniqueCustomers: 0, totalProducts: 0, totalBooks: 0, totalNonBooks: 0, totalOrders: 0 };
  const monthlyRevenue = dashboardState.data?.monthlyRevenue ?? [];
  const topSellers = dashboardState.data?.topSellers ?? [];
  const maxMonthlyRevenue = monthlyRevenue.length ? Math.max(...monthlyRevenue.map((point) => point.revenue)) : 1;

  const show = (section: Section, node: ReactNode) => (activeSection === section ? node : null);

  const handleAddBookFromModal = async (formData: any): Promise<boolean> => {
    if (!staffProfile) return false;
    
    // Validate required fields - throw errors so modal can display friendly messages
    if (!formData.manufacturerId) {
      throw new Error('Manufacturer is required for books');
    }
    if (!formData.isbn) {
      throw new Error('ISBN is required for books');
    }
    if (!formData.authorIds || formData.authorIds.length === 0) {
      throw new Error('At least one author is required for books');
    }
    if (!formData.isHardcopy && !formData.hasSoftcopy) {
      throw new Error('At least one format (Hardcopy or Softcopy) is required for books');
    }
    if (!formData.categories || formData.categories.length === 0) {
      throw new Error('At least one category is required for books');
    }
    // Validate hardcopy fields if enabled
    if (formData.isHardcopy) {
      if (!formData.hardcopyPrintEdition) {
        throw new Error('Print Edition is required for Hardcopy format');
      }
      if (!formData.hardcopySize) {
        throw new Error('Size is required for Hardcopy format');
      }
      if (!formData.hardcopyBinding) {
        throw new Error('Binding Type is required for Hardcopy format');
      }
    }
    // Validate softcopy fields if enabled
    if (formData.hasSoftcopy) {
      if (!formData.softcopyFileFormat) {
        throw new Error('File Format is required for Softcopy format');
      }
      if (!formData.softcopyLicenseKey) {
        throw new Error('License Key is required for Softcopy format');
      }
    }
    
    try {
      await apiClient.createAdminProduct({
        name: formData.name,
        description: formData.description || 'Created via admin panel',
        price: formData.price,
        stockQuantity: formData.stockQuantity,
        taxIdNumber: formData.manufacturerId,
        productType: 'book',
        publisherId: formData.publisherId || 1,
        isbn: formData.isbn,
        publicationDate: formData.publicationDate || undefined,
        edition: formData.edition || undefined,
        authorIds: formData.authorIds?.length ? formData.authorIds : [1],
        categories: formData.categories?.length ? formData.categories : ['General'],
        isHardcopy: formData.isHardcopy,
        hasSoftcopy: formData.hasSoftcopy,
        hardcopyBinding: formData.hardcopyBinding || undefined,
        hardcopyPrintEdition: formData.hardcopyPrintEdition || undefined,
        hardcopySize: formData.hardcopySize || undefined,
        softcopyFileFormat: formData.softcopyFileFormat || undefined,
        softcopyLicenseKey: formData.softcopyLicenseKey || undefined,
        nonBookBrand: undefined,
        nonBookMaterial: undefined,
        nonBookType: undefined,
      });
      await bookProductsState.refresh();
      setIsAddBookModalOpen(false);
      showToast('Book created successfully');
      return true;
    } catch (error) {
      // Re-throw the error so the modal can display the friendly error message
      throw error;
    }
  };

  const handleEditBookFromModal = async (formData: any): Promise<boolean> => {
    if (!staffProfile || !editBookModalData) return false;
    
    // Validate required fields - throw errors so modal can display friendly messages
    if (!formData.manufacturerId) {
      throw new Error('Manufacturer is required for books');
    }
    if (!formData.isbn) {
      throw new Error('ISBN is required for books');
    }
    if (!formData.authorIds || formData.authorIds.length === 0) {
      throw new Error('At least one author is required for books');
    }
    if (!formData.isHardcopy && !formData.hasSoftcopy) {
      throw new Error('At least one format (Hardcopy or Softcopy) is required for books');
    }
    if (!formData.categories || formData.categories.length === 0) {
      throw new Error('At least one category is required for books');
    }
    // Validate hardcopy fields if enabled
    if (formData.isHardcopy) {
      if (!formData.hardcopyPrintEdition) {
        throw new Error('Print Edition is required for Hardcopy format');
      }
      if (!formData.hardcopySize) {
        throw new Error('Size is required for Hardcopy format');
      }
      if (!formData.hardcopyBinding) {
        throw new Error('Binding Type is required for Hardcopy format');
      }
    }
    // Validate softcopy fields if enabled
    if (formData.hasSoftcopy) {
      if (!formData.softcopyFileFormat) {
        throw new Error('File Format is required for Softcopy format');
      }
      if (!formData.softcopyLicenseKey) {
        throw new Error('License Key is required for Softcopy format');
      }
    }
    
    try {
      await apiClient.updateAdminProduct(editBookModalData.productId, {
        name: formData.name,
        description: formData.description || 'Updated via admin panel',
        price: formData.price,
        stockQuantity: formData.stockQuantity,
        taxIdNumber: formData.manufacturerId,
        productType: 'book',
        publisherId: formData.publisherId || 1,
        isbn: formData.isbn,
        publicationDate: formData.publicationDate || undefined,
        edition: formData.edition || undefined,
        authorIds: formData.authorIds?.length ? formData.authorIds : [1],
        categories: formData.categories?.length ? formData.categories : ['General'],
        isHardcopy: formData.isHardcopy,
        hasSoftcopy: formData.hasSoftcopy,
        hardcopyBinding: formData.hardcopyBinding || undefined,
        hardcopyPrintEdition: formData.hardcopyPrintEdition || undefined,
        hardcopySize: formData.hardcopySize || undefined,
        softcopyFileFormat: formData.softcopyFileFormat || undefined,
        softcopyLicenseKey: formData.softcopyLicenseKey || undefined,
        nonBookBrand: undefined,
        nonBookMaterial: undefined,
        nonBookType: undefined,
      });
      await bookProductsState.refresh();
      setEditBookModalData(null);
      showToast('Book updated successfully');
      return true;
    } catch (error) {
      // Re-throw the error so the modal can display the friendly error message
      throw error;
    }
  };

  const handleUpdateBook = async (product: AdminProduct) => {
    if (!staffProfile) return;
    // Open edit modal with product data - now includes all fields from query
    setEditBookModalData({
      productId: product.productId,
      name: product.name,
      description: product.description || '',
      price: product.price,
      stockQuantity: product.stockQuantity,
      manufacturerId: product.taxIdNumber ?? null,
      manufacturerName: product.manufacturer ?? '',
      isbn: product.isbn || '',
      publicationDate: product.publicationDate || '',
      publisherId: product.publisherId ?? null,
      publisherName: product.publisher ?? '',
      authorIds: product.authorIds ?? [],
      authorNames: product.authors ?? [],
      edition: product.edition || '',
      categories: product.categories ?? [],
      // Hardcopy fields
      isHardcopy: product.hasHardcopy ?? false,
      hardcopyPrintEdition: product.hardcopyPrintEdition || '',
      hardcopySize: product.hardcopySize || '',
      hardcopyBinding: product.hardcopyBinding || '',
      // Softcopy fields
      hasSoftcopy: product.hasSoftcopy ?? false,
      softcopyFileFormat: product.softcopyFileFormat || '',
      softcopyLicenseKey: product.softcopyLicenseKey || '',
    });
  };

  const handleDeleteBook = async (productId: number, productName: string) => {
    if (!staffProfile) return;
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Book',
      message: `Are you sure you want to delete "${productName}"? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          await apiClient.deleteAdminProduct(productId);
          await bookProductsState.refresh();
          showToast('Book deleted successfully');
          setDeleteConfirm(null);
        } catch (error: any) {
          setDeleteConfirm(null);
          const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to delete book';
          // Check if error contains order IDs - show warning modal with force delete option
          if (errorMessage.includes('orders #') || errorMessage.includes('order') || errorMessage.includes('referenced')) {
            setForceDeleteWarning({
              isOpen: true,
              entityType: 'product',
              entityId: productId,
              entityName: productName,
              warningMessage: errorMessage,
            });
          } else {
            showToast(`Cannot delete "${productName}": ${errorMessage}`, 'error');
          }
        }
      },
    });
  };

  const handleForceDelete = async () => {
    if (!forceDeleteWarning) return;
    const { entityType, entityId, entityName } = forceDeleteWarning;
    try {
      if (entityType === 'product') {
        await apiClient.deleteAdminProduct(entityId, true); // force = true
        await bookProductsState.refresh();
        showToast('Book deleted successfully');
      } else if (entityType === 'nonbook') {
        await apiClient.deleteAdminProduct(entityId, true); // force = true
        await nonBookProductsState.refresh();
        showToast('Non-book deleted successfully');
      } else if (entityType === 'publisher') {
        await apiClient.deletePublisher(entityId, true); // force = true
        await publishersState.refresh();
        showToast('Publisher deleted successfully');
      } else if (entityType === 'voucher') {
        await apiClient.deleteVoucher(entityId, true); // force = true
        await vouchersState.refresh();
        showToast('Voucher deleted successfully');
      }
      setForceDeleteWarning(null);
    } catch (error: any) {
      const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to delete';
      showToast(`Cannot delete "${entityName}": ${errorMessage}`, 'error');
      setForceDeleteWarning(null);
    }
  };

  const handleAddNonBookFromModal = async (formData: any): Promise<boolean> => {
    if (!staffProfile) return false;
    
    // Validate required fields
    if (!formData.manufacturerId) {
      showToast('Manufacturer is required for non-books');
      return false;
    }
    if (!formData.nonBookBrand) {
      showToast('Brand is required for non-books');
      return false;
    }
    if (!formData.nonBookMaterial) {
      showToast('Material is required for non-books');
      return false;
    }
    if (!formData.categories || formData.categories.length === 0) {
      showToast('At least one category is required for non-books');
      return false;
    }
    
    try {
      await apiClient.createAdminProduct({
        name: formData.name,
        description: formData.description || 'Created via admin panel',
        price: formData.price,
        stockQuantity: formData.stockQuantity,
        taxIdNumber: formData.manufacturerId,
        productType: 'non_book',
        publisherId: undefined,
        isbn: undefined,
        publicationDate: undefined,
        edition: undefined,
        authorIds: [],
        categories: formData.categories?.length ? formData.categories : ['General'],
        isHardcopy: false,
        hasSoftcopy: false,
        hardcopyBinding: undefined,
        hardcopyPrintEdition: undefined,
        hardcopySize: undefined,
        softcopyFileFormat: undefined,
        softcopyLicenseKey: undefined,
        nonBookBrand: formData.nonBookBrand || undefined,
        nonBookMaterial: formData.nonBookMaterial || undefined,
        nonBookType: formData.nonBookType || undefined,
      });
      await nonBookProductsState.refresh();
      setIsAddNonBookModalOpen(false);
      showToast('Non-book created successfully');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create non-book (possibly duplicate name).';
      showToast(message);
      return false;
    }
  };

  const handleEditNonBookFromModal = async (formData: any): Promise<boolean> => {
    if (!staffProfile || !editNonBookModalData) return false;
    
    // Validate required fields
    if (!formData.manufacturerId) {
      showToast('Manufacturer is required for non-books');
      return false;
    }
    if (!formData.nonBookBrand) {
      showToast('Brand is required for non-books');
      return false;
    }
    if (!formData.nonBookMaterial) {
      showToast('Material is required for non-books');
      return false;
    }
    if (!formData.categories || formData.categories.length === 0) {
      showToast('At least one category is required for non-books');
      return false;
    }
    
    try {
      await apiClient.updateAdminProduct(editNonBookModalData.productId, {
        name: formData.name,
        description: formData.description || 'Updated via admin panel',
        price: formData.price,
        stockQuantity: formData.stockQuantity,
        taxIdNumber: formData.manufacturerId,
        productType: 'non_book',
        publisherId: undefined,
        isbn: undefined,
        publicationDate: undefined,
        edition: undefined,
        authorIds: [],
        categories: formData.categories?.length ? formData.categories : ['General'],
        isHardcopy: false,
        hasSoftcopy: false,
        hardcopyBinding: undefined,
        hardcopyPrintEdition: undefined,
        hardcopySize: undefined,
        softcopyFileFormat: undefined,
        softcopyLicenseKey: undefined,
        nonBookBrand: formData.nonBookBrand || undefined,
        nonBookMaterial: formData.nonBookMaterial || undefined,
        nonBookType: formData.nonBookType || undefined,
      });
      await nonBookProductsState.refresh();
      setEditNonBookModalData(null);
      showToast('Non-book updated successfully');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update non-book.';
      showToast(message);
      return false;
    }
  };

  const handleUpdateNonBook = async (product: AdminProduct) => {
    if (!staffProfile) return;
    // Open edit modal with product data
    setEditNonBookModalData({
      productId: product.productId,
      name: product.name,
      description: '',
      price: product.price,
      stockQuantity: product.stockQuantity,
      manufacturerId: product.taxIdNumber ?? null,
      manufacturerName: product.manufacturer ?? '',
      taxIdNumber: product.taxIdNumber ?? '',
      nonBookBrand: product.nonBookBrand ?? '',
      nonBookMaterial: product.nonBookMaterial ?? '',
      nonBookType: product.nonBookType ?? '',
      categories: product.categories ?? [],
    });
  };

  const handleDeleteNonBook = async (productId: number, productName: string) => {
    if (!staffProfile) return;
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Non-Book',
      message: `Are you sure you want to delete "${productName}"? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          await apiClient.deleteAdminProduct(productId);
          await nonBookProductsState.refresh();
          showToast('Non-book deleted successfully');
          setDeleteConfirm(null);
        } catch (error: any) {
          setDeleteConfirm(null);
          const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to delete non-book';
          // Check if error contains order IDs - show warning modal with force delete option
          if (errorMessage.includes('orders #') || errorMessage.includes('order') || errorMessage.includes('referenced')) {
            setForceDeleteWarning({
              isOpen: true,
              entityType: 'nonbook',
              entityId: productId,
              entityName: productName,
              warningMessage: errorMessage,
            });
          } else {
            showToast(`Cannot delete "${productName}": ${errorMessage}`, 'error');
          }
        }
      },
    });
  };

  // Delete handlers for new entities
  const handleDeleteAuthor = async (authorId: number, authorName: string) => {
    if (!staffProfile) return;
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Author',
      message: `Are you sure you want to delete "${authorName}"? This may affect associated books.`,
      onConfirm: async () => {
        try {
          await apiClient.deleteAuthor(authorId);
          await authorsState.refresh();
          showToast('Author deleted successfully');
        } catch (error) {
          showToast('Failed to delete author', 'error');
        }
        setDeleteConfirm(null);
      },
    });
  };

  const handleDeletePublisher = async (publisherId: number, publisherName: string) => {
    if (!staffProfile) return;
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Publisher',
      message: `Are you sure you want to delete "${publisherName}"? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          await apiClient.deletePublisher(publisherId);
          await publishersState.refresh();
          showToast('Publisher deleted successfully');
          setDeleteConfirm(null);
        } catch (error: any) {
          setDeleteConfirm(null);
          const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to delete publisher';
          // Check if error mentions books - show warning modal with force delete option
          if (errorMessage.includes('book') || errorMessage.includes('referenced') || errorMessage.includes('foreign key')) {
            setForceDeleteWarning({
              isOpen: true,
              entityType: 'publisher',
              entityId: publisherId,
              entityName: publisherName,
              warningMessage: errorMessage,
            });
          } else {
            showToast(`Cannot delete "${publisherName}": ${errorMessage}`, 'error');
          }
        }
      },
    });
  };

  const handleDeleteManufacturer = async (taxIdNumber: string, companyName: string) => {
    if (!staffProfile) return;
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Manufacturer',
      message: `Are you sure you want to delete "${companyName}"? This may affect associated products.`,
      onConfirm: async () => {
        try {
          await apiClient.deleteManufacturer(taxIdNumber);
          await manufacturersState.refresh();
          showToast('Manufacturer deleted successfully');
        } catch (error) {
          showToast('Failed to delete manufacturer');
        }
        setDeleteConfirm(null);
      },
    });
  };

  const handleUpdateOrderStatus = async (orderId: number, newStatus: string) => {
    if (!staffProfile) return;
    try {
      await apiClient.updateAdminOrderStatus(orderId, newStatus);
      await ordersState.refresh();
      showToast(`Order #${orderId} updated to ${newStatus}`);
    } catch (error) {
      showToast('Failed to update order status');
    }
  };

  const handleDeleteOrder = async (orderId: number) => {
    if (!staffProfile) return;
    // Show styled confirmation modal (matches other entity delete UX)
    setDeleteConfirm({
      isOpen: true,
      title: `Delete Order #${orderId}`,
      message: `Are you sure you want to delete Order #${orderId}? This will restore product quantities and remove the order from the system.`,
      onConfirm: async () => {
        try {
          await apiClient.deleteAdminOrder(orderId);
          await ordersState.refresh();
          showToast(`Order #${orderId} deleted successfully`);
        } catch (error) {
          showToast('Failed to delete order');
        }
        setDeleteConfirm(null);
      },
    });
  };

  // Add/Edit handlers for entities
  const handleAddAuthor = async (data: AuthorFormData): Promise<boolean> => {
    try {
      await apiClient.createAuthor({
        fullName: data.fullName,
        biography: data.biography || undefined,
        genre: data.genre || undefined,
      });
      await authorsState.refresh();
      showToast('Author created successfully');
      return true;
    } catch (error) {
      showToast('Failed to create author');
      return false;
    }
  };

  const handleEditAuthor = async (data: AuthorFormData): Promise<boolean> => {
    if (!editAuthorData) return false;
    try {
      await apiClient.updateAuthor(editAuthorData.authorId, {
        fullName: data.fullName || undefined,
        biography: data.biography || undefined,
        genre: data.genre || undefined,
      });
      await authorsState.refresh();
      showToast('Author updated successfully');
      return true;
    } catch (error) {
      showToast('Failed to update author');
      return false;
    }
  };

  const handleAddPublisher = async (data: PublisherFormData): Promise<boolean> => {
    try {
      await apiClient.createPublisher({
        name: data.name,
        address: data.address,
        website: data.website || undefined,
        specialization: data.specialization || undefined,
      });
      await publishersState.refresh();
      showToast('Publisher created successfully');
      return true;
    } catch (error) {
      showToast('Failed to create publisher');
      return false;
    }
  };

  const handleEditPublisher = async (data: PublisherFormData): Promise<boolean> => {
    if (!editPublisherData) return false;
    try {
      await apiClient.updatePublisher(editPublisherData.publisherId, {
        name: data.name || undefined,
        address: data.address || undefined,
        website: data.website || undefined,
        specialization: data.specialization || undefined,
      });
      await publishersState.refresh();
      showToast('Publisher updated successfully');
      return true;
    } catch (error) {
      showToast('Failed to update publisher');
      return false;
    }
  };

  const handleAddManufacturer = async (data: ManufacturerFormData): Promise<boolean> => {
    try {
      await apiClient.createManufacturer({
        taxIdNumber: data.taxIdNumber,
        companyName: data.companyName,
        address: data.address,
        website: data.website || undefined,
        phoneNo: data.phoneNo,
      });
      await manufacturersState.refresh();
      showToast('Manufacturer created successfully');
      return true;
    } catch (error) {
      showToast('Failed to create manufacturer');
      return false;
    }
  };

  const handleEditManufacturer = async (data: ManufacturerFormData): Promise<boolean> => {
    if (!editManufacturerData) return false;
    try {
      await apiClient.updateManufacturer(editManufacturerData.taxIdNumber, {
        companyName: data.companyName || undefined,
        address: data.address || undefined,
        website: data.website || undefined,
        phoneNo: data.phoneNo || undefined,
      });
      await manufacturersState.refresh();
      showToast('Manufacturer updated successfully');
      return true;
    } catch (error) {
      showToast('Failed to update manufacturer');
      return false;
    }
  };

  // Voucher handlers
  const handleAddVoucher = async (data: VoucherFormData): Promise<boolean> => {
    try {
      await apiClient.createVoucher({
        code: data.code,
        expirationDate: data.expirationDate,
        discountPercentage: typeof data.discountPercentage === 'number' ? data.discountPercentage : 0,
        dateIssued: data.dateIssued || undefined,
      });
      await vouchersState.refresh();
      showToast('Voucher created successfully');
      return true;
    } catch (error) {
      showToast('Failed to create voucher');
      return false;
    }
  };

  const handleEditVoucher = async (data: VoucherFormData): Promise<boolean> => {
    if (!editVoucherData) return false;
    try {
      await apiClient.updateVoucher(editVoucherData.voucherId, {
        code: data.code || undefined,
        expirationDate: data.expirationDate || undefined,
        discountPercentage: typeof data.discountPercentage === 'number' ? data.discountPercentage : undefined,
        dateIssued: data.dateIssued || undefined,
      });
      await vouchersState.refresh();
      showToast('Voucher updated successfully');
      return true;
    } catch (error) {
      showToast('Failed to update voucher');
      return false;
    }
  };

  const handleDeleteVoucher = async (voucherId: number, voucherCode: string) => {
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Voucher',
      message: `Are you sure you want to delete voucher "${voucherCode}"? This will also unassign it from all customers.`,
      onConfirm: async () => {
        try {
          await apiClient.deleteVoucher(voucherId);
          await vouchersState.refresh();
          showToast('Voucher deleted successfully');
          setDeleteConfirm(null);
        } catch (error: any) {
          setDeleteConfirm(null);
          const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to delete voucher';
          // Check if error mentions orders - show warning modal with force delete option
          if (errorMessage.includes('orders #') || errorMessage.includes('order')) {
            setForceDeleteWarning({
              isOpen: true,
              entityType: 'voucher',
              entityId: voucherId,
              entityName: voucherCode,
              warningMessage: errorMessage,
            });
          } else {
            showToast(`Cannot delete "${voucherCode}": ${errorMessage}`, 'error');
          }
        }
      },
    });
  };

  // Voucher assignment handlers
  const handleOpenVoucherAssignment = async (voucherId: number, code: string) => {
    setVoucherAssignmentData({ voucherId, code });
    try {
      const assignments = await apiClient.getVoucherAssignments(voucherId);
      setVoucherAssignments(assignments);
    } catch (error) {
      setVoucherAssignments([]);
    }
  };

  const handleAssignVoucher = async (customerId: number, quantity: number): Promise<boolean> => {
    if (!voucherAssignmentData) return false;
    try {
      await apiClient.assignVoucherToCustomer(voucherAssignmentData.voucherId, customerId, quantity);
      showToast('Voucher assigned successfully');
      return true;
    } catch (error) {
      showToast('Failed to assign voucher');
      return false;
    }
  };

  const handleUnassignVoucher = async (customerId: number): Promise<boolean> => {
    if (!voucherAssignmentData) return false;
    try {
      await apiClient.unassignVoucherFromCustomer(voucherAssignmentData.voucherId, customerId);
      showToast('Voucher unassigned successfully');
      return true;
    } catch (error) {
      showToast('Failed to unassign voucher');
      return false;
    }
  };

  const refreshVoucherAssignments = async () => {
    if (!voucherAssignmentData) return;
    try {
      const assignments = await apiClient.getVoucherAssignments(voucherAssignmentData.voucherId);
      setVoucherAssignments(assignments);
    } catch (error) {
      setVoucherAssignments([]);
    }
  };

  // Staff handlers
  const handleAddStaff = async (data: StaffFormData): Promise<boolean> => {
    try {
      await apiClient.createStaff({
        staffId: data.staffId,
        fullName: data.fullName,
        username: data.username,
        email: data.email,
        password: data.password,
        role: data.role,
        salary: typeof data.salary === 'number' ? data.salary : 0,
      });
      await staffState.refresh();
      showToast('Staff member created successfully');
      return true;
    } catch (error) {
      showToast('Failed to create staff member');
      return false;
    }
  };

  const handleEditStaff = async (data: StaffFormData): Promise<boolean> => {
    if (!editStaffData) return false;
    try {
      await apiClient.updateStaffMember(editStaffData.staffId, {
        fullName: data.fullName || undefined,
        email: data.email || undefined,
        password: data.password || undefined,
        role: data.role || undefined,
        salary: typeof data.salary === 'number' ? data.salary : undefined,
      });
      await staffState.refresh();
      showToast('Staff member updated successfully');
      return true;
    } catch (error) {
      showToast('Failed to update staff member');
      return false;
    }
  };

  const handleDeleteStaff = async (staffId: string, staffName: string) => {
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Staff Member',
      message: `Are you sure you want to delete staff member "${staffName}"? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          await apiClient.deleteStaffMember(staffId);
          await staffState.refresh();
          showToast('Staff member deleted successfully');
        } catch (error) {
          showToast('Failed to delete staff member');
        }
        setDeleteConfirm(null);
      },
    });
  };

  if (!staffProfile) {
    return <Navigate to="/" replace />;
  }

  // Get section title
  const getSectionTitle = () => {
    const item = navItems.find(n => n.key === activeSection);
    return item ? item.label : 'Dashboard';
  };

  return (
    <div className="admin-layout">
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`admin-toast ${toastMessage.type === 'error' ? 'admin-toast-error' : ''}`}>
          <span style={{ fontSize: 18 }}>{toastMessage.type === 'error' ? '✕' : '✓'}</span>
          <span style={{ fontWeight: 600 }}>{toastMessage.text}</span>
        </div>
      )}

      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <div className="admin-sidebar-brand-text">
            <h2>BookStream</h2>
            <span>Admin Panel</span>
          </div>
        </div>

        <nav className="admin-sidebar-nav">
          <div className="admin-sidebar-section">Main Menu</div>
          {navItems.slice(0, 4).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveSection(key)}
              className={`admin-nav-item ${activeSection === key ? 'active' : ''}`}
            >
              {label}
            </button>
          ))}

          <div className="admin-sidebar-section">Catalog</div>
          {navItems.slice(4).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveSection(key)}
              className={`admin-nav-item ${activeSection === key ? 'active' : ''}`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', padding: '16px 12px', borderTop: '1px solid var(--admin-border)' }}>
          <div>
            <div style={{ color: 'var(--admin-text-primary)', fontWeight: 600, fontSize: 13 }}>{staffProfile?.fullName || 'Admin'}</div>
            <div style={{ color: 'var(--admin-text-muted)', fontSize: 12 }}>{staffProfile?.role || 'Staff'}</div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        {/* Header */}
        <header className="admin-header">
          <div className="admin-header-title">
            <div className="admin-header-breadcrumb">
              Admin <span>›</span> <span>{getSectionTitle()}</span>
            </div>
            <h1>{getSectionTitle()}</h1>
          </div>
        </header>

        {/* Dashboard Overview */}
        {show(
          'overview',
          <div style={{ display: 'grid', gap: 24 }}>
            {/* Stats Grid */}
            <div className="admin-stats-grid">
              <div className="admin-stat-card revenue">
                <div className="admin-stat-header">
                  <div>
                    <div className="admin-stat-label">Total Revenue</div>
                    <div className="admin-stat-value">
                      {dashboardLoading ? '...' : formatCurrency(kpis.revenue)}
                    </div>
                  </div>
                </div>
                <div className="admin-stat-trend up">All time earnings</div>
              </div>

              <div className="admin-stat-card orders">
                <div className="admin-stat-header">
                  <div>
                    <div className="admin-stat-label">Total Orders</div>
                    <div className="admin-stat-value">{dashboardLoading ? '...' : kpis.totalOrders}</div>
                  </div>
                </div>
                <div className="admin-stat-trend up">Orders processed</div>
              </div>

              <div className="admin-stat-card customers">
                <div className="admin-stat-header">
                  <div>
                    <div className="admin-stat-label">Customers</div>
                    <div className="admin-stat-value">{dashboardLoading ? '...' : kpis.uniqueCustomers}</div>
                  </div>
                </div>
                <div className="admin-stat-trend up">Registered users</div>
              </div>

              <div className="admin-stat-card products">
                <div className="admin-stat-header">
                  <div>
                    <div className="admin-stat-label">Total Products</div>
                    <div className="admin-stat-value">{dashboardLoading ? '...' : kpis.totalProducts}</div>
                  </div>
                </div>
                <div className="admin-stat-trend up">
                  {dashboardLoading ? 'Loading...' : `${kpis.totalBooks} books • ${kpis.totalNonBooks} non-books`}
                </div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="admin-dashboard-grid">
              {/* Revenue Chart */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h3>Monthly Revenue</h3>
                </div>
                <div className="admin-card-body">
                  <div className="admin-bar-chart">
                    {monthlyRevenue.map((point) => {
                      const heightPct = maxMonthlyRevenue > 0 
                        ? Math.max((point.revenue / maxMonthlyRevenue) * 100, 3) 
                        : 3;
                      return (
                        <div key={point.month} className="admin-bar-item">
                          <div className="admin-bar-value">
                            {(point.revenue / 1000000).toFixed(1)}M
                          </div>
                          <div className="admin-bar-wrapper">
                            <div
                              className="admin-bar"
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <div className="admin-bar-label">{point.month}</div>
                        </div>
                      );
                    })}
                    {monthlyRevenue.length === 0 && (
                      <div className="admin-empty" style={{ width: '100%' }}>
                        <h4>No revenue data</h4>
                        <p>Revenue will appear here once orders are completed</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Top Sellers */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h3>Top Selling Products</h3>
                </div>
                <div className="admin-card-body">
                  <div className="admin-top-sellers">
                    {topSellers.map((item, idx) => {
                      const maxSold = topSellers[0]?.quantity || 1;
                      const widthPct = Math.max((item.quantity / maxSold) * 100, 8);
                      return (
                        <div key={item.productId} className="admin-top-seller-item">
                          <div className="admin-top-seller-rank">{idx + 1}</div>
                          <div className="admin-top-seller-content">
                            <div className="admin-top-seller-header">
                              <span className="admin-top-seller-name">{item.name}</span>
                              <span className="admin-top-seller-count">{item.quantity}</span>
                            </div>
                            <div className="admin-top-seller-bar-bg">
                              <div 
                                className="admin-top-seller-bar" 
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {topSellers.length === 0 && (
                      <div className="admin-empty">
                        <p>No sales yet</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="admin-card">
              <div className="admin-card-header">
                <h3>Recent Orders</h3>
                <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => ordersState.refresh()}>
                  Refresh
                </button>
              </div>
              <div className="admin-card-body" style={{ padding: 0 }}>
                <div className="admin-table-container" style={{ maxHeight: 360 }}>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th style={{ textAlign: 'right' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(ordersState.data ?? []).slice(0, 10).map((order) => (
                        <tr key={order.orderId}>
                          <td>
                            <span 
                              className="order-id-link" 
                              onClick={() => setSelectedOrderDetail(order)}
                              style={{
                                display: 'inline-block',
                                background: '#3b82f6',
                                color: '#fff',
                                padding: '6px 14px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: '600',
                                fontSize: '13px',
                                transition: 'all 0.2s ease',
                                boxShadow: '0 2px 4px rgba(59, 130, 246, 0.3)'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#2563eb';
                                e.currentTarget.style.transform = 'translateY(-1px)';
                                e.currentTarget.style.boxShadow = '0 4px 8px rgba(59, 130, 246, 0.4)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#3b82f6';
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 2px 4px rgba(59, 130, 246, 0.3)';
                              }}
                            >
                              #{order.orderId}
                            </span>
                          </td>
                          <td>
                            <div className="admin-order-info">
                              <div className="admin-order-avatar">{order.customerName?.charAt(0) || '?'}</div>
                              <div className="admin-order-details">
                                <h4>{order.customerName}</h4>
                                <span>{order.customerEmail || 'No email'}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`admin-badge admin-badge-${
                              order.orderStatus === 'Completed' ? 'success' :
                              order.orderStatus === 'Pending' ? 'warning' :
                              order.orderStatus === 'Cancelled' ? 'danger' : 'info'
                            }`}>
                              {order.orderStatus}
                            </span>
                          </td>
                          <td>
                            <span className={`admin-badge admin-badge-${
                              order.paymentStatus === 'Completed' ? 'success' : 'secondary'
                            }`}>
                              {order.paymentStatus ?? 'Pending'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <strong>{formatCurrency(order.total)}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>,
        )}

        {/* Books Section */}
        {show(
          'books',
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Books Management</h3>
              <button className="admin-btn admin-btn-primary" onClick={() => setIsAddBookModalOpen(true)}>
                + Add Book
              </button>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search books..."
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                />
              </div>
              <input
                className="admin-input"
                placeholder="Filter category..."
                value={bookCategoryFilter}
                onChange={(e) => setBookCategoryFilter(e.target.value)}
                style={{ maxWidth: 180 }}
              />
              <select className="admin-select" value={bookSort} onChange={(e) => setBookSort(e.target.value as any)} style={{ maxWidth: 150 }}>
                <option value="name">Sort: Name</option>
                <option value="price">Sort: Price</option>
                <option value="stock">Sort: Stock</option>
                <option value="sold">Sort: Sold</option>
              </select>
              <select className="admin-select" value={bookSortDir} onChange={(e) => setBookSortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
              <select className="admin-select" value={bookStockFilter} onChange={(e) => setBookStockFilter(e.target.value as any)} style={{ maxWidth: 140 }}>
                <option value="all">All Stock</option>
                <option value="in">In Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '22%' }}>Product</th>
                      <th style={{ width: '12%' }}>Publisher</th>
                      <th style={{ width: '10%' }}>Price</th>
                      <th style={{ width: '8%' }}>Stock</th>
                      <th style={{ width: '8%' }}>Sold</th>
                      <th style={{ width: '12%' }}>Formats</th>
                      <th style={{ width: '15%' }}>Categories</th>
                      <th style={{ width: '13%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedBooks.map((product: any) => (
                      <>
                        <tr key={product.productId}>
                          <td>
                            <div className="admin-product-cell">
                              <div className="admin-product-info">
                                <h4>{product.name}</h4>
                                <span>{product.authors?.join(', ') || 'No author'}</span>
                              </div>
                            </div>
                          </td>
                          <td>{product.publisher || '—'}</td>
                          <td><strong>{formatCurrency(product.price)}</strong></td>
                          <td>
                            <span className={`stock-${product.stockStatus === 'out_of_stock' ? 'out' : product.stockStatus === 'low_stock' ? 'low' : 'ok'}`} style={{ fontWeight: 600 }}>
                              {product.stockQuantity}
                            </span>
                          </td>
                          <td>{product.sold ?? 0}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                              {product.hasHardcopy && (
                                <span 
                                  className="admin-badge" 
                                  style={{ 
                                    background: '#dbeafe', 
                                    color: '#1e40af', 
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                  }}
                                  onClick={() => setExpandedBookId(expandedBookId === product.productId ? null : product.productId)}
                                  title="Hardcopy - Click to view details"
                                >
                                  📕 HC
                                </span>
                              )}
                              {product.hasSoftcopy && (
                                <span 
                                  className="admin-badge" 
                                  style={{ 
                                    background: '#f3e8ff', 
                                    color: '#7c3aed', 
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                  }}
                                  onClick={() => setExpandedBookId(expandedBookId === product.productId ? null : product.productId)}
                                  title="Softcopy - Click to view details"
                                >
                                  📱 SC
                                </span>
                              )}
                              {!product.hasHardcopy && !product.hasSoftcopy && (
                                <span className="admin-badge admin-badge-secondary">—</span>
                              )}
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {product.categories?.slice(0, 2).map((cat: string) => (
                                <span key={cat} className="admin-badge admin-badge-secondary">{cat}</span>
                              ))}
                              {(product.categories?.length || 0) > 2 && (
                                <span className="admin-badge admin-badge-secondary">+{product.categories!.length - 2}</span>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="admin-actions">
                              <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => handleUpdateBook(product)}>
                                Edit
                              </button>
                              <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDeleteBook(product.productId, product.name)}>
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                        {/* Expandable format details row */}
                        {expandedBookId === product.productId && (product.hasHardcopy || product.hasSoftcopy) && (
                          <tr key={`${product.productId}-details`} style={{ background: '#f8fafc' }}>
                            <td colSpan={8} style={{ padding: '16px 24px' }}>
                              <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
                                {product.hasHardcopy && (
                                  <div style={{ 
                                    flex: 1, 
                                    minWidth: 250,
                                    background: '#eff6ff', 
                                    borderRadius: 12, 
                                    padding: 16,
                                    border: '1px solid #bfdbfe'
                                  }}>
                                    <h5 style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8, color: '#1e40af' }}>
                                      📕 Hardcopy Details
                                    </h5>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px', fontSize: 14 }}>
                                      <span style={{ color: '#64748b' }}>Print Edition:</span>
                                      <span style={{ fontWeight: 500 }}>{product.hardcopyPrintEdition || '—'}</span>
                                      <span style={{ color: '#64748b' }}>Size:</span>
                                      <span style={{ fontWeight: 500 }}>{product.hardcopySize || '—'}</span>
                                      <span style={{ color: '#64748b' }}>Binding:</span>
                                      <span style={{ fontWeight: 500 }}>{product.hardcopyBinding || '—'}</span>
                                    </div>
                                  </div>
                                )}
                                {product.hasSoftcopy && (
                                  <div style={{ 
                                    flex: 1, 
                                    minWidth: 250,
                                    background: '#faf5ff', 
                                    borderRadius: 12, 
                                    padding: 16,
                                    border: '1px solid #e9d5ff'
                                  }}>
                                    <h5 style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8, color: '#7c3aed' }}>
                                      📱 Softcopy Details
                                    </h5>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px', fontSize: 14 }}>
                                      <span style={{ color: '#64748b' }}>File Format:</span>
                                      <span style={{ fontWeight: 500 }}>{product.softcopyFileFormat || '—'}</span>
                                      <span style={{ color: '#64748b' }}>License Key:</span>
                                      <span style={{ fontWeight: 500, fontFamily: 'monospace', fontSize: 12 }}>{product.softcopyLicenseKey || '—'}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                    {sortedBooks.length === 0 && (
                      <tr>
                        <td colSpan={8}>
                          <div className="admin-empty">
                            <h4>No books found</h4>
                            <p>Add your first book to get started</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>,
        )}

        {/* Non-Books Section */}
        {show(
          'nonbooks',
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Non-Books Management</h3>
              <button className="admin-btn admin-btn-primary" onClick={() => setIsAddNonBookModalOpen(true)}>
                + Add Non-Book
              </button>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search non-books..."
                  value={nonBookSearch}
                  onChange={(e) => setNonBookSearch(e.target.value)}
                />
              </div>
              <input
                className="admin-input"
                placeholder="Filter category..."
                value={nonBookCategoryFilter}
                onChange={(e) => setNonBookCategoryFilter(e.target.value)}
                style={{ maxWidth: 180 }}
              />
              <select className="admin-select" value={nonBookSort} onChange={(e) => setNonBookSort(e.target.value as any)} style={{ maxWidth: 150 }}>
                <option value="name">Sort: Name</option>
                <option value="price">Sort: Price</option>
                <option value="stock">Sort: Stock</option>
                <option value="sold">Sort: Sold</option>
              </select>
              <select className="admin-select" value={nonBookSortDir} onChange={(e) => setNonBookSortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
              <select className="admin-select" value={nonBookStockFilter} onChange={(e) => setNonBookStockFilter(e.target.value as any)} style={{ maxWidth: 140 }}>
                <option value="all">All Stock</option>
                <option value="in">In Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '20%' }}>Product</th>
                      <th style={{ width: '12%' }}>Type</th>
                      <th style={{ width: '12%' }}>Brand</th>
                      <th style={{ width: '10%' }}>Material</th>
                      <th style={{ width: '10%' }}>Price</th>
                      <th style={{ width: '8%' }}>Stock</th>
                      <th style={{ width: '8%' }}>Sold</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedNonBooks.map((product) => (
                      <tr key={product.productId}>
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-product-info">
                              <h4>{product.name}</h4>
                              <span>{product.categories?.join(', ') || 'No category'}</span>
                            </div>
                          </div>
                        </td>
                        <td>{product.nonBookType ?? '—'}</td>
                        <td>{product.nonBookBrand ?? '—'}</td>
                        <td>{product.nonBookMaterial ?? '—'}</td>
                        <td><strong>{formatCurrency(product.price)}</strong></td>
                        <td>
                          <span className={`stock-${product.stockStatus === 'out_of_stock' ? 'out' : product.stockStatus === 'low_stock' ? 'low' : 'ok'}`} style={{ fontWeight: 600 }}>
                            {product.stockQuantity}
                          </span>
                        </td>
                        <td>{product.sold ?? 0}</td>
                        <td>
                          <div className="admin-actions">
                            <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => handleUpdateNonBook(product)}>
                              Edit
                            </button>
                            <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDeleteNonBook(product.productId, product.name)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedNonBooks.length === 0 && (
                      <tr>
                        <td colSpan={8}>
                          <div className="admin-empty">
                            <h4>No non-book products found</h4>
                            <p>Add your first non-book product to get started</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>,
        )}

        {/* Orders Section */}
        {activeSection === 'orders' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Orders Management</h3>
              <button className="admin-btn admin-btn-primary" onClick={() => setIsCreateOrderModalOpen(true)}>
                + New Order
              </button>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search orders..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
              </div>
              <select className="admin-select" value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value as any)} style={{ maxWidth: 150 }}>
                <option value="all">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Processing">Processing</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <select className="admin-select" value={orderSort} onChange={(e) => setOrderSort(e.target.value as any)} style={{ maxWidth: 150 }}>
                <option value="none">Sort by...</option>
                <option value="orderId">Order ID</option>
                <option value="orderDate">Date</option>
                <option value="total">Total</option>
                <option value="customerName">Customer</option>
              </select>
              <select className="admin-select" value={orderSortDir} onChange={(e) => setOrderSortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '4%' }}>ID</th>
                      <th style={{ width: '8%' }}>Date</th>
                      <th style={{ width: '15%' }}>Customer</th>
                      <th style={{ width: '9%' }}>Total</th>
                      <th style={{ width: '14%' }}>Status</th>
                      <th style={{ width: '13%' }}>Payment</th>
                      <th style={{ width: '25%' }}>Update Status</th>
                      <th style={{ width: '12%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedOrders.map((order) => (
                      <tr key={order.orderId}>
                        <td>
                          <span 
                            className="order-id-link" 
                            onClick={() => setSelectedOrderDetail(order)}
                            style={{
                              display: 'inline-block',
                              background: '#3b82f6',
                              color: '#fff',
                              padding: '6px 14px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontWeight: '600',
                              fontSize: '13px',
                              transition: 'all 0.2s ease',
                              boxShadow: '0 2px 4px rgba(59, 130, 246, 0.3)'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = '#2563eb';
                              e.currentTarget.style.transform = 'translateY(-1px)';
                              e.currentTarget.style.boxShadow = '0 4px 8px rgba(59, 130, 246, 0.4)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = '#3b82f6';
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = '0 2px 4px rgba(59, 130, 246, 0.3)';
                            }}
                          >
                            #{order.orderId}
                          </span>
                        </td>
                        <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                        <td>
                          <div className="admin-order-info">
                            <div className="admin-order-avatar">{order.customerName?.charAt(0) || '?'}</div>
                            <div className="admin-order-details">
                              <h4>{order.customerName}</h4>
                              <span>{order.customerEmail || 'No email'}</span>
                            </div>
                          </div>
                        </td>
                        <td><strong>{formatCurrency(order.total)}</strong></td>
                        <td>
                          <span className={`admin-badge admin-badge-${
                            order.orderStatus === 'Completed' ? 'success' :
                            order.orderStatus === 'Pending' ? 'warning' :
                            order.orderStatus === 'Cancelled' ? 'danger' : 'info'
                          }`}>
                            {order.orderStatus}
                          </span>
                        </td>
                        <td>
                          <span className={`admin-badge admin-badge-${
                            order.paymentStatus === 'Completed' ? 'success' : 
                            order.paymentStatus === 'Failed' ? 'danger' : 'warning'
                          }`}>
                            {order.paymentStatus ?? 'Pending'}
                          </span>
                        </td>
                        <td>
                          <select
                            className="admin-select"
                            value={order.orderStatus}
                            onChange={(e) => handleUpdateOrderStatus(order.orderId, e.target.value)}
                            style={{ width: '100%' }}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Processing">Processing</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td>
                          <button
                            className="admin-btn admin-btn-danger"
                            onClick={() => handleDeleteOrder(order.orderId)}
                            style={{
                              padding: '6px 12px',
                              fontSize: '12px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6"></polyline>
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                              <line x1="10" y1="11" x2="10" y2="17"></line>
                              <line x1="14" y1="11" x2="14" y2="17"></line>
                            </svg>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {sortedOrders.length === 0 && (
                      <tr>
                        <td colSpan={8}>
                          <div className="admin-empty">
                            <h4>No orders found</h4>
                            <p>Orders will appear here once customers make purchases</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Authors Section */}
        {activeSection === 'authors' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Authors Management</h3>
              <button className="admin-btn admin-btn-primary" onClick={() => setIsAddAuthorModalOpen(true)}>
                + Add Author
              </button>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search authors..."
                  value={authorSearch}
                  onChange={(e) => setAuthorSearch(e.target.value)}
                />
              </div>
              <select className="admin-select" value={authorSort} onChange={(e) => setAuthorSort(e.target.value as any)} style={{ maxWidth: 140 }}>
                <option value="none">Sort by...</option>
                <option value="authorId">ID</option>
                <option value="fullName">Name</option>
                <option value="genre">Genre</option>
              </select>
              <select className="admin-select" value={authorSortDir} onChange={(e) => setAuthorSortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '8%' }}>ID</th>
                      <th style={{ width: '20%' }}>Name</th>
                      <th style={{ width: '38%' }}>Biography</th>
                      <th style={{ width: '14%' }}>Genre</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedAuthors.map((author) => (
                      <tr key={author.authorId}>
                        <td><strong>{author.authorId}</strong></td>
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-product-info">
                              <h4>{author.fullName}</h4>
                            </div>
                          </div>
                        </td>
                        <td style={{ maxWidth: 300, wordWrap: 'break-word', whiteSpace: 'normal', wordBreak: 'break-word' }}>
                          {author.biography ?? '—'}
                        </td>
                        <td>
                          <span className="admin-badge admin-badge-secondary">{author.genre ?? '—'}</span>
                        </td>
                        <td>
                          <div className="admin-actions">
                            <button
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => setEditAuthorData({
                                authorId: author.authorId,
                                data: {
                                  fullName: author.fullName,
                                  biography: author.biography ?? '',
                                  genre: author.genre ?? '',
                                },
                              })}
                            >
                              Edit
                            </button>
                            <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDeleteAuthor(author.authorId, author.fullName)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedAuthors.length === 0 && (
                      <tr>
                        <td colSpan={5}>
                          <div className="admin-empty">
                            <h4>No authors found</h4>
                            <p>Add your first author to get started</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Publishers Section */}
        {activeSection === 'publishers' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Publishers Management</h3>
              <button className="admin-btn admin-btn-primary" onClick={() => setIsAddPublisherModalOpen(true)}>
                + Add Publisher
              </button>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search publishers..."
                  value={publisherSearch}
                  onChange={(e) => setPublisherSearch(e.target.value)}
                />
              </div>
              <select className="admin-select" value={publisherSort} onChange={(e) => setPublisherSort(e.target.value as any)} style={{ maxWidth: 160 }}>
                <option value="none">Sort by...</option>
                <option value="publisherId">ID</option>
                <option value="name">Name</option>
                <option value="specialization">Specialization</option>
              </select>
              <select className="admin-select" value={publisherSortDir} onChange={(e) => setPublisherSortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '6%' }}>ID</th>
                      <th style={{ width: '18%' }}>Name</th>
                      <th style={{ width: '22%' }}>Address</th>
                      <th style={{ width: '16%' }}>Website</th>
                      <th style={{ width: '14%' }}>Specialization</th>
                      <th style={{ width: '24%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedPublishers.map((publisher) => (
                      <tr key={publisher.publisherId}>
                        <td><strong>{publisher.publisherId}</strong></td>
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-product-info">
                              <h4>{publisher.name}</h4>
                            </div>
                          </div>
                        </td>
                        <td style={{ maxWidth: 200, wordWrap: 'break-word', whiteSpace: 'normal' }}>
                          {publisher.address ?? '—'}
                        </td>
                        <td style={{ maxWidth: 180, wordWrap: 'break-word', whiteSpace: 'normal' }}>
                          {publisher.website ?? '—'}
                        </td>
                        <td>
                          <span className="admin-badge admin-badge-secondary">{publisher.specialization ?? '—'}</span>
                        </td>
                        <td>
                          <div className="admin-actions">
                            <button
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => setEditPublisherData({
                                publisherId: publisher.publisherId,
                                data: {
                                  name: publisher.name,
                                  address: publisher.address ?? '',
                                  website: publisher.website ?? '',
                                  specialization: publisher.specialization ?? '',
                                },
                              })}
                            >
                              Edit
                            </button>
                            <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDeletePublisher(publisher.publisherId, publisher.name)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedPublishers.length === 0 && (
                      <tr>
                        <td colSpan={6}>
                          <div className="admin-empty">
                            <h4>No publishers found</h4>
                            <p>Add your first publisher to get started</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Manufacturers Section */}
        {activeSection === 'manufacturers' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Manufacturers Management</h3>
              <button className="admin-btn admin-btn-primary" onClick={() => setIsAddManufacturerModalOpen(true)}>
                + Add Manufacturer
              </button>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search manufacturers..."
                  value={manufacturerSearch}
                  onChange={(e) => setManufacturerSearch(e.target.value)}
                />
              </div>
              <select className="admin-select" value={manufacturerSort} onChange={(e) => setManufacturerSort(e.target.value as any)} style={{ maxWidth: 160 }}>
                <option value="none">Sort by...</option>
                <option value="taxIdNumber">Tax ID</option>
                <option value="companyName">Company Name</option>
              </select>
              <select className="admin-select" value={manufacturerSortDir} onChange={(e) => setManufacturerSortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '12%' }}>Tax ID</th>
                      <th style={{ width: '20%' }}>Company</th>
                      <th style={{ width: '22%' }}>Address</th>
                      <th style={{ width: '14%' }}>Website</th>
                      <th style={{ width: '12%' }}>Phone</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedManufacturers.map((manufacturer) => (
                      <tr key={manufacturer.taxIdNumber}>
                        <td><strong>{manufacturer.taxIdNumber}</strong></td>
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-product-info">
                              <h4>{manufacturer.companyName}</h4>
                            </div>
                          </div>
                        </td>
                        <td style={{ maxWidth: 200, wordWrap: 'break-word', whiteSpace: 'normal' }}>
                          {manufacturer.address ?? '—'}
                        </td>
                        <td style={{ maxWidth: 150, wordWrap: 'break-word', whiteSpace: 'normal' }}>
                          {manufacturer.website ?? '—'}
                        </td>
                        <td>{manufacturer.phoneNo ?? '—'}</td>
                        <td>
                          <div className="admin-actions">
                            <button
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => setEditManufacturerData({
                                taxIdNumber: manufacturer.taxIdNumber,
                                data: {
                                  taxIdNumber: manufacturer.taxIdNumber,
                                  companyName: manufacturer.companyName,
                                  address: manufacturer.address ?? '',
                                  website: manufacturer.website ?? '',
                                  phoneNo: manufacturer.phoneNo ?? '',
                                },
                              })}
                            >
                              Edit
                            </button>
                            <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDeleteManufacturer(manufacturer.taxIdNumber, manufacturer.companyName)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedManufacturers.length === 0 && (
                      <tr>
                        <td colSpan={6}>
                          <div className="admin-empty">
                            <h4>No manufacturers found</h4>
                            <p>Add your first manufacturer to get started</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Vouchers Section */}
        {activeSection === 'vouchers' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Vouchers Management</h3>
              <button className="admin-btn admin-btn-primary" onClick={() => setIsAddVoucherModalOpen(true)}>
                + Add Voucher
              </button>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search vouchers..."
                  value={voucherSearch}
                  onChange={(e) => setVoucherSearch(e.target.value)}
                />
              </div>
              <select className="admin-select" value={voucherStatusFilter} onChange={(e) => setVoucherStatusFilter(e.target.value as any)} style={{ maxWidth: 130 }}>
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="expired">Expired</option>
              </select>
              <select className="admin-select" value={voucherSort} onChange={(e) => setVoucherSort(e.target.value as any)} style={{ maxWidth: 160 }}>
                <option value="none">Sort by...</option>
                <option value="voucherId">Voucher ID</option>
                <option value="code">Code</option>
                <option value="discountPercentage">Discount %</option>
                <option value="expirationDate">Expiration</option>
              </select>
              <select className="admin-select" value={voucherSortDir} onChange={(e) => setVoucherSortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '8%' }}>ID</th>
                      <th style={{ width: '20%' }}>Code</th>
                      <th style={{ width: '15%' }}>Discount</th>
                      <th style={{ width: '17%' }}>Date Issued</th>
                      <th style={{ width: '17%' }}>Expiration</th>
                      <th style={{ width: '10%' }}>Status</th>
                      <th style={{ width: '13%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedVouchers.map((voucher: any) => (
                      <tr key={voucher.voucherId}>
                        <td><strong>{voucher.voucherId}</strong></td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#7c3aed' }}>
                            {voucher.code}
                          </span>
                        </td>
                        <td>
                          <span className="admin-badge" style={{ background: '#dcfce7', color: '#166534' }}>
                            {voucher.discountPercentage}% OFF
                          </span>
                        </td>
                        <td>{voucher.dateIssued || '—'}</td>
                        <td>{voucher.expirationDate || 'No expiry'}</td>
                        <td>
                          <span className={`admin-badge ${
                            voucher.status === 'active' ? 'admin-badge-success' : 
                            voucher.status === 'pending' ? 'admin-badge-warning' : 
                            'admin-badge-danger'
                          }`}>
                            {voucher.status === 'active' ? '✓ Active' : 
                             voucher.status === 'pending' ? '⏳ Pending' : 
                             '✗ Expired'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-actions">
                            <button
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => setEditVoucherData({
                                voucherId: voucher.voucherId,
                                data: {
                                  code: voucher.code,
                                  expirationDate: voucher.expirationDate || '',
                                  discountPercentage: voucher.discountPercentage,
                                  dateIssued: voucher.dateIssued || '',
                                }
                              })}
                            >
                              Edit
                            </button>
                            <button
                              className="admin-btn admin-btn-sm"
                              style={{ background: '#dbeafe', color: '#1d4ed8' }}
                              onClick={() => handleOpenVoucherAssignment(voucher.voucherId, voucher.code)}
                            >
                              Assign
                            </button>
                            <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDeleteVoucher(voucher.voucherId, voucher.code)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedVouchers.length === 0 && (
                      <tr>
                        <td colSpan={7}>
                          <div className="admin-empty">
                            <h4>No vouchers found</h4>
                            <p>Add your first voucher to get started</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Staff Section */}
        {activeSection === 'staff' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Staff Management</h3>
              <button className="admin-btn admin-btn-primary" onClick={() => setIsAddStaffModalOpen(true)}>
                + Add Staff
              </button>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search staff..."
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                />
              </div>
              <select className="admin-select" value={staffRoleFilter} onChange={(e) => setStaffRoleFilter(e.target.value as any)} style={{ maxWidth: 130 }}>
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="staff">Staff</option>
              </select>
              <select className="admin-select" value={staffSort} onChange={(e) => setStaffSort(e.target.value as any)} style={{ maxWidth: 150 }}>
                <option value="none">Sort by...</option>
                <option value="staffId">Staff ID</option>
                <option value="fullName">Full Name</option>
                <option value="role">Role</option>
                <option value="salary">Salary</option>
              </select>
              <select className="admin-select" value={staffSortDir} onChange={(e) => setStaffSortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '12%' }}>Staff ID</th>
                      <th style={{ width: '20%' }}>Full Name</th>
                      <th style={{ width: '15%' }}>Username</th>
                      <th style={{ width: '18%' }}>Email</th>
                      <th style={{ width: '10%' }}>Role</th>
                      <th style={{ width: '12%' }}>Salary</th>
                      <th style={{ width: '13%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedStaff.map((staff: any) => (
                      <tr key={staff.staffId} style={staffProfile?.staffId === staff.staffId ? { background: '#fef3c7' } : undefined}>
                        <td><strong>{staff.staffId}</strong></td>
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-product-info">
                              <h4>{staff.fullName}</h4>
                              {staffProfile?.staffId === staff.staffId && (
                                <span style={{ fontSize: 11, color: '#d97706' }}>👤 You</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>{staff.username}</td>
                        <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {staff.email || '—'}
                        </td>
                        <td>
                          <span className={`admin-badge ${
                            staff.role === 'admin' ? 'admin-badge-danger' : 
                            staff.role === 'manager' ? 'admin-badge-warning' : 
                            'admin-badge-secondary'
                          }`}>
                            {staff.role}
                          </span>
                        </td>
                        <td><strong>{formatCurrency(staff.salary)}</strong></td>
                        <td>
                          <div className="admin-actions">
                            <button
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => setEditStaffData({
                                staffId: staff.staffId,
                                data: {
                                  staffId: staff.staffId,
                                  fullName: staff.fullName,
                                  username: staff.username,
                                  email: staff.email,
                                  password: '',
                                  role: staff.role,
                                  salary: staff.salary,
                                }
                              })}
                            >
                              Edit
                            </button>
                            <button 
                              className="admin-btn admin-btn-danger admin-btn-sm" 
                              onClick={() => handleDeleteStaff(staff.staffId, staff.fullName)}
                              disabled={staffProfile?.staffId === staff.staffId}
                              title={staffProfile?.staffId === staff.staffId ? 'Cannot delete yourself' : ''}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedStaff.length === 0 && (
                      <tr>
                        <td colSpan={7}>
                          <div className="admin-empty">
                            <h4>No staff members found</h4>
                            <p>Add your first staff member to get started</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <AddBookModal
        isOpen={isAddBookModalOpen}
        onClose={() => setIsAddBookModalOpen(false)}
        onSubmit={handleAddBookFromModal}
        mode="add"
      />

      <AddBookModal
        isOpen={editBookModalData !== null}
        onClose={() => setEditBookModalData(null)}
        onSubmit={handleEditBookFromModal}
        mode="edit"
        initialData={editBookModalData ? {
          name: editBookModalData.name,
          description: editBookModalData.description,
          price: editBookModalData.price,
          stockQuantity: editBookModalData.stockQuantity,
          manufacturerId: editBookModalData.manufacturerId,
          manufacturerName: editBookModalData.manufacturerName,
          isbn: editBookModalData.isbn,
          publicationDate: editBookModalData.publicationDate,
          publisherId: editBookModalData.publisherId,
          publisherName: editBookModalData.publisherName,
          authorIds: editBookModalData.authorIds,
          authorNames: editBookModalData.authorNames,
          edition: editBookModalData.edition,
          categories: editBookModalData.categories,
          // Hardcopy fields
          isHardcopy: editBookModalData.isHardcopy,
          hardcopyPrintEdition: editBookModalData.hardcopyPrintEdition,
          hardcopySize: editBookModalData.hardcopySize,
          hardcopyBinding: editBookModalData.hardcopyBinding,
          // Softcopy fields
          hasSoftcopy: editBookModalData.hasSoftcopy,
          softcopyFileFormat: editBookModalData.softcopyFileFormat,
          softcopyLicenseKey: editBookModalData.softcopyLicenseKey,
        } : undefined}
      />

      <AddNonBookModal
        isOpen={isAddNonBookModalOpen}
        onClose={() => setIsAddNonBookModalOpen(false)}
        onSubmit={handleAddNonBookFromModal}
        mode="add"
      />

      <AddNonBookModal
        isOpen={editNonBookModalData !== null}
        onClose={() => setEditNonBookModalData(null)}
        onSubmit={handleEditNonBookFromModal}
        mode="edit"
        initialData={editNonBookModalData ? {
          name: editNonBookModalData.name,
          description: editNonBookModalData.description,
          price: editNonBookModalData.price,
          stockQuantity: editNonBookModalData.stockQuantity,
          manufacturerId: editNonBookModalData.manufacturerId,
          manufacturerName: editNonBookModalData.manufacturerName,
          taxIdNumber: editNonBookModalData.taxIdNumber,
          nonBookType: editNonBookModalData.nonBookType,
          nonBookMaterial: editNonBookModalData.nonBookMaterial,
          nonBookBrand: editNonBookModalData.nonBookBrand,
          categories: editNonBookModalData.categories,
        } : undefined}
      />

      {/* Entity Modals */}
      <AuthorModal
        isOpen={isAddAuthorModalOpen}
        onClose={() => setIsAddAuthorModalOpen(false)}
        onSubmit={handleAddAuthor}
        mode="add"
      />
      <AuthorModal
        isOpen={editAuthorData !== null}
        onClose={() => setEditAuthorData(null)}
        onSubmit={handleEditAuthor}
        mode="edit"
        initialData={editAuthorData?.data}
      />
      <PublisherModal
        isOpen={isAddPublisherModalOpen}
        onClose={() => setIsAddPublisherModalOpen(false)}
        onSubmit={handleAddPublisher}
        mode="add"
      />
      <PublisherModal
        isOpen={editPublisherData !== null}
        onClose={() => setEditPublisherData(null)}
        onSubmit={handleEditPublisher}
        mode="edit"
        initialData={editPublisherData?.data}
      />
      <ManufacturerModal
        isOpen={isAddManufacturerModalOpen}
        onClose={() => setIsAddManufacturerModalOpen(false)}
        onSubmit={handleAddManufacturer}
        mode="add"
      />
      <ManufacturerModal
        isOpen={editManufacturerData !== null}
        onClose={() => setEditManufacturerData(null)}
        onSubmit={handleEditManufacturer}
        mode="edit"
        initialData={editManufacturerData?.data}
      />
      <VoucherModal
        isOpen={isAddVoucherModalOpen}
        onClose={() => setIsAddVoucherModalOpen(false)}
        onSubmit={handleAddVoucher}
        mode="add"
      />
      <VoucherModal
        isOpen={editVoucherData !== null}
        onClose={() => setEditVoucherData(null)}
        onSubmit={handleEditVoucher}
        mode="edit"
        initialData={editVoucherData?.data}
      />
      <VoucherAssignmentModal
        isOpen={voucherAssignmentData !== null}
        onClose={() => {
          setVoucherAssignmentData(null);
          setVoucherAssignments([]);
        }}
        voucherCode={voucherAssignmentData?.code ?? ''}
        assignments={voucherAssignments}
        customers={allCustomers}
        onAssign={handleAssignVoucher}
        onUnassign={handleUnassignVoucher}
        onRefresh={refreshVoucherAssignments}
      />
      <StaffModal
        isOpen={isAddStaffModalOpen}
        onClose={() => setIsAddStaffModalOpen(false)}
        onSubmit={handleAddStaff}
        mode="add"
      />
      <StaffModal
        isOpen={editStaffData !== null}
        onClose={() => setEditStaffData(null)}
        onSubmit={handleEditStaff}
        mode="edit"
        initialData={editStaffData?.data}
      />

      {/* Create Order Modal */}
      <CreateOrderModal
        isOpen={isCreateOrderModalOpen}
        onClose={() => setIsCreateOrderModalOpen(false)}
        onOrderCreated={() => {
          ordersState.refresh();
          dashboardState.refresh();
          showToast('Order created successfully!');
        }}
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirm?.isOpen && (
        <div className="admin-confirm-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="admin-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-confirm-icon">!</div>
            <h3 className="admin-confirm-title">{deleteConfirm.title}</h3>
            <p className="admin-confirm-message">{deleteConfirm.message}</p>
            <div className="admin-confirm-actions">
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="admin-btn admin-btn-danger-solid"
                onClick={deleteConfirm.onConfirm}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Force Delete Warning Modal */}
      {forceDeleteWarning?.isOpen && (
        <div className="admin-confirm-overlay" onClick={() => setForceDeleteWarning(null)}>
          <div className="admin-confirm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <div className="admin-confirm-icon" style={{ background: '#fee2e2', color: '#dc2626' }}>⚠</div>
            <h3 className="admin-confirm-title" style={{ color: '#dc2626' }}>
              Warning: {forceDeleteWarning.entityType === 'product' 
                ? 'Product in Orders' 
                : forceDeleteWarning.entityType === 'nonbook'
                  ? 'Non-Book in Orders'
                  : forceDeleteWarning.entityType === 'publisher' 
                    ? 'Publisher Has Books' 
                    : 'Voucher Used in Orders'}
            </h3>
            <p className="admin-confirm-message" style={{ 
              background: '#fef2f2', 
              padding: '12px 16px', 
              borderRadius: 8, 
              border: '1px solid #fecaca',
              color: '#991b1b',
              fontSize: 13,
              lineHeight: 1.5,
              textAlign: 'left'
            }}>
              Cannot delete "<strong>{forceDeleteWarning.entityName}</strong>":<br/>
              {forceDeleteWarning.warningMessage}
            </p>
            <p style={{ fontSize: 12, color: '#6b7280', marginTop: 8 }}>
              {forceDeleteWarning.entityType === 'product' 
                ? 'Deleting will remove this product from all associated orders.'
                : forceDeleteWarning.entityType === 'nonbook'
                  ? 'Deleting will remove this non-book from all associated orders.'
                  : forceDeleteWarning.entityType === 'publisher'
                    ? 'Deleting will remove this publisher and all associated books.'
                    : 'The discount has already been applied to these orders. Deleting will only remove the voucher reference.'}
            </p>
            <div className="admin-confirm-actions" style={{ marginTop: 20 }}>
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setForceDeleteWarning(null)}
              >
                Return
              </button>
              <button
                className="admin-btn admin-btn-danger-solid"
                onClick={handleForceDelete}
              >
                Delete Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrderDetail && createPortal(
        <div className="order-detail-overlay" onClick={() => setSelectedOrderDetail(null)}>
          <div className="order-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="order-detail-header">
              <h2>Order #{selectedOrderDetail.orderId}</h2>
              <button className="order-detail-close" onClick={() => setSelectedOrderDetail(null)}>×</button>
            </div>
            <div className="order-detail-body">
              {/* Order Status Section */}
              <div className="order-detail-section">
                <h3>Order Information</h3>
                <div className="order-detail-grid">
                  <div className="order-detail-item">
                    <label>Order Date</label>
                    <span>{new Date(selectedOrderDetail.orderDate).toLocaleString()}</span>
                  </div>
                  <div className="order-detail-item">
                    <label>Order Status</label>
                    <span className={`admin-badge admin-badge-${
                      selectedOrderDetail.orderStatus === 'Completed' ? 'success' :
                      selectedOrderDetail.orderStatus === 'Pending' ? 'warning' :
                      selectedOrderDetail.orderStatus === 'Cancelled' ? 'danger' : 'info'
                    }`}>
                      {selectedOrderDetail.orderStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Customer Section */}
              <div className="order-detail-section">
                <h3>Customer Details</h3>
                <div className="order-detail-grid">
                  <div className="order-detail-item">
                    <label>Name</label>
                    <span>{selectedOrderDetail.customerName}</span>
                  </div>
                  <div className="order-detail-item">
                    <label>Email</label>
                    <span>{selectedOrderDetail.customerEmail || 'N/A'}</span>
                  </div>
                  <div className="order-detail-item full-width">
                    <label>Address</label>
                    <span>{selectedOrderDetail.customerAddress || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Payment Section */}
              <div className="order-detail-section">
                <h3>Payment Information</h3>
                <div className="order-detail-grid">
                  <div className="order-detail-item">
                    <label>Payment Status</label>
                    <span className={`admin-badge admin-badge-${
                      selectedOrderDetail.paymentStatus === 'Completed' ? 'success' :
                      selectedOrderDetail.paymentStatus === 'Failed' ? 'danger' : 'warning'
                    }`}>
                      {selectedOrderDetail.paymentStatus || 'Pending'}
                    </span>
                  </div>
                  <div className="order-detail-item">
                    <label>Payment Method</label>
                    <span>{selectedOrderDetail.paymentMethod || 'N/A'}</span>
                  </div>
                  {selectedOrderDetail.paymentProvider && (
                    <div className="order-detail-item">
                      <label>Provider</label>
                      <span>{selectedOrderDetail.paymentProvider}</span>
                    </div>
                  )}
                  {selectedOrderDetail.transactionReference && (
                    <div className="order-detail-item">
                      <label>Transaction Ref</label>
                      <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{selectedOrderDetail.transactionReference}</span>
                    </div>
                  )}
                  {selectedOrderDetail.voucherCode && (
                    <div className="order-detail-item">
                      <label>Voucher Applied</label>
                      <span style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: 6,
                        background: '#dcfce7', 
                        color: '#166534', 
                        padding: '4px 10px', 
                        borderRadius: 6,
                        fontWeight: 500,
                        fontSize: 13
                      }}>
                        🎟️ {selectedOrderDetail.voucherCode}
                        {selectedOrderDetail.voucherDiscount && (
                          <span style={{ fontWeight: 600 }}>(-{selectedOrderDetail.voucherDiscount}%)</span>
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Shipping Section */}
              <div className="order-detail-section">
                <h3>Shipping Information</h3>
                <div className="order-detail-grid">
                  <div className="order-detail-item">
                    <label>Shipping Method</label>
                    <span>{selectedOrderDetail.shippingMethod || 'Standard'}</span>
                  </div>
                  <div className="order-detail-item full-width">
                    <label>Shipping Address</label>
                    <span>{selectedOrderDetail.shippingAddress || selectedOrderDetail.customerAddress || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Products Section */}
              <div className="order-detail-section">
                <h3>Products ({selectedOrderDetail.items?.length || 0} items)</h3>
                <div className="order-detail-products">
                  <table className="order-detail-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th style={{ textAlign: 'center' }}>Qty</th>
                        <th style={{ textAlign: 'right' }}>Unit Price</th>
                        <th style={{ textAlign: 'right' }}>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedOrderDetail.items || []).map((item, idx) => (
                        <tr key={idx}>
                          <td>
                            <div style={{ fontWeight: 500 }}>{item.name}</div>
                          </td>
                          <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                          <td style={{ textAlign: 'right' }}>{formatCurrency(item.price)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(item.price * item.quantity)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={3} style={{ textAlign: 'right', fontWeight: 600 }}>Total:</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, fontSize: 16, color: 'var(--admin-primary)' }}>
                          {formatCurrency(selectedOrderDetail.total)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
            <div className="order-detail-footer">
              <button className="admin-btn admin-btn-secondary" onClick={() => setSelectedOrderDetail(null)}>
                Close
              </button>
            </div>
          </div>
          <style>{`
            .order-detail-overlay {
              position: fixed;
              inset: 0;
              background: rgba(15, 23, 42, 0.6);
              backdrop-filter: blur(4px);
              display: flex;
              align-items: center;
              justify-content: center;
              z-index: 2000;
              padding: 20px;
            }
            .order-detail-modal {
              background: #fff;
              border-radius: 16px;
              width: 100%;
              max-width: 700px;
              max-height: calc(100vh - 40px);
              display: flex;
              flex-direction: column;
              box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            }
            .order-detail-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 20px 24px;
              border-bottom: 1px solid var(--admin-border);
            }
            .order-detail-header h2 {
              margin: 0;
              font-size: 20px;
              font-weight: 600;
              color: var(--admin-text-primary);
            }
            .order-detail-close {
              background: none;
              border: none;
              font-size: 28px;
              color: #64748b;
              cursor: pointer;
              line-height: 1;
              padding: 0;
              width: 32px;
              height: 32px;
              display: flex;
              align-items: center;
              justify-content: center;
              border-radius: 8px;
              transition: background 0.2s;
            }
            .order-detail-close:hover {
              background: #f1f5f9;
              color: #0f172a;
            }
            .order-detail-body {
              flex: 1;
              overflow-y: auto;
              padding: 24px;
            }
            .order-detail-section {
              margin-bottom: 24px;
            }
            .order-detail-section:last-child {
              margin-bottom: 0;
            }
            .order-detail-section h3 {
              margin: 0 0 12px 0;
              font-size: 14px;
              font-weight: 600;
              color: var(--admin-text-primary);
              text-transform: uppercase;
              letter-spacing: 0.5px;
              padding-bottom: 8px;
              border-bottom: 1px solid var(--admin-border);
            }
            .order-detail-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 16px;
            }
            .order-detail-item {
              display: flex;
              flex-direction: column;
              gap: 4px;
            }
            .order-detail-item.full-width {
              grid-column: 1 / -1;
            }
            .order-detail-item label {
              font-size: 12px;
              font-weight: 500;
              color: var(--admin-text-secondary);
              text-transform: uppercase;
              letter-spacing: 0.3px;
            }
            .order-detail-item span {
              font-size: 14px;
              color: var(--admin-text-primary);
            }
            .order-detail-products {
              background: #f8fafc;
              border-radius: 8px;
              overflow: hidden;
            }
            .order-detail-table {
              width: 100%;
              border-collapse: collapse;
            }
            .order-detail-table th {
              background: #f1f5f9;
              padding: 10px 12px;
              font-size: 11px;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 0.3px;
              color: var(--admin-text-secondary);
              text-align: left;
            }
            .order-detail-table td {
              padding: 12px;
              border-bottom: 1px solid #e2e8f0;
            }
            .order-detail-table tbody tr:last-child td {
              border-bottom: none;
            }
            .order-detail-table tfoot td {
              padding: 12px;
              background: #f1f5f9;
              border-top: 2px solid #e2e8f0;
            }
            .order-detail-footer {
              display: flex;
              justify-content: flex-end;
              gap: 12px;
              padding: 16px 24px;
              border-top: 1px solid var(--admin-border);
              background: #f8fafc;
              border-radius: 0 0 16px 16px;
            }
            .order-id-link {
              display: inline-block;
              color: var(--admin-primary);
              background: #e0f2fe;
              padding: 4px 10px;
              border-radius: 6px;
              cursor: pointer;
              text-decoration: none;
              font-weight: 600;
              transition: all 0.15s ease;
            }
            .order-id-link:hover {
              background: var(--admin-primary);
              color: #fff;
            }
          `}</style>
        </div>,
        document.body
      )}
    </div>
  );
};

export default AdminDashboardPage;
