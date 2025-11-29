import type {
  AdminOrderSummary,
  AdminProduct,
  AdminDashboardSummary,
  AuthorItem,
  BookDetail,
  BookListResponse,
  BookSummary,
  CatalogFilters,
  CartSummary,
  CategorySummary,
  CheckoutPayload,
  CustomerProfile,
  HomeResponse,
  ManufacturerItem,
  HardcopyItem,
  SoftcopyItem,
  OrderSummary,
  PublisherItem,
  Review,
  StaffProfile,
  TokenResponse,
  UpsertProductPayload,
  VnPayConfirmResponse,
  VnPayInitResponse,
} from '../types';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000') {
    this.baseUrl = `${baseUrl.replace(/\/$/, '')}/api`;
  }

  private async request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
    const headers = new Headers(options.headers ?? {});
    headers.set('Content-Type', 'application/json');
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(`${this.baseUrl}${path}`, { ...options, headers });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'API request failed');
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

  // Auth
  loginCustomer(username: string, password: string) {
    return this.request<TokenResponse>('/auth/customer/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  registerCustomer(username: string, password: string, address?: string, birthdate?: string) {
    return this.request<TokenResponse>('/auth/customer/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, address, birthdate }),
    });
  }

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

  changeCustomerPassword(oldPassword: string, newPassword: string, token: string) {
    return this.request('/auth/customer/password', {
      method: 'POST',
      body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
    }, token);
  }

  changeStaffPassword(oldPassword: string, newPassword: string) {
    return this.request('/auth/staff/password', {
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

  private mapOrderItemDetail = (raw: any): OrderSummary['items'][number] => ({
    productId: raw.productId ?? raw.product_id,
    name: raw.name,
    quantity: raw.quantity,
    price: Number(raw.price ?? 0),
    categories: raw.categories ?? raw.category_names ?? [],
  });

  private mapShippingDetail = (raw: any): OrderSummary['shipping'] => (!raw ? null : ({
    shippingId: raw.shippingId ?? raw.shipping_id,
    address: raw.address,
    method: raw.method,
    status: raw.status,
    startDeliveryDate: raw.startDeliveryDate ?? raw.start_delivery_date ?? null,
    arrivalDate: raw.arrivalDate ?? raw.arrival_date ?? null,
  }));

  private mapPaymentDetail = (raw: any): OrderSummary['payment'] => (!raw ? null : ({
    paymentId: raw.paymentId ?? raw.payment_id,
    status: raw.status,
    transactionReference: raw.transactionReference ?? raw.transaction_reference,
    method: raw.method,
    provider: raw.provider,
    paidAt: raw.paidAt ?? raw.paid_at ?? null,
    invoiceId: raw.invoiceId ?? raw.invoice_id ?? null,
  }));

  private mapOrderSummary = (raw: any): OrderSummary => ({
    orderId: raw.orderId ?? raw.order_id,
    orderStatus: raw.orderStatus ?? raw.order_status,
    orderDate: raw.orderDate ?? raw.order_date,
    customerName: raw.customerName ?? raw.customer_name,
    total: Number(raw.total ?? raw.order_total ?? 0),
    discount: Number(raw.discount ?? raw.discount_amount ?? 0),
    voucherId: raw.voucherId ?? raw.voucher_id ?? null,
    items: (raw.items ?? raw.order_items ?? []).map(this.mapOrderItemDetail),
    shipping: this.mapShippingDetail(raw.shipping ?? raw.shipping_detail),
    payment: this.mapPaymentDetail(raw.payment ?? raw.payment_detail),
    isCompleted: Boolean(raw.is_successful ?? raw.isCompleted ?? false),
  });

  private mapCartItem = (raw: any): CartSummary['items'][number] => ({
    productId: raw.productId ?? raw.product_id ?? raw.id,
    name: raw.name ?? raw.product_name ?? 'Product',
    quantity: Number(raw.quantity ?? raw.qty ?? 0),
    price: Number(raw.price ?? raw.unit_price ?? 0),
    subtotal: Number(raw.subtotal ?? raw.sub_total ?? (Number(raw.price ?? 0) * Number(raw.quantity ?? 0))),
    authors: raw.authors ?? raw.author_names ?? [],
    categories: raw.categories ?? raw.category_names ?? [],
  });

  private mapCartSummary = (raw: any): CartSummary => ({
    items: (raw.items ?? raw.cart_items ?? []).map(this.mapCartItem),
    subtotal: Number(raw.subtotal ?? raw.sub_total ?? 0),
    shipping: Number(raw.shipping ?? raw.shipping_fee ?? 0),
    tax: Number(raw.tax ?? raw.tax_amount ?? 0),
    discount: Number(raw.discount ?? raw.discount_amount ?? 0),
    total: Number(raw.total ?? raw.order_total ?? 0),
    voucherId: raw.voucherId ?? raw.voucher_id ?? null,
    shippingMethod: raw.shipping_method ?? raw.shippingMethod ?? null,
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

  deletePublisher(publisherId: number) {
    return this.request(`/publishers/${publisherId}`, { method: 'DELETE' });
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

  getBooks(params: {
    categories?: string[];
    publisher?: string;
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
      publisher: params.publisher,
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

  submitReview(productId: number, payload: { rating: number; content?: string }, token: string) {
    return this.request<any>(
      `/books/${productId}/reviews`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    ).then(this.mapReview);
  }

  getRelatedBooks(productId: number) {
    return this.request<any[]>(`/books/${productId}/related`).then((rows) => rows.map(this.mapBookSummary));
  }

  // Profile
  getProfile(token: string) {
    return this.request<CustomerProfile>('/profile', {}, token);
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

  updateProfile(
    payload: { fullName?: string | null; email?: string | null; defaultAddress?: string | null; birthdate?: string | null; phones: string[] },
    token: string,
  ) {
    return this.request<CustomerProfile>(`/profile`, {
      method: 'PUT',
      body: JSON.stringify({
        full_name: payload.fullName,
        email: payload.email,
        default_address: payload.defaultAddress,
        birthdate: payload.birthdate,
        phones: payload.phones,
      }),
    }, token);
  }

  getProfileOrders(token: string) {
    return this.request<any[]>('/profile/orders', {}, token).then((rows) => rows.map(this.mapOrderSummary));
  }

  getProfileReviews(token: string) {
    return this.request<any[]>('/profile/reviews', {}, token).then((rows) => rows.map(this.mapReview));
  }

  deleteReview(reviewId: number, token: string) {
    return this.request(`/profile/reviews/${reviewId}`, { method: 'DELETE' }, token);
  }

  // Cart
  getCart(token: string, options?: { voucherId?: number; shippingMethod?: string }) {
    const query = new URLSearchParams();
    if (options?.voucherId !== undefined) query.set('voucher_id', String(options.voucherId));
    if (options?.shippingMethod) query.set('shipping_method', options.shippingMethod);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<any>(`/cart${qs}`, {}, token).then(this.mapCartSummary);
  }

  getCustomerVouchers(token: string) {
    return this.request<any[]>('/cart/vouchers', {}, token).then((rows) =>
      rows.map((row) => ({
        voucherId: row.voucher_id ?? row.voucherId,
        code: row.code,
        discountPercentage: Number(row.discount_percentage ?? row.discountPercentage ?? 0),
        expirationDate: row.expiration_date ?? row.expirationDate,
        quantity: row.quantity ?? 0,
        isExpired: Boolean(row.is_expired ?? row.isExpired ?? false),
      })),
    );
  }

  addCartItem(productId: number, quantity: number, token: string) {
    return this.request<any>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, quantity }),
    }, token).then(this.mapCartSummary);
  }

  updateCartItem(productId: number, quantity: number, token: string) {
    return this.request<any>(`/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ product_id: productId, quantity }),
    }, token).then(this.mapCartSummary);
  }

  removeCartItem(productId: number, token: string) {
    return this.request<any>(`/cart/items/${productId}`, {
      method: 'DELETE',
    }, token).then(this.mapCartSummary);
  }

  checkout(payload: CheckoutPayload, token: string) {
    const body = JSON.stringify({
      shipping: {
        full_name: payload.shipping.fullName,
        email: payload.shipping.email,
        phone: payload.shipping.phone,
        address: payload.shipping.address,
        city: payload.shipping.city,
        state: payload.shipping.state,
        postal_code: payload.shipping.postalCode,
        country: payload.shipping.country,
        method: payload.shipping.method,
      },
      payment: {
        method: payload.payment.method,
        provider: payload.payment.provider,
        transaction_reference: payload.payment.transactionReference,
        invoice_id: payload.payment.invoiceId,
      },
      voucher_id: payload.voucherId,
    });
    return this.request<any>('/cart/checkout', { method: 'POST', body }, token).then(this.mapOrderSummary);
  }

  async createVnPayPaymentLink(
    payload: {
      bankCode?: string;
      locale?: string;
      transactionReference?: string;
      orderInfo?: string;
      voucherId?: number;
      shippingMethod?: string;
    },
    token: string,
  ): Promise<VnPayInitResponse> {
    const body = JSON.stringify({
      bank_code: payload.bankCode,
      locale: payload.locale,
      transaction_reference: payload.transactionReference,
      order_info: payload.orderInfo,
      voucher_id: payload.voucherId,
      shipping_method: payload.shippingMethod,
    });
    const response = await this.request<{ payment_url: string; transaction_reference: string; amount: number }>(
      '/cart/vnpay/url',
      { method: 'POST', body },
      token,
    );
    return {
      paymentUrl: response.payment_url ?? (response as any).paymentUrl,
      transactionReference: response.transaction_reference ?? (response as any).transactionReference,
      amount: response.amount,
    };
  }

  async createOrderVnPayPaymentLink(
    orderId: number,
    payload: { bankCode?: string; locale?: string; transactionReference?: string; orderInfo?: string },
    token: string,
  ): Promise<VnPayInitResponse> {
    const body = JSON.stringify({
      bank_code: payload.bankCode,
      locale: payload.locale,
      transaction_reference: payload.transactionReference,
      order_info: payload.orderInfo,
    });
    const response = await this.request<{ payment_url: string; transaction_reference: string; amount: number }>(
      `/cart/orders/${orderId}/vnpay/url`,
      { method: 'POST', body },
      token,
    );
    return {
      paymentUrl: response.payment_url ?? (response as any).paymentUrl,
      transactionReference: response.transaction_reference ?? (response as any).transactionReference,
      amount: response.amount,
    };
  }

  getOrder(orderId: number, token: string) {
    return this.request<any>(`/cart/orders/${orderId}`, {}, token).then(this.mapOrderSummary);
  }

  confirmVnPayPayment(payload: Record<string, string>, token: string) {
    return this.request<VnPayConfirmResponse>('/cart/vnpay/confirm', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, token);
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

  deleteAdminProduct(productId: number) {
    return this.request(`/admin/products/${productId}`, { method: 'DELETE' });
  }

  getAdminOrders() {
    return this.request<any[]>('/admin/orders', {}).then((rows) => rows.map(this.mapAdminOrderSummary));
  }

  getAdminDashboardSummary() {
    return this.request<any>('/admin/dashboard/summary', {}).then(this.mapAdminDashboardSummary);
  }

  // Staff
  getAdminStaff(token: string) {
    return this.request<any[]>('/admin/staff', {}, token);
  }

  createAdminStaff(payload: { staff_id: string; full_name: string; username: string; email?: string; password: string; role: string; salary: number }, token: string) {
    return this.request<any>('/admin/staff', { method: 'POST', body: JSON.stringify(payload) }, token);
  }

  updateAdminStaff(
    staffId: string,
    payload: { email?: string; password?: string; full_name?: string; role?: string; salary?: number },
    token: string,
  ) {
    return this.request<any>(`/admin/staff/${staffId}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
  }

  deleteAdminStaff(staffId: string, token: string) {
    return this.request(`/admin/staff/${staffId}`, { method: 'DELETE' }, token);
  }

  // Reviews moderation
  getAdminReviews(token: string) {
    return this.request<any[]>('/admin/reviews', {}, token);
  }

  deleteAdminReview(reviewId: number, token: string) {
    return this.request(`/admin/reviews/${reviewId}`, { method: 'DELETE' }, token);
  }

  getAdminCustomers(token: string) {
    return this.request<any[]>('/admin/customers', {}, token);
  }

  deleteAdminCustomer(customerId: number, token: string) {
    return this.request(`/admin/customers/${customerId}`, { method: 'DELETE' }, token);
  }

  updateAdminOrderStatus(orderId: number, status: string, token: string) {
    return this.request<any>(`/admin/orders/${orderId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }, token).then(this.mapAdminOrderSummary);
  }

  getAdminVouchers(token: string) {
    return this.request<any[]>('/admin/vouchers', {}, token).then((rows) =>
      rows.map((row) => ({
        voucherId: row.voucher_id ?? row.voucherId,
        code: row.code,
        expirationDate: row.expiration_date ?? row.expirationDate,
        discountPercentage: Number(row.discount_percentage ?? row.discountPercentage ?? 0),
        dateIssued: row.date_issued ?? row.dateIssued,
      })),
    );
  }

  createAdminVoucher(payload: { code: string; expirationDate?: string; discountPercentage: number; dateIssued?: string }, token: string) {
    return this.request<any>('/admin/vouchers', {
      method: 'POST',
      body: JSON.stringify({
        code: payload.code,
        expiration_date: payload.expirationDate,
        discount_percentage: payload.discountPercentage,
        date_issued: payload.dateIssued,
      }),
    }, token);
  }

  updateAdminVoucher(
    voucherId: number,
    payload: { code?: string | null; expirationDate?: string | null; discountPercentage?: number | null; dateIssued?: string | null },
    token: string,
  ) {
    return this.request<any>(`/admin/vouchers/${voucherId}`, {
      method: 'PUT',
      body: JSON.stringify({
        code: payload.code,
        expiration_date: payload.expirationDate,
        discount_percentage: payload.discountPercentage,
        date_issued: payload.dateIssued,
      }),
    }, token);
  }

  deleteAdminVoucher(voucherId: number, token: string) {
    return this.request(`/admin/vouchers/${voucherId}`, { method: 'DELETE' }, token);
  }

  private transformProductPayload(payload: UpsertProductPayload) {
    return {
      name: payload.name,
      description: payload.description,
      price: payload.price,
      stock_quantity: payload.stockQuantity,
      tax_id_number: payload.taxIdNumber,
      product_type: payload.productType,
      publisher_id: payload.publisherId,
      isbn: payload.isbn,
      publication_date: payload.publicationDate,
      edition: payload.edition,
      author_ids: payload.authorIds,
      categories: payload.categories,
      is_hardcopy: payload.isHardcopy,
      hardcopy_binding: payload.hardcopyBinding,
      hardcopy_size: payload.hardcopySize,
      hardcopy_print_edition: payload.hardcopyPrintEdition,
      has_softcopy: payload.hasSoftcopy,
      softcopy_license_key: payload.softcopyLicenseKey,
      softcopy_file_format: payload.softcopyFileFormat,
      non_book_type: payload.nonBookType,
      non_book_material: payload.nonBookMaterial,
      non_book_brand: payload.nonBookBrand,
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
      paymentProvider: raw.paymentProvider ?? raw.payment_provider ?? raw.payment?.provider ?? null,
      paymentBank: raw.paymentBank ?? raw.payment_bank ?? raw.payment?.bank ?? null,
      transactionReference: raw.transactionReference ?? raw.transaction_reference ?? raw.payment?.transaction_reference ?? null,
      shippingAddress: raw.shippingAddress ?? raw.shipping_address ?? raw.shipping?.address ?? null,
      shippingMethod: raw.shippingMethod ?? raw.shipping_method ?? raw.shipping?.method ?? null,
      itemCount: Number(raw.itemCount ?? raw.item_count ?? raw.items?.length ?? 0),
      itemsTotal: Number(raw.itemsTotal ?? raw.items_total ?? raw.total ?? 0),
      items: Array.isArray(rawItems) ? rawItems.map(this.mapAdminOrderItem) : [],
    };
  };

  private mapAdminDashboardSummary = (raw: any): AdminDashboardSummary => ({
    kpis: {
      revenue: Number(raw.kpis?.revenue ?? raw.revenue ?? 0),
      totalOrders: Number(raw.kpis?.totalOrders ?? raw.kpis?.total_orders ?? raw.total_orders ?? 0),
      totalBooks: Number(raw.kpis?.totalBooks ?? raw.kpis?.total_books ?? raw.total_books ?? 0),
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
}

export const apiClient = new ApiClient();
