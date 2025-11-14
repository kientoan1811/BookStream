import type {
  AdminProduct,
  BookDetail,
  BookListResponse,
  BookSummary,
  CartSummary,
  CategorySummary,
  CheckoutPayload,
  CustomerProfile,
  HomeResponse,
  OrderSummary,
  Review,
  TokenResponse,
  UpsertProductPayload,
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
    return this.request<TokenResponse>('/auth/staff/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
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
    isbn: raw.isbn ?? null,
    publicationDate: raw.publicationDate ?? raw.publication_date ?? null,
    edition: raw.edition ?? null,
    publisher: raw.publisher ?? raw.publisher_name ?? null,
    manufacturer: raw.manufacturer ?? raw.tax_id_number ?? null,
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
          community: data.community ?? { title: '', description: '', cta: '' },
        }) as HomeResponse,
    );
  }

  getCategories() {
    return this.request<any[]>('/categories').then((rows) => rows.map(this.mapCategorySummary));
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
    return this.request<any>(`/books${query}`).then((data) => ({
      ...data,
      items: (data.items ?? []).map(this.mapBookSummary),
    }) as BookListResponse);
  }

  getBook(productId: number) {
    return this.request<any>(`/books/${productId}`).then(this.mapBookDetail);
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

  updateProfile(payload: { address?: string | null; birthdate?: string | null; phones: string[] }, token: string) {
    return this.request<CustomerProfile>(`/profile`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }, token);
  }

  getProfileOrders(token: string) {
    return this.request<OrderSummary[]>('/profile/orders', {}, token);
  }

  getProfileReviews(token: string) {
    return this.request<Review[]>('/profile/reviews', {}, token);
  }

  deleteReview(reviewId: number, token: string) {
    return this.request(`/profile/reviews/${reviewId}`, { method: 'DELETE' }, token);
  }

  // Cart
  getCart(token: string) {
    return this.request<CartSummary>('/cart', {}, token);
  }

  addCartItem(productId: number, quantity: number, token: string) {
    return this.request<CartSummary>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, quantity }),
    }, token);
  }

  updateCartItem(productId: number, quantity: number, token: string) {
    return this.request<CartSummary>(`/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ product_id: productId, quantity }),
    }, token);
  }

  removeCartItem(productId: number, token: string) {
    return this.request<CartSummary>(`/cart/items/${productId}`, {
      method: 'DELETE',
    }, token);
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
    return this.request<OrderSummary>('/cart/checkout', { method: 'POST', body }, token);
  }

  getOrder(orderId: number, token: string) {
    return this.request<OrderSummary>(`/cart/orders/${orderId}`, {}, token);
  }

  // Admin
  getAdminProducts(token: string) {
    return this.request<AdminProduct[]>('/admin/products', {}, token);
  }

  createAdminProduct(payload: UpsertProductPayload, token: string) {
    return this.request<AdminProduct>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(this.transformProductPayload(payload)),
    }, token);
  }

  updateAdminProduct(productId: number, payload: UpsertProductPayload, token: string) {
    return this.request<AdminProduct>(`/admin/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(this.transformProductPayload(payload)),
    }, token);
  }

  deleteAdminProduct(productId: number, token: string) {
    return this.request(`/admin/products/${productId}`, { method: 'DELETE' }, token);
  }

  private transformProductPayload(payload: UpsertProductPayload) {
    return {
      name: payload.name,
      description: payload.description,
      price: payload.price,
      stock_quantity: payload.stockQuantity,
      tax_id_number: payload.taxIdNumber,
      product_type: payload.productType,
      publisher_name: payload.publisherName,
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
      softcopy_license: payload.softcopyLicense,
      softcopy_file_format: payload.softcopyFileFormat,
      non_book_type: payload.nonBookType,
      non_book_material: payload.nonBookMaterial,
      non_book_brand: payload.nonBookBrand,
    };
  }
}

export const apiClient = new ApiClient();
