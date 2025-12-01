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
  HardcopyModal,
  SoftcopyModal,
  type AuthorFormData,
  type PublisherFormData,
  type ManufacturerFormData,
  type HardcopyFormData,
  type SoftcopyFormData,
} from '../components/admin/EntityModals';
import '../styles/admin.css';

type Section = 'overview' | 'books' | 'nonbooks' | 'orders' | 'authors' | 'publishers' | 'manufacturers' | 'hardcopies' | 'softcopies';

// Navigation items
const navItems: { key: Section; label: string }[] = [
  { key: 'overview', label: 'Dashboard' },
  { key: 'books', label: 'Books' },
  { key: 'nonbooks', label: 'Non-Books' },
  { key: 'orders', label: 'Orders' },
  { key: 'authors', label: 'Authors' },
  { key: 'publishers', label: 'Publishers' },
  { key: 'manufacturers', label: 'Manufacturers' },
  { key: 'hardcopies', label: 'Hardcopies' },
  { key: 'softcopies', label: 'Softcopies' },
];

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
  const [editHardcopyData, setEditHardcopyData] = useState<{ productId: number; productName: string; data: HardcopyFormData } | null>(null);
  const [editSoftcopyData, setEditSoftcopyData] = useState<{ productId: number; productName: string; data: SoftcopyFormData } | null>(null);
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

  const [hardcopySearch, setHardcopySearch] = useState('');
  const [hardcopySort, setHardcopySort] = useState<'none' | 'productId' | 'productName' | 'printEdition' | 'bindingType'>('none');
  const [hardcopySortDir, setHardcopySortDir] = useState<'asc' | 'desc'>('asc');

  const [softcopySearch, setSoftcopySearch] = useState('');
  const [softcopySort, setSoftcopySort] = useState<'none' | 'productId' | 'productName' | 'fileFormat'>('none');
  const [softcopySortDir, setSoftcopySortDir] = useState<'asc' | 'desc'>('asc');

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

  // Hardcopies - filtered and sorted by backend
  const hardcopiesState = useAsyncData(
    () => apiClient.queryHardcopies({
      search: hardcopySearch || undefined,
      sortBy: hardcopySort,
      sortDir: hardcopySortDir,
    }),
    [hardcopySearch, hardcopySort, hardcopySortDir]
  );

  // Softcopies - filtered and sorted by backend
  const softcopiesState = useAsyncData(
    () => apiClient.querySoftcopies({
      search: softcopySearch || undefined,
      sortBy: softcopySort,
      sortDir: softcopySortDir,
    }),
    [softcopySearch, softcopySort, softcopySortDir]
  );

  // =============================================================================
  // DATA - Already filtered/sorted from backend, just use directly
  // =============================================================================
  const sortedBooks = bookProductsState.data ?? [];
  const sortedNonBooks = nonBookProductsState.data ?? [];
  const sortedAuthors = authorsState.data ?? [];
  const sortedPublishers = publishersState.data ?? [];
  const sortedManufacturers = manufacturersState.data ?? [];
  const sortedHardcopies = hardcopiesState.data ?? [];
  const sortedSoftcopies = softcopiesState.data ?? [];
  const sortedOrders = ordersState.data ?? [];

  const dashboardLoading = dashboardState.loading && !dashboardState.data;
  const kpis = dashboardState.data?.kpis ?? { revenue: 0, uniqueCustomers: 0, totalBooks: 0, totalOrders: 0 };
  const monthlyRevenue = dashboardState.data?.monthlyRevenue ?? [];
  const topSellers = dashboardState.data?.topSellers ?? [];
  const maxMonthlyRevenue = monthlyRevenue.length ? Math.max(...monthlyRevenue.map((point) => point.revenue)) : 1;

  const show = (section: Section, node: ReactNode) => (activeSection === section ? node : null);

  const handleAddBookFromModal = async (formData: any): Promise<boolean> => {
    if (!staffProfile) return false;
    
    // Validate required fields
    if (!formData.manufacturerId) {
      showToast('Manufacturer is required for books');
      return false;
    }
    if (!formData.isbn) {
      showToast('ISBN is required for books');
      return false;
    }
    if (!formData.authorIds || formData.authorIds.length === 0) {
      showToast('At least one author is required for books');
      return false;
    }
    if (!formData.isHardcopy && !formData.hasSoftcopy) {
      showToast('At least one format (Hardcopy or Softcopy) is required for books');
      return false;
    }
    if (!formData.categories || formData.categories.length === 0) {
      showToast('At least one category is required for books');
      return false;
    }
    // Validate hardcopy fields if enabled
    if (formData.isHardcopy) {
      if (!formData.hardcopyPrintEdition) {
        showToast('Print Edition is required for Hardcopy format');
        return false;
      }
      if (!formData.hardcopySize) {
        showToast('Size is required for Hardcopy format');
        return false;
      }
      if (!formData.hardcopyBinding) {
        showToast('Binding Type is required for Hardcopy format');
        return false;
      }
    }
    // Validate softcopy fields if enabled
    if (formData.hasSoftcopy) {
      if (!formData.softcopyFileFormat) {
        showToast('File Format is required for Softcopy format');
        return false;
      }
      if (!formData.softcopyLicenseKey) {
        showToast('License Key is required for Softcopy format');
        return false;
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
      const message = error instanceof Error ? error.message : 'Could not create book (possibly duplicate name).';
      showToast(message);
      return false;
    }
  };

  const handleEditBookFromModal = async (formData: any): Promise<boolean> => {
    if (!staffProfile || !editBookModalData) return false;
    
    // Validate required fields
    if (!formData.manufacturerId) {
      showToast('Manufacturer is required for books');
      return false;
    }
    if (!formData.isbn) {
      showToast('ISBN is required for books');
      return false;
    }
    if (!formData.authorIds || formData.authorIds.length === 0) {
      showToast('At least one author is required for books');
      return false;
    }
    if (!formData.isHardcopy && !formData.hasSoftcopy) {
      showToast('At least one format (Hardcopy or Softcopy) is required for books');
      return false;
    }
    if (!formData.categories || formData.categories.length === 0) {
      showToast('At least one category is required for books');
      return false;
    }
    // Validate hardcopy fields if enabled
    if (formData.isHardcopy) {
      if (!formData.hardcopyPrintEdition) {
        showToast('Print Edition is required for Hardcopy format');
        return false;
      }
      if (!formData.hardcopySize) {
        showToast('Size is required for Hardcopy format');
        return false;
      }
      if (!formData.hardcopyBinding) {
        showToast('Binding Type is required for Hardcopy format');
        return false;
      }
    }
    // Validate softcopy fields if enabled
    if (formData.hasSoftcopy) {
      if (!formData.softcopyFileFormat) {
        showToast('File Format is required for Softcopy format');
        return false;
      }
      if (!formData.softcopyLicenseKey) {
        showToast('License Key is required for Softcopy format');
        return false;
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
      const message = error instanceof Error ? error.message : 'Could not update book.';
      showToast(message);
      return false;
    }
  };

  const handleUpdateBook = async (product: AdminProduct) => {
    if (!staffProfile) return;
    // Open edit modal with product data
    setEditBookModalData({
      productId: product.productId,
      name: product.name,
      description: '', // Will be fetched from product detail if needed
      price: product.price,
      stockQuantity: product.stockQuantity,
      manufacturerId: product.manufacturer ?? null,
      manufacturerName: product.manufacturer ?? '',
      isbn: '', // These fields need to be fetched from product detail
      publicationDate: '',
      publisherId: null,
      publisherName: product.publisher ?? '',
      authorIds: [],
      authorNames: product.authors ?? [],
      edition: '',
      categories: product.categories ?? [],
    });
  };

  const handleDeleteBook = async (productId: number, productName: string) => {
    if (!staffProfile) return;
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Book',
      message: `Are you sure you want to delete "${productName}"? This action cannot be undone.`,
      onConfirm: async () => {
        await apiClient.deleteAdminProduct(productId);
        await bookProductsState.refresh();
        showToast('Book deleted successfully');
        setDeleteConfirm(null);
      },
    });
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
      manufacturerId: product.manufacturer ?? null,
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
        await apiClient.deleteAdminProduct(productId);
        await nonBookProductsState.refresh();
        showToast('Non-book deleted successfully');
        setDeleteConfirm(null);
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
          showToast('Failed to delete author');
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
      message: `Are you sure you want to delete "${publisherName}"? This may affect associated books.`,
      onConfirm: async () => {
        try {
          await apiClient.deletePublisher(publisherId);
          await publishersState.refresh();
          showToast('Publisher deleted successfully');
        } catch (error) {
          showToast('Failed to delete publisher');
        }
        setDeleteConfirm(null);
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

  const handleDeleteHardcopy = async (productId: number, productName: string) => {
    if (!staffProfile) return;
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Hardcopy',
      message: `Are you sure you want to delete the hardcopy entry for "${productName}"?`,
      onConfirm: async () => {
        try {
          await apiClient.deleteHardcopy(productId);
          await hardcopiesState.refresh();
          showToast('Hardcopy deleted successfully');
        } catch (error) {
          showToast('Failed to delete hardcopy');
        }
        setDeleteConfirm(null);
      },
    });
  };

  const handleDeleteSoftcopy = async (productId: number, productName: string) => {
    if (!staffProfile) return;
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Softcopy',
      message: `Are you sure you want to delete the softcopy entry for "${productName}"?`,
      onConfirm: async () => {
        try {
          await apiClient.deleteSoftcopy(productId);
          await softcopiesState.refresh();
          showToast('Softcopy deleted successfully');
        } catch (error) {
          showToast('Failed to delete softcopy');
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

  const handleEditHardcopy = async (data: HardcopyFormData): Promise<boolean> => {
    if (!editHardcopyData) return false;
    try {
      await apiClient.updateHardcopy(editHardcopyData.productId, {
        printEdition: data.printEdition || undefined,
        size: data.size || undefined,
        bindingType: data.bindingType || undefined,
      });
      await hardcopiesState.refresh();
      showToast('Hardcopy updated successfully');
      return true;
    } catch (error) {
      showToast('Failed to update hardcopy');
      return false;
    }
  };

  const handleEditSoftcopy = async (data: SoftcopyFormData): Promise<boolean> => {
    if (!editSoftcopyData) return false;
    try {
      await apiClient.updateSoftcopy(editSoftcopyData.productId, {
        fileFormat: data.fileFormat || undefined,
        licenseKey: data.licenseKey || undefined,
      });
      await softcopiesState.refresh();
      showToast('Softcopy updated successfully');
      return true;
    } catch (error) {
      showToast('Failed to update softcopy');
      return false;
    }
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
        <div className="admin-toast">
          <span style={{ fontSize: 18 }}>✓</span>
          <span style={{ fontWeight: 600 }}>{toastMessage}</span>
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
                    <div className="admin-stat-label">Total Books</div>
                    <div className="admin-stat-value">{dashboardLoading ? '...' : kpis.totalBooks}</div>
                  </div>
                </div>
                <div className="admin-stat-trend up">In catalog</div>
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
                      <th style={{ width: '25%' }}>Product</th>
                      <th style={{ width: '15%' }}>Publisher</th>
                      <th style={{ width: '12%' }}>Price</th>
                      <th style={{ width: '10%' }}>Stock</th>
                      <th style={{ width: '10%' }}>Sold</th>
                      <th style={{ width: '15%' }}>Categories</th>
                      <th style={{ width: '13%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedBooks.map((product) => (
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
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {product.categories?.slice(0, 2).map((cat) => (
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
                    ))}
                    {sortedBooks.length === 0 && (
                      <tr>
                        <td colSpan={7}>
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
                      <th style={{ width: '8%' }}>ID</th>
                      <th style={{ width: '10%' }}>Date</th>
                      <th style={{ width: '22%' }}>Customer</th>
                      <th style={{ width: '12%' }}>Total</th>
                      <th style={{ width: '12%' }}>Status</th>
                      <th style={{ width: '12%' }}>Payment</th>
                      <th style={{ width: '24%' }}>Update Status</th>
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
                      </tr>
                    ))}
                    {sortedOrders.length === 0 && (
                      <tr>
                        <td colSpan={7}>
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
                        <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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

        {/* Hardcopies Section */}
        {activeSection === 'hardcopies' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Hardcopies Management</h3>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search hardcopies..."
                  value={hardcopySearch}
                  onChange={(e) => setHardcopySearch(e.target.value)}
                />
              </div>
              <select className="admin-select" value={hardcopySort} onChange={(e) => setHardcopySort(e.target.value as any)} style={{ maxWidth: 160 }}>
                <option value="none">Sort by...</option>
                <option value="productId">Product ID</option>
                <option value="productName">Product Name</option>
                <option value="printEdition">Print Edition</option>
                <option value="bindingType">Binding Type</option>
              </select>
              <select className="admin-select" value={hardcopySortDir} onChange={(e) => setHardcopySortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '10%' }}>ID</th>
                      <th style={{ width: '28%' }}>Product</th>
                      <th style={{ width: '14%' }}>Edition</th>
                      <th style={{ width: '14%' }}>Size</th>
                      <th style={{ width: '14%' }}>Binding</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedHardcopies.map((hardcopy) => (
                      <tr key={hardcopy.productId}>
                        <td><strong>{hardcopy.productId}</strong></td>
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-product-info">
                              <h4>{hardcopy.productName ?? '—'}</h4>
                            </div>
                          </div>
                        </td>
                        <td>{hardcopy.printEdition ?? '—'}</td>
                        <td>{hardcopy.size ?? '—'}</td>
                        <td>
                          <span className="admin-badge admin-badge-secondary">{hardcopy.bindingType ?? '—'}</span>
                        </td>
                        <td>
                          <div className="admin-actions">
                            <button
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => setEditHardcopyData({
                                productId: hardcopy.productId,
                                productName: hardcopy.productName ?? '',
                                data: {
                                  printEdition: hardcopy.printEdition ?? '',
                                  size: hardcopy.size ?? '',
                                  bindingType: hardcopy.bindingType ?? '',
                                },
                              })}
                            >
                              Edit
                            </button>
                            <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDeleteHardcopy(hardcopy.productId, hardcopy.productName)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedHardcopies.length === 0 && (
                      <tr>
                        <td colSpan={6}>
                          <div className="admin-empty">
                            <h4>No hardcopies found</h4>
                            <p>Hardcopy details will appear here</p>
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

        {/* Softcopies Section */}
        {activeSection === 'softcopies' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Softcopies Management</h3>
            </div>
            <div className="admin-filters">
              <div className="admin-search-box">
                <input
                  className="admin-input"
                  placeholder="Search softcopies..."
                  value={softcopySearch}
                  onChange={(e) => setSoftcopySearch(e.target.value)}
                />
              </div>
              <select className="admin-select" value={softcopySort} onChange={(e) => setSoftcopySort(e.target.value as any)} style={{ maxWidth: 160 }}>
                <option value="none">Sort by...</option>
                <option value="productId">Product ID</option>
                <option value="productName">Product Name</option>
                <option value="fileFormat">File Format</option>
              </select>
              <select className="admin-select" value={softcopySortDir} onChange={(e) => setSoftcopySortDir(e.target.value as any)} style={{ maxWidth: 100 }}>
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>
            <div className="admin-card-body" style={{ padding: 0 }}>
              <div className="admin-table-container" style={{ maxHeight: 520 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '10%' }}>ID</th>
                      <th style={{ width: '32%' }}>Product</th>
                      <th style={{ width: '14%' }}>Format</th>
                      <th style={{ width: '24%' }}>License Key</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedSoftcopies.map((softcopy) => (
                      <tr key={softcopy.productId}>
                        <td><strong>{softcopy.productId}</strong></td>
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-product-info">
                              <h4>{softcopy.productName ?? '—'}</h4>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="admin-badge admin-badge-info">{softcopy.fileFormat ?? '—'}</span>
                        </td>
                        <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {softcopy.licenseKey ?? '—'}
                        </td>
                        <td>
                          <div className="admin-actions">
                            <button
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => setEditSoftcopyData({
                                productId: softcopy.productId,
                                productName: softcopy.productName ?? '',
                                data: {
                                  fileFormat: softcopy.fileFormat ?? '',
                                  licenseKey: softcopy.licenseKey ?? '',
                                },
                              })}
                            >
                              Edit
                            </button>
                            <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDeleteSoftcopy(softcopy.productId, softcopy.productName)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedSoftcopies.length === 0 && (
                      <tr>
                        <td colSpan={5}>
                          <div className="admin-empty">
                            <h4>No softcopies found</h4>
                            <p>Softcopy details will appear here</p>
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
      <HardcopyModal
        isOpen={editHardcopyData !== null}
        onClose={() => setEditHardcopyData(null)}
        onSubmit={handleEditHardcopy}
        initialData={editHardcopyData?.data}
        productName={editHardcopyData?.productName}
      />
      <SoftcopyModal
        isOpen={editSoftcopyData !== null}
        onClose={() => setEditSoftcopyData(null)}
        onSubmit={handleEditSoftcopy}
        initialData={editSoftcopyData?.data}
        productName={editSoftcopyData?.productName}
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
                    <span>{selectedOrderDetail.paymentProvider || 'N/A'}</span>
                  </div>
                  {selectedOrderDetail.paymentBank && (
                    <div className="order-detail-item">
                      <label>Provider</label>
                      <span>{selectedOrderDetail.paymentBank}</span>
                    </div>
                  )}
                  {selectedOrderDetail.transactionReference && (
                    <div className="order-detail-item">
                      <label>Transaction Ref</label>
                      <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{selectedOrderDetail.transactionReference}</span>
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
