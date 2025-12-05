import type {
  AdminOrderSummary,
  AdminProduct,
  AdminDashboardSummary,
  AuthorItem,
  BookDetail,
  BookListResponse,
  BookSummary,
  CatalogFilters,
  CategorySummary,
  CreateOrderPayload,
  CustomerOption,
  HomeResponse,
  ManufacturerItem,
  HardcopyItem,
  OrderCalculation,
  SoftcopyItem,
  PublisherItem,
  Review,
  StaffItem,
  StaffProfile,
  UpsertProductPayload,
  VoucherItem,
} from '../types';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000') {
    this.baseUrl = `${baseUrl.replace(/\/$/, '')}/api`;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers ?? {});
    headers.set('Content-Type', 'application/json');

    const response = await fetch(`${this.baseUrl}${path}`, { ...options, headers });
    if (!response.ok) {
      const errorText = await response.text();
      // Try to parse JSON error response from FastAPI
      let errorMessage = errorText || 'API request failed';
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.detail || errorJson.message || 'Request failed';
      } catch {
        // Not JSON, use raw text
      }
      throw new Error(errorMessage);
    }
    // Handle 204 No Content responses (e.g., DELETE operations)
    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }

  private buildQuery(params: Record<string, string | number | undefined | string[]>): string {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      if (Array.isArray(value)) {
        value.forEach((item) => query.append(key, item));
      } else {
        query.set(key, String(value));
      }
    });
    const queryString = query.toString();
    return queryString ? `?${queryString}` : '';
  }

  // Auth - Staff only
  loginStaff(username: string, password: string) {
    return this.request<any>('/auth/staff/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }).then((row) => ({
      staffId: row.staff_id ?? row.staffId,
      username: row.username,
      email: row.email,
      fullName: row.full_name ?? row.fullName,
      role: row.role,
      salary: Number(row.salary ?? 0),
    }) as StaffProfile);
  }

  changeStaffPassword(oldPassword: string, newPassword: string) {
    const staffId = localStorage.getItem('staffId');
    if (!staffId) {
      return Promise.reject(new Error('No staff ID'));
    }
    return this.request(`/auth/staff/password/${staffId}`, {
      method: 'POST',
      body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
    });
  }

  // Catalog
  private mapBookSummary = (raw: any): BookSummary => ({
    productId: raw.productId ?? raw.product_id,
    title: raw.title ?? raw.name,
    price: Number(raw.price ?? 0),
    rating: Number(raw.rating ?? 0),
    reviewCount: Number(raw.reviewCount ?? raw.review_count ?? 0),
    stockQuantity: Number(raw.stockQuantity ?? raw.stock_quantity ?? 0),
    publisher: raw.publisher ?? raw.publisher_name ?? null,
    manufacturer: raw.manufacturer ?? raw.tax_id_number ?? null,
    categories: raw.categories ?? raw.category_names ?? [],
    authors: raw.authors ?? raw.author_names ?? [],
  });

  private mapCategorySummary = (raw: any): CategorySummary => ({
    name: raw.name ?? raw.category,
    productCount: raw.productCount ?? raw.product_count ?? 0,
  });

  private mapBookDetail = (raw: any): BookDetail => ({
    productId: raw.productId ?? raw.product_id,
    name: raw.name,
    description: raw.description ?? null,
    price: Number(raw.price ?? 0),
    stockQuantity: Number(raw.stockQuantity ?? raw.stock_quantity ?? 0),
    productType: raw.product_type ?? raw.productType ?? (raw.non_book_type || raw.nonBookType ? 'non_book' : 'book'),
    isbn: raw.isbn ?? null,
    publicationDate: raw.publicationDate ?? raw.publication_date ?? null,
    edition: raw.edition ?? null,
    publisher: raw.publisher ?? raw.publisher_name ?? null,
    manufacturer: raw.manufacturer ?? raw.tax_id_number ?? null,
    nonBookType: raw.non_book_type ?? raw.nonBookType ?? raw.item_type ?? null,
    nonBookMaterial: raw.non_book_material ?? raw.nonBookMaterial ?? raw.material ?? null,
    nonBookBrand: raw.non_book_brand ?? raw.nonBookBrand ?? raw.brand ?? null,
    categories: raw.categories ?? raw.category_names ?? [],
    authors: raw.authors ?? raw.author_names ?? [],
    averageRating: Number(raw.averageRating ?? raw.average_rating ?? raw.rating ?? 0),
    reviewCount: Number(raw.reviewCount ?? raw.review_count ?? 0),
  });

  private mapReview = (raw: any): Review => ({
    reviewId: raw.reviewId ?? raw.review_id,
    rating: raw.rating,
    reviewDate: raw.reviewDate ?? raw.review_date,
    content: raw.content ?? null,
    customerName: raw.customerName ?? raw.customer_name ?? 'Customer',
  });

  getHome() {
    return this.request<any>('/home').then(
      (data) =>
        ({
          hero: data.hero ? this.mapBookSummary(data.hero) : null,
          featuredBooks: (data.featuredBooks ?? []).map(this.mapBookSummary),
          topCategories: (data.topCategories ?? []).map(this.mapCategorySummary),
          bestSellers: (data.bestSellers ?? []).map(this.mapBookSummary),
          freshPress: (data.freshPress ?? []).map(this.mapBookSummary),
          nonBooks: (data.nonBooks ?? []).map((item: any) => ({
            productId: item.product_id ?? item.productId,
            name: item.name,
            price: Number(item.price ?? 0),
            stockQuantity: item.stock_quantity ?? item.stockQuantity ?? 0,
            brand: item.brand ?? null,
            itemType: item.item_type ?? item.itemType ?? null,
          })),
          community: data.community ?? { title: '', description: '', cta: '' },
        }) as HomeResponse,
    );
  }

  getCategories() {
    return this.request<any[]>('/categories').then((rows) => rows.map(this.mapCategorySummary));
  }

  getCatalogFilters() {
    return this.request<any>('/catalog/filters').then((data) => ({
      categories: data.categories ?? [],
      publishers: data.publishers ?? [],
      minPrice: Number(data.min_price ?? data.minPrice ?? 0),
      maxPrice: Number(data.max_price ?? data.maxPrice ?? 0),
    } satisfies CatalogFilters));
  }

  getPublishers() {
    return this.request<any[]>('/publishers').then((rows) =>
      rows.map((row) => ({
        publisherId: row.publisher_id ?? row.publisherId,
        name: row.name,
        address: row.address ?? null,
        website: row.website ?? null,
        specialization: row.specialization ?? null,
      } satisfies PublisherItem))
    );
  }

  getAuthors() {
    return this.request<any[]>('/authors').then((rows) =>
      rows.map((row) => ({
        authorId: row.author_id ?? row.authorId,
        fullName: row.full_name ?? row.fullName,
        biography: row.biography ?? null,
        genre: row.genre ?? null,
      } satisfies AuthorItem))
    );
  }

  getManufacturers() {
    return this.request<any[]>('/manufacturers').then((rows) =>
      rows.map((row) => ({
        taxIdNumber: row.tax_id_number ?? row.taxIdNumber,
        companyName: row.company_name ?? row.companyName,
        address: row.address,
        website: row.website ?? null,
        phoneNo: row.phone_no ?? row.phoneNo,
      } satisfies ManufacturerItem))
    );
  }

  getAllCategories() {
    return this.request<string[]>('/categories/all');
  }

  // Create new entities
  createAuthor(data: { fullName: string; biography?: string; genre?: string }) {
    return this.request<any>('/authors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: data.fullName,
        biography: data.biography || null,
        genre: data.genre || null,
      }),
    }).then((row) => ({
      authorId: row.author_id ?? row.authorId,
      fullName: row.full_name ?? row.fullName,
      biography: row.biography ?? null,
      genre: row.genre ?? null,
    } as AuthorItem));
  }

  createPublisher(data: { name: string; address: string; website?: string; specialization?: string }) {
    return this.request<any>('/publishers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        address: data.address,
        website: data.website || null,
        specialization: data.specialization || null,
      }),
    }).then((row) => ({
      publisherId: row.publisher_id ?? row.publisherId,
      name: row.name,
      address: row.address ?? null,
      website: row.website ?? null,
      specialization: row.specialization ?? null,
    } as PublisherItem));
  }

  createManufacturer(data: { taxIdNumber: string; companyName: string; address: string; website?: string; phoneNo: string }) {
    return this.request<any>('/manufacturers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tax_id_number: data.taxIdNumber,
        company_name: data.companyName,
        address: data.address,
        website: data.website || null,
        phone_no: data.phoneNo,
      }),
    }).then((row) => ({
      taxIdNumber: row.tax_id_number ?? row.taxIdNumber,
      companyName: row.company_name ?? row.companyName,
      address: row.address,
      website: row.website ?? null,
      phoneNo: row.phone_no ?? row.phoneNo,
    } as ManufacturerItem));
  }

  // Hardcopy endpoints
  getHardcopies() {
    return this.request<any[]>('/hardcopies').then((rows) =>
      rows.map((row) => ({
        productId: row.product_id ?? row.productId,
        productName: row.product_name ?? row.productName,
        printEdition: row.print_edition ?? row.printEdition ?? null,
        size: row.size ?? null,
        bindingType: row.binding_type ?? row.bindingType ?? null,
      } satisfies HardcopyItem))
    );
  }

  updateHardcopy(productId: number, data: { printEdition?: string; size?: string; bindingType?: string }) {
    return this.request<any>(`/hardcopies/${productId}`, {
      method: 'PUT',
      body: JSON.stringify({
        print_edition: data.printEdition,
        size: data.size,
        binding_type: data.bindingType,
      }),
    }).then((row) => ({
      productId: row.product_id ?? row.productId,
      productName: row.product_name ?? row.productName,
      printEdition: row.print_edition ?? row.printEdition ?? null,
      size: row.size ?? null,
      bindingType: row.binding_type ?? row.bindingType ?? null,
    } as HardcopyItem));
  }

  deleteHardcopy(productId: number) {
    return this.request(`/hardcopies/${productId}`, { method: 'DELETE' });
  }

  // Softcopy endpoints
  getSoftcopies() {
    return this.request<any[]>('/softcopies').then((rows) =>
      rows.map((row) => ({
        productId: row.product_id ?? row.productId,
        productName: row.product_name ?? row.productName,
        fileFormat: row.file_format ?? row.fileFormat,
        licenseKey: row.license_key ?? row.licenseKey ?? null,
      } satisfies SoftcopyItem))
    );
  }

  updateSoftcopy(productId: number, data: { fileFormat?: string; licenseKey?: string }) {
    return this.request<any>(`/softcopies/${productId}`, {
      method: 'PUT',
      body: JSON.stringify({
        file_format: data.fileFormat,
        license_key: data.licenseKey,
      }),
    }).then((row) => ({
      productId: row.product_id ?? row.productId,
      productName: row.product_name ?? row.productName,
      fileFormat: row.file_format ?? row.fileFormat,
      licenseKey: row.license_key ?? row.licenseKey ?? null,
    } as SoftcopyItem));
  }

  deleteSoftcopy(productId: number) {
    return this.request(`/softcopies/${productId}`, { method: 'DELETE' });
  }

  // Author update/delete
  updateAuthor(authorId: number, data: { fullName?: string; biography?: string; genre?: string }) {
    return this.request<any>(`/authors/${authorId}`, {
      method: 'PUT',
      body: JSON.stringify({
        full_name: data.fullName,
        biography: data.biography,
        genre: data.genre,
      }),
    }).then((row) => ({
      authorId: row.author_id ?? row.authorId,
      fullName: row.full_name ?? row.fullName,
      biography: row.biography ?? null,
      genre: row.genre ?? null,
    } as AuthorItem));
  }

  deleteAuthor(authorId: number) {
    return this.request(`/authors/${authorId}`, { method: 'DELETE' });
  }

  // Publisher update/delete
  updatePublisher(publisherId: number, data: { name?: string; address?: string; website?: string; specialization?: string }) {
    return this.request<any>(`/publishers/${publisherId}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: data.name,
        address: data.address,
        website: data.website,
        specialization: data.specialization,
      }),
    }).then((row) => ({
      publisherId: row.publisher_id ?? row.publisherId,
      name: row.name,
      address: row.address ?? null,
      website: row.website ?? null,
      specialization: row.specialization ?? null,
    } as PublisherItem));
  }

  deletePublisher(publisherId: number, force: boolean = false) {
    const query = force ? '?force=true' : '';
    return this.request(`/publishers/${publisherId}${query}`, { method: 'DELETE' });
  }

  // Manufacturer update/delete
  updateManufacturer(taxIdNumber: string, data: { companyName?: string; address?: string; website?: string; phoneNo?: string }) {
    return this.request<any>(`/manufacturers/${taxIdNumber}`, {
      method: 'PUT',
      body: JSON.stringify({
        company_name: data.companyName,
        address: data.address,
        website: data.website,
        phone_no: data.phoneNo,
      }),
    }).then((row) => ({
      taxIdNumber: row.tax_id_number ?? row.taxIdNumber,
      companyName: row.company_name ?? row.companyName,
      address: row.address,
      website: row.website ?? null,
      phoneNo: row.phone_no ?? row.phoneNo,
    } as ManufacturerItem));
  }

  deleteManufacturer(taxIdNumber: string) {
    return this.request(`/manufacturers/${taxIdNumber}`, { method: 'DELETE' });
  }

  // Voucher CRUD
  createVoucher(data: { code: string; expirationDate: string; discountPercentage: number; dateIssued?: string }) {
    return this.request<any>('/admin/vouchers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: data.code,
        expiration_date: data.expirationDate,
        discount_percentage: data.discountPercentage,
        date_issued: data.dateIssued || null,
      }),
    }).then((row) => ({
      voucherId: row.voucher_id ?? row.voucherId,
      code: row.code,
      expirationDate: row.expiration_date ?? row.expirationDate,
      discountPercentage: row.discount_percentage ?? row.discountPercentage,
      dateIssued: row.date_issued ?? row.dateIssued,
    } as VoucherItem));
  }

  updateVoucher(voucherId: number, data: { code?: string; expirationDate?: string; discountPercentage?: number; dateIssued?: string }) {
    return this.request<any>(`/admin/vouchers/${voucherId}`, {
      method: 'PUT',
      body: JSON.stringify({
        code: data.code,
        expiration_date: data.expirationDate,
        discount_percentage: data.discountPercentage,
        date_issued: data.dateIssued,
      }),
    }).then((row) => ({
      voucherId: row.voucher_id ?? row.voucherId,
      code: row.code,
      expirationDate: row.expiration_date ?? row.expirationDate,
      discountPercentage: row.discount_percentage ?? row.discountPercentage,
      dateIssued: row.date_issued ?? row.dateIssued,
    } as VoucherItem));
  }

  deleteVoucher(voucherId: number, force: boolean = false) {
    const query = force ? '?force=true' : '';
    return this.request(`/admin/vouchers/${voucherId}${query}`, { method: 'DELETE' });
  }

  // Voucher-Customer Assignment
  getVoucherAssignments(voucherId: number) {
    return this.request<Array<{ customerId: number; fullName: string; email: string; quantity: number }>>(
      `/admin/vouchers/${voucherId}/customers`
    );
  }

  assignVoucherToCustomer(voucherId: number, customerId: number, quantity: number = 1) {
    return this.request<{ customerId: number; fullName: string; email: string; quantity: number }>(
      `/admin/vouchers/${voucherId}/customers/${customerId}?quantity=${quantity}`,
      { method: 'POST' }
    );
  }

  unassignVoucherFromCustomer(voucherId: number, customerId: number) {
    return this.request(`/admin/vouchers/${voucherId}/customers/${customerId}`, { method: 'DELETE' });
  }

  // Get customers for voucher assignment
  getCustomers() {
    return this.request<Array<{ customerId: number; fullName: string; email: string }>>(
      '/admin/customers'
    ).then((rows) =>
      rows.map((row: any) => ({
        customerId: row.customer_id ?? row.customerId,
        fullName: row.full_name ?? row.fullName,
        email: row.email,
      }))
    );
  }

  // Staff CRUD (admin)
  createStaff(data: { staffId: string; fullName: string; username: string; email: string; password: string; role: string; salary: number }) {
    return this.request<any>('/admin/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        staff_id: data.staffId,
        full_name: data.fullName,
        username: data.username,
        email: data.email,
        password: data.password,
        role: data.role,
        salary: data.salary,
      }),
    }).then((row) => ({
      staffId: row.staff_id ?? row.staffId,
      fullName: row.full_name ?? row.fullName,
      username: row.username,
      email: row.email,
      role: row.role,
      salary: row.salary,
    } as StaffItem));
  }

  updateStaffMember(staffId: string, data: { fullName?: string; email?: string; password?: string; role?: string; salary?: number }) {
    return this.request<any>(`/admin/staff/${staffId}`, {
      method: 'PUT',
      body: JSON.stringify({
        full_name: data.fullName,
        email: data.email,
        password: data.password,
        role: data.role,
        salary: data.salary,
      }),
    }).then((row) => ({
      staffId: row.staff_id ?? row.staffId,
      fullName: row.full_name ?? row.fullName,
      username: row.username,
      email: row.email,
      role: row.role,
      salary: row.salary,
    } as StaffItem));
  }

  deleteStaffMember(staffId: string) {
    return this.request(`/admin/staff/${staffId}`, { method: 'DELETE' });
  }

  getBooks(params: {
    categories?: string[];
    publishers?: string[];
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    search?: string;
    sort?: string;
    page?: number;
    pageSize?: number;
  }) {
    const query = this.buildQuery({
      category: params.categories,
      publisher: params.publishers,
      min_price: params.minPrice,
      max_price: params.maxPrice,
      min_rating: params.minRating,
      search: params.search,
      sort: params.sort,
      page: params.page,
      page_size: params.pageSize,
    });
    return this.request<any>(`/books${query}`).then((data) => {
      const page = Number(data.page ?? 1);
      const pageSize = Number(data.pageSize ?? data.page_size ?? params.pageSize ?? 12);
      return {
        total: Number(data.total ?? 0),
        page,
        pageSize,
        items: (data.items ?? []).map(this.mapBookSummary),
      } as BookListResponse;
    });
  }

  getBook(productId: number) {
    return this.request<any>(`/books/${productId}`).then(this.mapBookDetail);
  }

  getNonBookDetail(productId: number) {
    return this.request<any>(`/non-books/${productId}`).then(this.mapBookDetail);
  }

  getBookReviews(productId: number) {
    return this.request<any[]>(`/books/${productId}/reviews`).then((rows) => rows.map(this.mapReview));
  }

  submitReview(productId: number, payload: { rating: number; content?: string }) {
    return this.request<any>(
      `/books/${productId}/reviews`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ).then(this.mapReview);
  }

  getRelatedBooks(productId: number) {
    return this.request<any[]>(`/books/${productId}/related`).then((rows) => rows.map(this.mapBookSummary));
  }

  getStaffProfile(staffId?: string) {
    const id = staffId || localStorage.getItem('staffId');
    if (!id) {
      return Promise.reject(new Error('No staff ID'));
    }
    return this.request<any>(`/auth/staff/profile/${id}`, {}).then(
      (row) =>
        ({
          staffId: row.staff_id ?? row.staffId,
          username: row.username,
          email: row.email,
          fullName: row.full_name ?? row.fullName,
          role: row.role,
          salary: Number(row.salary ?? 0),
        }) as StaffProfile,
    );
  }

  updateStaffProfile(data: {
    fullName?: string;
    email?: string;
    salary?: number;
  }) {
    const staffId = localStorage.getItem('staffId');
    if (!staffId) {
      return Promise.reject(new Error('No staff ID'));
    }
    return this.request<any>(`/auth/staff/profile/${staffId}`, {
      method: 'PUT',
      body: JSON.stringify({
        full_name: data.fullName,
        email: data.email,
        salary: data.salary,
      }),
    }).then(
      (row) =>
        ({
          staffId: row.staff_id ?? row.staffId,
          username: row.username,
          email: row.email,
          fullName: row.full_name ?? row.fullName,
          role: row.role,
          salary: Number(row.salary ?? 0),
        }) as StaffProfile,
    );
  }

  // Admin
  getAdminProducts() {
    return this.request<any[]>('/admin/products', {}).then((rows) => rows.map(this.mapAdminProduct));
  }

  getAdminBooks() {
    return this.request<any[]>('/admin/products/books', {}).then((rows) => rows.map(this.mapAdminProduct));
  }

  getAdminNonBooks() {
    return this.request<any[]>('/admin/products/non-books', {}).then((rows) => rows.map(this.mapAdminProduct));
  }

  createAdminProduct(payload: UpsertProductPayload) {
    return this.request<AdminProduct>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(this.transformProductPayload(payload)),
    });
  }

  updateAdminProduct(productId: number, payload: UpsertProductPayload) {
    return this.request<AdminProduct>(`/admin/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(this.transformProductPayload(payload)),
    });
  }

  deleteAdminProduct(productId: number, force: boolean = false) {
    const query = force ? '?force=true' : '';
    return this.request(`/admin/products/${productId}${query}`, { method: 'DELETE' });
  }

  getAdminOrders() {
    return this.request<any[]>('/admin/orders', {}).then((rows) => rows.map(this.mapAdminOrderSummary));
  }

  getRecentOrders(limit: number = 5) {
    return this.request<any[]>(`/admin/orders/recent?limit=${limit}`, {}).then((rows) => rows.map(this.mapAdminOrderSummary));
  }

  createAdminOrder(payload: CreateOrderPayload) {
    return this.request<any>('/admin/orders', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: payload.customerId,
        staff_id: payload.staffId,
        voucher_id: payload.voucherId ?? null,
        items: payload.items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
        })),
        payment_method: payload.paymentMethod,
        payment_provider: payload.paymentProvider,
        shipping_address: payload.shippingAddress,
        shipping_method: payload.shippingMethod,
        mark_completed: payload.markCompleted,
      }),
    }).then(this.mapAdminOrderSummary);
  }

  getAdminCustomersForOrder(): Promise<CustomerOption[]> {
    return this.request<any[]>('/admin/customers', {}).then((rows) =>
      rows.map((row) => ({
        customerId: row.customer_id ?? row.customerId,
        fullName: row.full_name ?? row.fullName,
        email: row.email,
        defaultAddress: row.address ?? row.default_address ?? row.defaultAddress ?? null,
      })),
    );
  }

  getAdminDashboardSummary() {
    return this.request<any>('/admin/dashboard/summary', {}).then(this.mapAdminDashboardSummary);
  }

  // Staff
  getAdminStaff() {
    return this.request<any[]>('/admin/staff', {});
  }

  createAdminStaff(payload: { staff_id: string; full_name: string; username: string; email?: string; password: string; role: string; salary: number }) {
    return this.request<any>('/admin/staff', { method: 'POST', body: JSON.stringify(payload) });
  }

  updateAdminStaff(
    staffId: string,
    payload: { email?: string; password?: string; full_name?: string; role?: string; salary?: number },
  ) {
    return this.request<any>(`/admin/staff/${staffId}`, { method: 'PUT', body: JSON.stringify(payload) });
  }

  deleteAdminStaff(staffId: string) {
    return this.request(`/admin/staff/${staffId}`, { method: 'DELETE' });
  }

  // Reviews moderation
  getAdminReviews() {
    return this.request<any[]>('/admin/reviews', {});
  }

  deleteAdminReview(reviewId: number) {
    return this.request(`/admin/reviews/${reviewId}`, { method: 'DELETE' });
  }

  getAdminCustomers() {
    return this.request<any[]>('/admin/customers', {});
  }

  deleteAdminCustomer(customerId: number) {
    return this.request(`/admin/customers/${customerId}`, { method: 'DELETE' });
  }

  updateAdminOrderStatus(orderId: number, status: string) {
    return this.request<any>(`/admin/orders/${orderId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }).then(this.mapAdminOrderSummary);
  }

  deleteAdminOrder(orderId: number) {
    return this.request<void>(`/admin/orders/${orderId}`, {
      method: 'DELETE',
    });
  }

  getAdminVouchers() {
    return this.request<any[]>('/admin/vouchers', {}).then((rows) =>
      rows.map((row) => ({
        voucherId: row.voucher_id ?? row.voucherId,
        code: row.code,
        expirationDate: row.expiration_date ?? row.expirationDate,
        discountPercentage: Number(row.discount_percentage ?? row.discountPercentage ?? 0),
        dateIssued: row.date_issued ?? row.dateIssued,
      })),
    );
  }

  getAdminVouchersForCustomer(customerId: number) {
    return this.request<any[]>(`/admin/customers/${customerId}/vouchers`, {}).then((rows) =>
      rows.map((row) => ({
        voucherId: row.voucher_id ?? row.voucherId,
        code: row.code,
        expirationDate: row.expiration_date ?? row.expirationDate,
        discountPercentage: Number(row.discount_percentage ?? row.discountPercentage ?? 0),
        dateIssued: row.date_issued ?? row.dateIssued,
      })),
    );
  }

  createAdminVoucher(payload: { code: string; expirationDate?: string; discountPercentage: number; dateIssued?: string }) {
    return this.request<any>('/admin/vouchers', {
      method: 'POST',
      body: JSON.stringify({
        code: payload.code,
        expiration_date: payload.expirationDate,
        discount_percentage: payload.discountPercentage,
        date_issued: payload.dateIssued,
      }),
    });
  }

  updateAdminVoucher(
    voucherId: number,
    payload: { code?: string | null; expirationDate?: string | null; discountPercentage?: number | null; dateIssued?: string | null },
  ) {
    return this.request<any>(`/admin/vouchers/${voucherId}`, {
      method: 'PUT',
      body: JSON.stringify({
        code: payload.code,
        expiration_date: payload.expirationDate,
        discount_percentage: payload.discountPercentage,
        date_issued: payload.dateIssued,
      }),
    });
  }

  deleteAdminVoucher(voucherId: number) {
    return this.request(`/admin/vouchers/${voucherId}`, { method: 'DELETE' });
  }

  private transformProductPayload(payload: UpsertProductPayload) {
    return {
      name: payload.name,
      description: payload.description || null,
      price: payload.price ?? 0,
      stock_quantity: payload.stockQuantity ?? 0,
      tax_id_number: payload.taxIdNumber || null,
      product_type: payload.productType || 'book',
      publisher_id: payload.publisherId || null,
      isbn: payload.isbn || null,
      publication_date: payload.publicationDate || null,
      edition: payload.edition || null,
      author_ids: payload.authorIds || [],
      categories: payload.categories || [],
      is_hardcopy: payload.isHardcopy ?? false,
      hardcopy_binding: payload.hardcopyBinding || null,
      hardcopy_size: payload.hardcopySize || null,
      hardcopy_print_edition: payload.hardcopyPrintEdition || null,
      has_softcopy: payload.hasSoftcopy ?? false,
      softcopy_license_key: payload.softcopyLicenseKey || null,
      softcopy_file_format: payload.softcopyFileFormat || null,
      non_book_type: payload.nonBookType || null,
      non_book_material: payload.nonBookMaterial || null,
      non_book_brand: payload.nonBookBrand || null,
    };
  }
  private mapAdminProduct = (raw: any): AdminProduct => {
    const toList = (value: any) => {
      if (Array.isArray(value)) return value;
      if (typeof value === 'string') {
        return value
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean);
      }
      return [];
    };

    return {
      productId: raw.productId ?? raw.product_id,
      name: raw.name,
      price: Number(raw.price ?? 0),
      stockQuantity: raw.stockQuantity ?? raw.stock_quantity ?? 0,
      productType: raw.productType ?? raw.product_type ?? null,
      publisher: raw.publisher,
      manufacturer: raw.manufacturer,
      nonBookType: raw.nonBookType ?? raw.non_book_type ?? null,
      nonBookBrand: raw.nonBookBrand ?? raw.non_book_brand ?? null,
      nonBookMaterial: raw.nonBookMaterial ?? raw.non_book_material ?? null,
      sold: raw.sold ?? raw.sold_quantity ?? null,
      categories: toList(raw.categories ?? raw.category_names),
      authors: toList(raw.authors ?? raw.author_names),
      stockStatus: raw.stockStatus ?? raw.stock_status ?? null,
    };
  };

  private mapAdminOrderItem = (raw: any): AdminOrderSummary['items'][number] => ({
    productId: raw.productId ?? raw.product_id,
    name: raw.name,
    quantity: Number(raw.quantity ?? 0),
    price: Number(raw.price ?? raw.unit_price ?? 0),
  });

  private mapAdminOrderSummary = (raw: any): AdminOrderSummary => {
    const orderDate = raw.orderDate ?? raw.order_date ?? raw.created_at ?? null;
    const rawItems = raw.items ?? raw.order_items ?? [];
    return {
      orderId: raw.orderId ?? raw.order_id,
      orderStatus: raw.orderStatus ?? raw.order_status ?? raw.status ?? 'Pending',
      orderDate: orderDate ?? new Date().toISOString(),
      customerName: raw.customerName ?? raw.customer_name ?? 'Customer',
      customerEmail: raw.customerEmail ?? raw.customer_email ?? null,
      customerAddress: raw.customerAddress ?? raw.customer_address ?? raw.shipping_address ?? null,
      total: Number(raw.total ?? raw.order_total ?? raw.grand_total ?? 0),
      paymentStatus: raw.paymentStatus ?? raw.payment_status ?? raw.payment?.status ?? null,
      paymentMethod: raw.paymentMethod ?? raw.payment_method ?? null,
      paymentProvider: raw.paymentProvider ?? raw.payment_provider ?? raw.online_provider ?? raw.payment?.provider ?? null,
      paymentBank: raw.paymentBank ?? raw.payment_bank ?? raw.payment?.bank ?? null,
      transactionReference: raw.transactionReference ?? raw.transaction_reference ?? raw.payment_reference ?? raw.payment?.transaction_reference ?? null,
      shippingAddress: raw.shippingAddress ?? raw.shipping_address ?? raw.shipping?.address ?? null,
      shippingMethod: raw.shippingMethod ?? raw.shipping_method ?? raw.shipping?.method ?? null,
      voucherCode: raw.voucherCode ?? raw.voucher_code ?? null,
      voucherDiscount: raw.voucherDiscount ?? raw.voucher_discount ?? null,
      itemCount: Number(raw.itemCount ?? raw.item_count ?? raw.items?.length ?? 0),
      itemsTotal: Number(raw.itemsTotal ?? raw.items_total ?? raw.total ?? 0),
      items: Array.isArray(rawItems) ? rawItems.map(this.mapAdminOrderItem) : [],
    };
  };

  private mapAdminDashboardSummary = (raw: any): AdminDashboardSummary => ({
    kpis: {
      revenue: Number(raw.kpis?.revenue ?? raw.revenue ?? 0),
      totalOrders: Number(raw.kpis?.totalOrders ?? raw.kpis?.total_orders ?? raw.total_orders ?? 0),
      totalProducts: Number(raw.kpis?.totalProducts ?? raw.kpis?.total_products ?? raw.total_products ?? 0),
      totalBooks: Number(raw.kpis?.totalBooks ?? raw.kpis?.total_books ?? raw.total_books ?? 0),
      totalNonBooks: Number(raw.kpis?.totalNonBooks ?? raw.kpis?.total_non_books ?? raw.total_non_books ?? 0),
      uniqueCustomers: Number(raw.kpis?.uniqueCustomers ?? raw.kpis?.unique_customers ?? raw.unique_customers ?? 0),
    },
    monthlyRevenue: (raw.monthlyRevenue ?? raw.monthly_revenue ?? []).map((item: any) => ({
      month: item.month ?? item.month_label ?? item.label ?? 'N/A',
      revenue: Number(item.revenue ?? item.value ?? 0),
    })),
    topSellers: (raw.topSellers ?? raw.top_sellers ?? []).map((item: any) => ({
      productId: item.productId ?? item.product_id,
      name: item.name,
      quantity: Number(item.quantity ?? 0),
    })),
    inventory: {
      green: Number(raw.inventory?.green ?? raw.green ?? 0),
      yellow: Number(raw.inventory?.yellow ?? raw.yellow ?? 0),
      red: Number(raw.inventory?.red ?? raw.red ?? 0),
    },
  });

  // =============================================================================
  // QUERY ENDPOINTS - All filtering/sorting/calculations done in backend
  // Frontend ONLY displays the results, no logic here
  // =============================================================================

  /**
   * Get books with filtering, sorting, searching - ALL done in backend
   */
  queryBooks(params: {
    search?: string;
    category?: string;
    stockFilter?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      category: params.category,
      stock_filter: params.stockFilter,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<AdminProduct[]>(`/query/books${query}`);
  }

  /**
   * Get non-books with filtering, sorting, searching - ALL done in backend
   */
  queryNonBooks(params: {
    search?: string;
    category?: string;
    stockFilter?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      category: params.category,
      stock_filter: params.stockFilter,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<AdminProduct[]>(`/query/non-books${query}`);
  }

  /**
   * Get authors with filtering and sorting - ALL done in backend
   */
  queryAuthors(params: {
    search?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<AuthorItem[]>(`/query/authors${query}`);
  }

  /**
   * Get publishers with filtering and sorting - ALL done in backend
   */
  queryPublishers(params: {
    search?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<PublisherItem[]>(`/query/publishers${query}`);
  }

  /**
   * Get manufacturers with filtering and sorting - ALL done in backend
   */
  queryManufacturers(params: {
    search?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<ManufacturerItem[]>(`/query/manufacturers${query}`);
  }

  /**
   * Get hardcopies with filtering and sorting - ALL done in backend
   */
  queryHardcopies(params: {
    search?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<HardcopyItem[]>(`/query/hardcopies${query}`);
  }

  /**
   * Get softcopies with filtering and sorting - ALL done in backend
   */
  querySoftcopies(params: {
    search?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<SoftcopyItem[]>(`/query/softcopies${query}`);
  }

  /**
   * Get vouchers with filtering and sorting - ALL done in backend
   */
  queryVouchers(params: {
    search?: string;
    statusFilter?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      status_filter: params.statusFilter,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<any[]>(`/query/vouchers${query}`);
  }

  /**
   * Get staff with filtering and sorting - ALL done in backend
   */
  queryStaff(params: {
    search?: string;
    roleFilter?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      role_filter: params.roleFilter,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<any[]>(`/query/staff${query}`);
  }

  /**
   * Get orders with filtering and sorting - ALL done in backend
   */
  queryOrders(params: {
    search?: string;
    statusFilter?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const query = this.buildQuery({
      search: params.search,
      status_filter: params.statusFilter,
      sort_by: params.sortBy,
      sort_dir: params.sortDir,
    });
    return this.request<any[]>(`/query/orders${query}`).then((rows) => rows.map(this.mapAdminOrderSummary));
  }

  /**
   * Calculate order totals - ALL calculation done in backend
   * Frontend just displays the formatted results
   */
  calculateOrderTotals(payload: {
    items: Array<{ productId: number; quantity: number }>;
    voucherId?: number | null;
  }): Promise<OrderCalculation> {
    return this.request<OrderCalculation>('/query/calculate-order', {
      method: 'POST',
      body: JSON.stringify({
        items: payload.items,
        voucher_id: payload.voucherId,
      }),
    });
  }
}

export const apiClient = new ApiClient();
