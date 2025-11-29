import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/ApiClient';
import { formatCurrency } from '../utils/format';
import type { AdminDashboardSummary, AdminProduct, AdminOrderSummary, AuthorItem, PublisherItem, ManufacturerItem, HardcopyItem, SoftcopyItem } from '../types';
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

type Section = 'overview' | 'books' | 'nonbooks' | 'orders' | 'authors' | 'publishers' | 'manufacturers' | 'hardcopies' | 'softcopies';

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

  const bookProductsState = useAsyncData(() => apiClient.getAdminBooks(), []);
  const nonBookProductsState = useAsyncData(() => apiClient.getAdminNonBooks(), []);
  const ordersState = useAsyncData(() => apiClient.getAdminOrders(), []);
  const dashboardState = useAsyncData<AdminDashboardSummary | null>(
    () => apiClient.getAdminDashboardSummary(),
    [],
  );

  // New entity data fetching
  const authorsState = useAsyncData<AuthorItem[]>(() => apiClient.getAuthors(), []);
  const publishersState = useAsyncData<PublisherItem[]>(() => apiClient.getPublishers(), []);
  const manufacturersState = useAsyncData<ManufacturerItem[]>(() => apiClient.getManufacturers(), []);
  const hardcopiesState = useAsyncData<HardcopyItem[]>(() => apiClient.getHardcopies(), []);
  const softcopiesState = useAsyncData<SoftcopyItem[]>(() => apiClient.getSoftcopies(), []);

  const bookProducts = useMemo(() => bookProductsState.data ?? [], [bookProductsState.data]);
  const nonBookProducts = useMemo(() => nonBookProductsState.data ?? [], [nonBookProductsState.data]);
  const authors = useMemo(() => authorsState.data ?? [], [authorsState.data]);
  const publishers = useMemo(() => publishersState.data ?? [], [publishersState.data]);
  const manufacturers = useMemo(() => manufacturersState.data ?? [], [manufacturersState.data]);
  const hardcopies = useMemo(() => hardcopiesState.data ?? [], [hardcopiesState.data]);
  const softcopies = useMemo(() => softcopiesState.data ?? [], [softcopiesState.data]);
  const orders = useMemo(() => ordersState.data ?? [], [ordersState.data]);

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

  // Authors filtering and sorting
  const filteredAuthors = useMemo(
    () => authors.filter((item) => item.fullName.toLowerCase().includes(authorSearch.toLowerCase())),
    [authors, authorSearch],
  );
  const sortedAuthors = useMemo(() => {
    if (authorSort === 'none') return filteredAuthors;
    const next = [...filteredAuthors];
    next.sort((a, b) => {
      const dir = authorSortDir === 'asc' ? 1 : -1;
      if (authorSort === 'authorId') return dir * (a.authorId - b.authorId);
      if (authorSort === 'fullName') return dir * a.fullName.localeCompare(b.fullName);
      return dir * (a.genre ?? '').localeCompare(b.genre ?? '');
    });
    return next;
  }, [filteredAuthors, authorSort, authorSortDir]);

  // Publishers filtering and sorting
  const filteredPublishers = useMemo(
    () => publishers.filter((item) => item.name.toLowerCase().includes(publisherSearch.toLowerCase())),
    [publishers, publisherSearch],
  );
  const sortedPublishers = useMemo(() => {
    if (publisherSort === 'none') return filteredPublishers;
    const next = [...filteredPublishers];
    next.sort((a, b) => {
      const dir = publisherSortDir === 'asc' ? 1 : -1;
      if (publisherSort === 'publisherId') return dir * (a.publisherId - b.publisherId);
      if (publisherSort === 'name') return dir * a.name.localeCompare(b.name);
      return dir * (a.specialization ?? '').localeCompare(b.specialization ?? '');
    });
    return next;
  }, [filteredPublishers, publisherSort, publisherSortDir]);

  // Manufacturers filtering and sorting
  const filteredManufacturers = useMemo(
    () => manufacturers.filter((item) => item.companyName.toLowerCase().includes(manufacturerSearch.toLowerCase())),
    [manufacturers, manufacturerSearch],
  );
  const sortedManufacturers = useMemo(() => {
    if (manufacturerSort === 'none') return filteredManufacturers;
    const next = [...filteredManufacturers];
    next.sort((a, b) => {
      const dir = manufacturerSortDir === 'asc' ? 1 : -1;
      if (manufacturerSort === 'taxIdNumber') return dir * a.taxIdNumber.localeCompare(b.taxIdNumber);
      return dir * a.companyName.localeCompare(b.companyName);
    });
    return next;
  }, [filteredManufacturers, manufacturerSort, manufacturerSortDir]);

  // Hardcopies filtering and sorting
  const filteredHardcopies = useMemo(
    () => hardcopies.filter((item) => item.productName.toLowerCase().includes(hardcopySearch.toLowerCase())),
    [hardcopies, hardcopySearch],
  );
  const sortedHardcopies = useMemo(() => {
    if (hardcopySort === 'none') return filteredHardcopies;
    const next = [...filteredHardcopies];
    next.sort((a, b) => {
      const dir = hardcopySortDir === 'asc' ? 1 : -1;
      if (hardcopySort === 'productId') return dir * (a.productId - b.productId);
      if (hardcopySort === 'productName') return dir * a.productName.localeCompare(b.productName);
      if (hardcopySort === 'printEdition') return dir * (a.printEdition ?? '').localeCompare(b.printEdition ?? '');
      return dir * (a.bindingType ?? '').localeCompare(b.bindingType ?? '');
    });
    return next;
  }, [filteredHardcopies, hardcopySort, hardcopySortDir]);

  // Softcopies filtering and sorting
  const filteredSoftcopies = useMemo(
    () => softcopies.filter((item) => item.productName.toLowerCase().includes(softcopySearch.toLowerCase())),
    [softcopies, softcopySearch],
  );
  const sortedSoftcopies = useMemo(() => {
    if (softcopySort === 'none') return filteredSoftcopies;
    const next = [...filteredSoftcopies];
    next.sort((a, b) => {
      const dir = softcopySortDir === 'asc' ? 1 : -1;
      if (softcopySort === 'productId') return dir * (a.productId - b.productId);
      if (softcopySort === 'productName') return dir * a.productName.localeCompare(b.productName);
      return dir * a.fileFormat.localeCompare(b.fileFormat);
    });
    return next;
  }, [filteredSoftcopies, softcopySort, softcopySortDir]);

  // Orders filtering and sorting
  const filteredOrders = useMemo(
    () => orders.filter((order) => {
      const matchesSearch =
        order.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
        order.orderId.toString().includes(orderSearch) ||
        (order.customerEmail ?? '').toLowerCase().includes(orderSearch.toLowerCase());
      const matchesStatus = orderStatusFilter === 'all' || order.orderStatus === orderStatusFilter;
      return matchesSearch && matchesStatus;
    }),
    [orders, orderSearch, orderStatusFilter],
  );
  const sortedOrders = useMemo(() => {
    if (orderSort === 'none') return filteredOrders;
    const next = [...filteredOrders];
    next.sort((a, b) => {
      const dir = orderSortDir === 'asc' ? 1 : -1;
      if (orderSort === 'orderId') return dir * (a.orderId - b.orderId);
      if (orderSort === 'orderDate') return dir * (new Date(a.orderDate).getTime() - new Date(b.orderDate).getTime());
      if (orderSort === 'total') return dir * (a.total - b.total);
      return dir * a.customerName.localeCompare(b.customerName);
    });
    return next;
  }, [filteredOrders, orderSort, orderSortDir]);

  const dashboardLoading = dashboardState.loading && !dashboardState.data;
  const kpis = dashboardState.data?.kpis ?? { revenue: 0, uniqueCustomers: 0, totalBooks: 0, totalOrders: 0 };
  const monthlyRevenue = dashboardState.data?.monthlyRevenue ?? [];
  const topSellers = dashboardState.data?.topSellers ?? [];
  const maxMonthlyRevenue = monthlyRevenue.length ? Math.max(...monthlyRevenue.map((point) => point.revenue)) : 1;

  const show = (section: Section, node: ReactNode) => (activeSection === section ? node : null);

  const handleAddBookFromModal = async (formData: any): Promise<boolean> => {
    if (!staffProfile) return false;
    try {
      await apiClient.createAdminProduct({
        name: formData.name,
        description: formData.description || 'Created via admin panel',
        price: formData.price,
        stockQuantity: formData.stockQuantity,
        taxIdNumber: formData.manufacturerId || 'MFRVN01',
        productType: 'book',
        publisherId: formData.publisherId || 1,
        isbn: formData.isbn || undefined,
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
    try {
      await apiClient.updateAdminProduct(editBookModalData.productId, {
        name: formData.name,
        description: formData.description || 'Updated via admin panel',
        price: formData.price,
        stockQuantity: formData.stockQuantity,
        taxIdNumber: formData.manufacturerId || 'MFRVN01',
        productType: 'book',
        publisherId: formData.publisherId || 1,
        isbn: formData.isbn || undefined,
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

  const handleDeleteBook = async (productId: number) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this book?');
    if (!confirmed) return;
    await apiClient.deleteAdminProduct(productId);
    await bookProductsState.refresh();
  };

  const handleAddNonBookFromModal = async (formData: any): Promise<boolean> => {
    if (!staffProfile) return false;
    try {
      await apiClient.createAdminProduct({
        name: formData.name,
        description: formData.description || 'Created via admin panel',
        price: formData.price,
        stockQuantity: formData.stockQuantity,
        taxIdNumber: formData.manufacturerId || 'MFRVN01',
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
    try {
      await apiClient.updateAdminProduct(editNonBookModalData.productId, {
        name: formData.name,
        description: formData.description || 'Updated via admin panel',
        price: formData.price,
        stockQuantity: formData.stockQuantity,
        taxIdNumber: formData.manufacturerId || 'MFRVN01',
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

  const handleDeleteNonBook = async (productId: number) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this non-book?');
    if (!confirmed) return;
    await apiClient.deleteAdminProduct(productId);
    await nonBookProductsState.refresh();
  };

  // Delete handlers for new entities
  const handleDeleteAuthor = async (authorId: number) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this author? This may affect associated books.');
    if (!confirmed) return;
    try {
      await apiClient.deleteAuthor(authorId);
      await authorsState.refresh();
      showToast('Author deleted successfully');
    } catch (error) {
      showToast('Failed to delete author');
    }
  };

  const handleDeletePublisher = async (publisherId: number) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this publisher? This may affect associated books.');
    if (!confirmed) return;
    try {
      await apiClient.deletePublisher(publisherId);
      await publishersState.refresh();
      showToast('Publisher deleted successfully');
    } catch (error) {
      showToast('Failed to delete publisher');
    }
  };

  const handleDeleteManufacturer = async (taxIdNumber: string) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this manufacturer? This may affect associated products.');
    if (!confirmed) return;
    try {
      await apiClient.deleteManufacturer(taxIdNumber);
      await manufacturersState.refresh();
      showToast('Manufacturer deleted successfully');
    } catch (error) {
      showToast('Failed to delete manufacturer');
    }
  };

  const handleDeleteHardcopy = async (productId: number) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this hardcopy entry?');
    if (!confirmed) return;
    try {
      await apiClient.deleteHardcopy(productId);
      await hardcopiesState.refresh();
      showToast('Hardcopy deleted successfully');
    } catch (error) {
      showToast('Failed to delete hardcopy');
    }
  };

  const handleDeleteSoftcopy = async (productId: number) => {
    if (!staffProfile) return;
    const confirmed = window.confirm('Delete this softcopy entry?');
    if (!confirmed) return;
    try {
      await apiClient.deleteSoftcopy(productId);
      await softcopiesState.refresh();
      showToast('Softcopy deleted successfully');
    } catch (error) {
      showToast('Failed to delete softcopy');
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, newStatus: string) => {
    if (!staffProfile) return;
    try {
      await apiClient.updateAdminOrderStatus(orderId, newStatus, '');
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

  return (
    <div
      style={{
        padding: '16px 12px',
        maxWidth: '1800px',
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
          gridTemplateColumns: '170px minmax(0, 1fr)',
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
              ['orders', 'Orders'],
              ['authors', 'Authors'],
              ['publishers', 'Publishers'],
              ['manufacturers', 'Manufacturers'],
              ['hardcopies', 'Hardcopies'],
              ['softcopies', 'Softcopies'],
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
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${monthlyRevenue.length || 1}, 1fr)`, gap: 10, alignItems: 'end', height: 220 }}>
                    {monthlyRevenue.map((point) => (
                      <div key={point.month} style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ fontSize: 12, fontWeight: 500, color: '#0f172a', marginBottom: 4, minHeight: 16 }}>
                          {point.revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                        </div>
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
                  <button className="btn btn-primary" onClick={() => setIsAddBookModalOpen(true)}>
                    + Add Book
                  </button>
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

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th style={{ width: '25%' }}>Title</th>
                      <th style={{ width: '18%' }}>Authors</th>
                      <th style={{ width: '17%' }}>Categories</th>
                      <th style={{ width: '12%' }}>Price</th>
                      <th style={{ width: '8%' }}>Stock</th>
                      <th style={{ width: '7%' }}>Sold</th>
                      <th style={{ width: '13%' }}>Actions</th>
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
                        <td>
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
            'nonbooks',
            <section className="panel" style={{ display: 'grid', gap: 16 }}>
              <div className="section-header">
                <div>
                  <h2 style={{ margin: 0 }}>Non-Books</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Manage accessories and merchandise.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button className="btn btn-primary" onClick={() => setIsAddNonBookModalOpen(true)}>
                    + Add Non-Book
                  </button>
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

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th style={{ width: '18%' }}>Name</th>
                      <th style={{ width: '10%' }}>Type</th>
                      <th style={{ width: '10%' }}>Brand</th>
                      <th style={{ width: '10%' }}>Material</th>
                      <th style={{ width: '14%' }}>Categories</th>
                      <th style={{ width: '10%' }}>Price</th>
                      <th style={{ width: '7%' }}>Stock</th>
                      <th style={{ width: '6%' }}>Sold</th>
                      <th style={{ width: '15%' }}>Actions</th>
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
                        <td>
                          <button className="btn btn-ghost" onClick={() => handleUpdateNonBook(product)}>
                            Edit
                          </button>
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

          {/* Orders Section */}
          {activeSection === 'orders' && (
            <section>
              <div className="section-header" style={{ marginBottom: 16 }}>
                <div>
                  <h2 style={{ margin: 0 }}>Orders Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>View and manage customer orders.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    onClick={() => setIsCreateOrderModalOpen(true)}
                    className="btn btn-primary"
                    style={{ marginRight: 8 }}
                  >
                    + New Order
                  </button>
                  <input
                    type="text"
                    placeholder="Search orders..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="search-input"
                    style={{ minWidth: 200 }}
                  />
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | 'Pending' | 'Processing' | 'Completed' | 'Cancelled')}
                    className="search-input"
                    style={{ width: 140 }}
                  >
                    <option value="all">All Status</option>
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                  <select
                    value={orderSort}
                    onChange={(e) => setOrderSort(e.target.value as 'none' | 'orderId' | 'orderDate' | 'total' | 'customerName')}
                    className="search-input"
                    style={{ width: 140 }}
                  >
                    <option value="none">Sort by...</option>
                    <option value="orderId">Order ID</option>
                    <option value="orderDate">Date</option>
                    <option value="total">Total</option>
                    <option value="customerName">Customer</option>
                  </select>
                  <select
                    value={orderSortDir}
                    onChange={(e) => setOrderSortDir(e.target.value as 'asc' | 'desc')}
                    className="search-input"
                    style={{ width: 100 }}
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th style={{ width: '7%' }}>ID</th>
                      <th style={{ width: '11%' }}>Date</th>
                      <th style={{ width: '20%' }}>Customer</th>
                      <th style={{ width: '12%' }}>Total</th>
                      <th style={{ width: '8%' }}>Items</th>
                      <th style={{ width: '12%' }}>Status</th>
                      <th style={{ width: '12%' }}>Payment</th>
                      <th style={{ width: '18%' }}>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedOrders.map((order) => (
                      <tr key={order.orderId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td>#{order.orderId}</td>
                        <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                        <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <div>{order.customerName}</div>
                          {order.customerEmail && (
                            <div style={{ fontSize: 11, color: '#64748b' }}>{order.customerEmail}</div>
                          )}
                        </td>
                        <td>{formatCurrency(order.total)}</td>
                        <td>{order.itemCount ?? order.items?.length ?? 0}</td>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: 12,
                              fontSize: 12,
                              fontWeight: 600,
                              background: statusColor(order.orderStatus) + '20',
                              color: statusColor(order.orderStatus),
                            }}
                          >
                            {order.orderStatus}
                          </span>
                        </td>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 8px',
                              borderRadius: 10,
                              fontSize: 11,
                              fontWeight: 500,
                              background: order.paymentStatus === 'Completed' ? '#dcfce7' : order.paymentStatus === 'Failed' ? '#fee2e2' : '#fef3c7',
                              color: order.paymentStatus === 'Completed' ? '#166534' : order.paymentStatus === 'Failed' ? '#b91c1c' : '#92400e',
                            }}
                          >
                            {order.paymentStatus ?? 'Pending'}
                          </span>
                        </td>
                        <td>
                          <select
                            value={order.orderStatus}
                            onChange={(e) => handleUpdateOrderStatus(order.orderId, e.target.value)}
                            style={{
                              padding: '4px 6px',
                              fontSize: 11,
                              borderRadius: 6,
                              border: '1px solid #e2e8f0',
                              background: '#f8fafc',
                              cursor: 'pointer',
                              width: '100%',
                            }}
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
                        <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
                          No orders found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Authors Section */}
          {activeSection === 'authors' && (
            <section>
              <div className="section-header" style={{ marginBottom: 16 }}>
                <div>
                  <h2 style={{ margin: 0 }}>Authors Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Search, add, edit, delete authors.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button className="btn btn-primary" onClick={() => setIsAddAuthorModalOpen(true)}>
                    + Add Author
                  </button>
                  <input
                    type="text"
                    placeholder="Search authors..."
                    value={authorSearch}
                    onChange={(e) => setAuthorSearch(e.target.value)}
                    className="search-input"
                    style={{ minWidth: 200 }}
                  />
                  <select
                    value={authorSort}
                    onChange={(e) => setAuthorSort(e.target.value as 'none' | 'authorId' | 'fullName' | 'genre')}
                    className="search-input"
                    style={{ width: 140 }}
                  >
                    <option value="none">Sort by...</option>
                    <option value="authorId">ID</option>
                    <option value="fullName">Name</option>
                    <option value="genre">Genre</option>
                  </select>
                  <select
                    value={authorSortDir}
                    onChange={(e) => setAuthorSortDir(e.target.value as 'asc' | 'desc')}
                    className="search-input"
                    style={{ width: 100 }}
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th style={{ width: '8%' }}>ID</th>
                      <th style={{ width: '18%' }}>Full Name</th>
                      <th style={{ width: '40%' }}>Biography</th>
                      <th style={{ width: '14%' }}>Genre</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedAuthors.map((author) => (
                      <tr key={author.authorId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td>{author.authorId}</td>
                        <td>{author.fullName}</td>
                        <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {author.biography ?? 'N/A'}
                        </td>
                        <td>{author.genre ?? 'N/A'}</td>
                        <td>
                          <button
                            className="btn btn-ghost"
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
                          <button className="btn btn-ghost" onClick={() => handleDeleteAuthor(author.authorId)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Publishers Section */}
          {activeSection === 'publishers' && (
            <section>
              <div className="section-header" style={{ marginBottom: 16 }}>
                <div>
                  <h2 style={{ margin: 0 }}>Publishers Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Search, add, edit, delete publishers.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button className="btn btn-primary" onClick={() => setIsAddPublisherModalOpen(true)}>
                    + Add Publisher
                  </button>
                  <input
                    type="text"
                    placeholder="Search publishers..."
                    value={publisherSearch}
                    onChange={(e) => setPublisherSearch(e.target.value)}
                    className="search-input"
                    style={{ minWidth: 200 }}
                  />
                  <select
                    value={publisherSort}
                    onChange={(e) => setPublisherSort(e.target.value as 'none' | 'publisherId' | 'name' | 'specialization')}
                    className="search-input"
                    style={{ width: 160 }}
                  >
                    <option value="none">Sort by...</option>
                    <option value="publisherId">ID</option>
                    <option value="name">Name</option>
                    <option value="specialization">Specialization</option>
                  </select>
                  <select
                    value={publisherSortDir}
                    onChange={(e) => setPublisherSortDir(e.target.value as 'asc' | 'desc')}
                    className="search-input"
                    style={{ width: 100 }}
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th style={{ width: '6%' }}>ID</th>
                      <th style={{ width: '16%' }}>Name</th>
                      <th style={{ width: '22%' }}>Address</th>
                      <th style={{ width: '18%' }}>Website</th>
                      <th style={{ width: '14%' }}>Specialization</th>
                      <th style={{ width: '24%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedPublishers.map((publisher) => (
                      <tr key={publisher.publisherId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td>{publisher.publisherId}</td>
                        <td>{publisher.name}</td>
                        <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {publisher.address ?? 'N/A'}
                        </td>
                        <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {publisher.website ?? 'N/A'}
                        </td>
                        <td>{publisher.specialization ?? 'N/A'}</td>
                        <td>
                          <button
                            className="btn btn-ghost"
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
                          <button className="btn btn-ghost" onClick={() => handleDeletePublisher(publisher.publisherId)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Manufacturers Section */}
          {activeSection === 'manufacturers' && (
            <section>
              <div className="section-header" style={{ marginBottom: 16 }}>
                <div>
                  <h2 style={{ margin: 0 }}>Manufacturers Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>Search, add, edit, delete manufacturers.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button className="btn btn-primary" onClick={() => setIsAddManufacturerModalOpen(true)}>
                    + Add Manufacturer
                  </button>
                  <input
                    type="text"
                    placeholder="Search manufacturers..."
                    value={manufacturerSearch}
                    onChange={(e) => setManufacturerSearch(e.target.value)}
                    className="search-input"
                    style={{ minWidth: 200 }}
                  />
                  <select
                    value={manufacturerSort}
                    onChange={(e) => setManufacturerSort(e.target.value as 'none' | 'taxIdNumber' | 'companyName')}
                    className="search-input"
                    style={{ width: 160 }}
                  >
                  <option value="none">Sort by...</option>
                  <option value="taxIdNumber">Tax ID</option>
                  <option value="companyName">Company Name</option>
                </select>
                <select
                  value={manufacturerSortDir}
                  onChange={(e) => setManufacturerSortDir(e.target.value as 'asc' | 'desc')}
                  className="search-input"
                  style={{ width: 100 }}
                >
                  <option value="asc">Asc</option>
                  <option value="desc">Desc</option>
                </select>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th style={{ width: '12%' }}>Tax ID</th>
                      <th style={{ width: '18%' }}>Company Name</th>
                      <th style={{ width: '22%' }}>Address</th>
                      <th style={{ width: '14%' }}>Website</th>
                      <th style={{ width: '12%' }}>Phone</th>
                      <th style={{ width: '22%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedManufacturers.map((manufacturer) => (
                      <tr key={manufacturer.taxIdNumber} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td>{manufacturer.taxIdNumber}</td>
                        <td>{manufacturer.companyName}</td>
                        <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {manufacturer.address ?? 'N/A'}
                        </td>
                        <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {manufacturer.website ?? 'N/A'}
                        </td>
                        <td>{manufacturer.phoneNo ?? 'N/A'}</td>
                        <td>
                          <button
                            className="btn btn-ghost"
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
                          <button className="btn btn-ghost" onClick={() => handleDeleteManufacturer(manufacturer.taxIdNumber)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Hardcopies Section */}
          {activeSection === 'hardcopies' && (
            <section>
              <div className="section-header" style={{ marginBottom: 16 }}>
                <div>
                  <h2 style={{ margin: 0 }}>Hardcopies Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>View and edit hardcopy details.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Search hardcopies..."
                    value={hardcopySearch}
                    onChange={(e) => setHardcopySearch(e.target.value)}
                    className="search-input"
                    style={{ minWidth: 200 }}
                  />
                  <select
                    value={hardcopySort}
                    onChange={(e) => setHardcopySort(e.target.value as 'none' | 'productId' | 'productName' | 'printEdition' | 'bindingType')}
                    className="search-input"
                    style={{ width: 160 }}
                  >
                    <option value="none">Sort by...</option>
                    <option value="productId">Product ID</option>
                    <option value="productName">Product Name</option>
                    <option value="printEdition">Print Edition</option>
                    <option value="bindingType">Binding Type</option>
                  </select>
                  <select
                    value={hardcopySortDir}
                    onChange={(e) => setHardcopySortDir(e.target.value as 'asc' | 'desc')}
                    className="search-input"
                    style={{ width: 100 }}
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th style={{ width: '10%' }}>Product ID</th>
                      <th style={{ width: '26%' }}>Product Name</th>
                      <th style={{ width: '16%' }}>Print Edition</th>
                      <th style={{ width: '14%' }}>Size</th>
                      <th style={{ width: '14%' }}>Binding Type</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedHardcopies.map((hardcopy) => (
                      <tr key={hardcopy.productId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td>{hardcopy.productId}</td>
                        <td>{hardcopy.productName ?? 'N/A'}</td>
                        <td>{hardcopy.printEdition ?? 'N/A'}</td>
                        <td>{hardcopy.size ?? 'N/A'}</td>
                        <td>{hardcopy.bindingType ?? 'N/A'}</td>
                        <td>
                          <button
                            className="btn btn-ghost"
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
                          <button className="btn btn-ghost" onClick={() => handleDeleteHardcopy(hardcopy.productId)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Softcopies Section */}
          {activeSection === 'softcopies' && (
            <section>
              <div className="section-header" style={{ marginBottom: 16 }}>
                <div>
                  <h2 style={{ margin: 0 }}>Softcopies Management</h2>
                  <p style={{ margin: 0, color: '#64748b' }}>View and edit softcopy details.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Search softcopies..."
                    value={softcopySearch}
                    onChange={(e) => setSoftcopySearch(e.target.value)}
                    className="search-input"
                    style={{ minWidth: 200 }}
                  />
                  <select
                    value={softcopySort}
                    onChange={(e) => setSoftcopySort(e.target.value as 'none' | 'productId' | 'productName' | 'fileFormat')}
                    className="search-input"
                    style={{ width: 160 }}
                  >
                    <option value="none">Sort by...</option>
                    <option value="productId">Product ID</option>
                    <option value="productName">Product Name</option>
                    <option value="fileFormat">File Format</option>
                  </select>
                  <select
                    value={softcopySortDir}
                    onChange={(e) => setSoftcopySortDir(e.target.value as 'asc' | 'desc')}
                    className="search-input"
                    style={{ width: 100 }}
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 520,
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                }}
              >
                <table className="table-card" style={{ margin: 0, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                    <tr>
                      <th style={{ width: '10%' }}>Product ID</th>
                      <th style={{ width: '32%' }}>Product Name</th>
                      <th style={{ width: '16%' }}>File Format</th>
                      <th style={{ width: '22%' }}>License Key</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedSoftcopies.map((softcopy) => (
                      <tr key={softcopy.productId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td>{softcopy.productId}</td>
                        <td>{softcopy.productName ?? 'N/A'}</td>
                        <td>{softcopy.fileFormat ?? 'N/A'}</td>
                        <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {softcopy.licenseKey ?? 'N/A'}
                        </td>
                        <td>
                          <button
                            className="btn btn-ghost"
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
                          <button className="btn btn-ghost" onClick={() => handleDeleteSoftcopy(softcopy.productId)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>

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
    </div>
  );
};

export default AdminDashboardPage;
