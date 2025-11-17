export const formatCurrency = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', minimumFractionDigits: 0 }).format(value);

export const formatRating = (rating: number) => rating.toFixed(1);

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));

