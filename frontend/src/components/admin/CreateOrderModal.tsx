import { useState, useEffect } from 'react';
import type { AdminProduct, CreateOrderPayload, CustomerOption, OrderItemInput } from '../../types';
import { apiClient } from '../../services/ApiClient';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onOrderCreated: () => void;
}

interface VoucherOption {
  voucherId: number;
  code: string;
  discountPercentage: number;
}

export default function CreateOrderModal({ isOpen, onClose, onOrderCreated }: Props) {
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [vouchers, setVouchers] = useState<VoucherOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [selectedItems, setSelectedItems] = useState<OrderItemInput[]>([]);
  const [voucherId, setVoucherId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'in_person'>('online');
  const [paymentProvider, setPaymentProvider] = useState('Momo');
  const [shippingMethod, setShippingMethod] = useState<'Standard' | 'Express'>('Standard');
  const [shippingAddress, setShippingAddress] = useState('');
  const [markCompleted, setMarkCompleted] = useState(true);

  // Product selection
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (customerId) {
      const customer = customers.find((c) => c.customerId === customerId);
      if (customer?.defaultAddress) {
        setShippingAddress(customer.defaultAddress);
      }
    }
  }, [customerId, customers]);

  const loadData = async () => {
    try {
      const [customersData, productsData, vouchersData] = await Promise.all([
        apiClient.getAdminCustomersForOrder(),
        apiClient.getAdminProducts(),
        apiClient.getAdminVouchers(),
      ]);
      setCustomers(customersData);
      setProducts(productsData);
      setVouchers(vouchersData);
    } catch (err) {
      setError('Failed to load data');
    }
  };

  const handleAddProduct = () => {
    if (!selectedProductId || selectedQuantity < 1) return;

    const product = products.find((p) => p.productId === selectedProductId);
    if (!product) return;

    const existingIndex = selectedItems.findIndex((item) => item.productId === selectedProductId);
    if (existingIndex >= 0) {
      const updated = [...selectedItems];
      updated[existingIndex].quantity += selectedQuantity;
      setSelectedItems(updated);
    } else {
      setSelectedItems([...selectedItems, { productId: selectedProductId, quantity: selectedQuantity }]);
    }

    setSelectedProductId(null);
    setSelectedQuantity(1);
    setShowProductPicker(false);
  };

  const handleRemoveProduct = (productId: number) => {
    setSelectedItems(selectedItems.filter((item) => item.productId !== productId));
  };

  const calculateSubtotal = () => {
    let total = 0;
    for (const item of selectedItems) {
      const product = products.find((p) => p.productId === item.productId);
      if (product) {
        total += product.price * item.quantity;
      }
    }
    return total;
  };

  const calculateTotal = () => {
    let total = calculateSubtotal();
    if (voucherId) {
      const voucher = vouchers.find((v) => v.voucherId === voucherId);
      if (voucher) {
        total = total * (1 - voucher.discountPercentage / 100);
      }
    }
    return total;
  };

  const handleSubmit = async () => {
    if (!customerId || selectedItems.length === 0) {
      setError('Please select a customer and add at least one product');
      return;
    }

    const staffId = localStorage.getItem('staffId');
    if (!staffId) {
      setError('No staff ID found. Please login again.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload: CreateOrderPayload = {
        customerId,
        staffId,
        voucherId: voucherId,
        items: selectedItems,
        paymentMethod,
        paymentProvider: paymentMethod === 'online' ? paymentProvider : undefined,
        shippingAddress: shippingAddress || undefined,
        shippingMethod,
        markCompleted,
      };

      await apiClient.createAdminOrder(payload);
      onOrderCreated();
      resetForm();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCustomerId(null);
    setSelectedItems([]);
    setVoucherId(null);
    setPaymentMethod('online');
    setPaymentProvider('Momo');
    setShippingMethod('Standard');
    setShippingAddress('');
    setMarkCompleted(true);
    setError(null);
  };

  if (!isOpen) return null;

  const selectedCustomer = customers.find((c) => c.customerId === customerId);
  const selectedVoucher = vouchers.find((v) => v.voucherId === voucherId);

  return (
    <div 
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '20px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        maxWidth: '900px',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '24px 32px',
          color: 'white',
        }}>
          <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '28px' }}>🛒</span>
            Create New Order
          </h2>
          <p style={{ margin: '8px 0 0', opacity: 0.9, fontSize: '14px' }}>
            Place an order on behalf of a customer
          </p>
        </div>

        {/* Body */}
        <div style={{ padding: '32px', overflowY: 'auto', flex: 1 }}>
          {error && (
            <div style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              padding: '14px 18px',
              borderRadius: '12px',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '24px',
            }}>
              <span style={{ fontSize: '18px' }}>⚠️</span>
              {error}
            </div>
          )}

          {/* Customer Selection */}
          <div style={{ marginBottom: '28px' }}>
            <div style={{
              fontSize: '13px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              color: '#64748b',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <span>👤</span> Customer Information
            </div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>
              Select Customer<span style={{ color: '#ef4444', marginLeft: '4px' }}>*</span>
            </label>
            <select
              value={customerId ?? ''}
              onChange={(e) => setCustomerId(e.target.value ? Number(e.target.value) : null)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '2px solid #e5e7eb',
                fontSize: '15px',
                backgroundColor: '#f9fafb',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="">Choose a customer...</option>
              {customers.map((customer) => (
                <option key={customer.customerId} value={customer.customerId}>
                  {customer.fullName} — {customer.email}
                </option>
              ))}
            </select>
            {selectedCustomer && (
              <div style={{ marginTop: '12px', padding: '12px 16px', backgroundColor: '#f0f9ff', borderRadius: '10px', fontSize: '14px', color: '#0369a1' }}>
                📍 Default Address: {selectedCustomer.defaultAddress || 'Not set'}
              </div>
            )}
          </div>

          {/* Products Section */}
          <div style={{ marginBottom: '28px' }}>
            <div style={{
              fontSize: '13px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              color: '#64748b',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <span>📦</span> Order Items
            </div>

            {selectedItems.length > 0 && (
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                marginBottom: '16px',
              }}>
                <thead>
                  <tr style={{
                    backgroundColor: '#f1f5f9',
                    fontSize: '12px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    color: '#64748b',
                  }}>
                    <th style={{ padding: '14px 16px', textAlign: 'left' }}>Product</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', width: '100px' }}>Qty</th>
                    <th style={{ padding: '14px 16px', textAlign: 'right', width: '140px' }}>Unit Price</th>
                    <th style={{ padding: '14px 16px', textAlign: 'right', width: '140px' }}>Subtotal</th>
                    <th style={{ padding: '14px 16px', width: '60px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {selectedItems.map((item) => {
                    const product = products.find((p) => p.productId === item.productId);
                    const subtotal = (product?.price ?? 0) * item.quantity;
                    return (
                      <tr key={item.productId} style={{ backgroundColor: 'white' }}>
                        <td style={{ padding: '14px 16px', borderBottom: '1px solid #e5e7eb', fontWeight: 500 }}>
                          {product?.name ?? `Product #${item.productId}`}
                        </td>
                        <td style={{ padding: '14px 16px', borderBottom: '1px solid #e5e7eb', textAlign: 'center' }}>
                          <span style={{ 
                            backgroundColor: '#e0e7ff', 
                            color: '#4338ca', 
                            padding: '4px 12px', 
                            borderRadius: '20px',
                            fontWeight: 600,
                            fontSize: '13px'
                          }}>
                            {item.quantity}
                          </span>
                        </td>
                        <td style={{ padding: '14px 16px', borderBottom: '1px solid #e5e7eb', textAlign: 'right', color: '#64748b' }}>
                          {(product?.price ?? 0).toLocaleString('vi-VN')} ₫
                        </td>
                        <td style={{ padding: '14px 16px', borderBottom: '1px solid #e5e7eb', textAlign: 'right', fontWeight: 600, color: '#059669' }}>
                          {subtotal.toLocaleString('vi-VN')} ₫
                        </td>
                        <td style={{ padding: '14px 16px', borderBottom: '1px solid #e5e7eb', textAlign: 'center' }}>
                          <button
                            onClick={() => handleRemoveProduct(item.productId)}
                            style={{
                              background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                              color: 'white',
                              border: 'none',
                              borderRadius: '8px',
                              width: '32px',
                              height: '32px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '16px',
                            }}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {showProductPicker ? (
              <div style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-end',
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
              }}>
                <div style={{ flex: 2 }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>Product</label>
                  <select
                    value={selectedProductId ?? ''}
                    onChange={(e) => setSelectedProductId(e.target.value ? Number(e.target.value) : null)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '2px solid #e5e7eb',
                      fontSize: '15px',
                      backgroundColor: 'white',
                      outline: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="">Select product...</option>
                    {products
                      .filter((p) => p.stockQuantity > 0)
                      .map((product) => (
                        <option key={product.productId} value={product.productId}>
                          {product.name} — {product.price.toLocaleString('vi-VN')} ₫ (Stock: {product.stockQuantity})
                        </option>
                      ))}
                  </select>
                </div>
                <div style={{ width: '100px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={selectedQuantity}
                    onChange={(e) => setSelectedQuantity(Math.max(1, Number(e.target.value)))}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '2px solid #e5e7eb',
                      fontSize: '15px',
                      backgroundColor: 'white',
                      outline: 'none',
                      textAlign: 'center',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <button
                  onClick={handleAddProduct}
                  disabled={!selectedProductId}
                  style={{
                    padding: '12px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    background: selectedProductId ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : '#d1d5db',
                    color: 'white',
                    fontWeight: 600,
                    cursor: selectedProductId ? 'pointer' : 'not-allowed',
                  }}
                >
                  ✓ Add
                </button>
                <button
                  onClick={() => setShowProductPicker(false)}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    border: '1px solid #e5e7eb',
                    background: 'white',
                    color: '#6b7280',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowProductPicker(true)}
                style={{
                  width: '100%',
                  padding: '16px',
                  borderRadius: '12px',
                  border: '2px dashed #d1d5db',
                  backgroundColor: 'transparent',
                  color: '#6b7280',
                  fontSize: '15px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <span style={{ fontSize: '20px' }}>+</span> Add Product
              </button>
            )}
          </div>

          {/* Voucher */}
          <div style={{ marginBottom: '28px' }}>
            <div style={{
              fontSize: '13px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              color: '#64748b',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <span>🎟️</span> Discount
            </div>
            <select
              value={voucherId ?? ''}
              onChange={(e) => setVoucherId(e.target.value ? Number(e.target.value) : null)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '2px solid #e5e7eb',
                fontSize: '15px',
                backgroundColor: '#f9fafb',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="">No voucher applied</option>
              {vouchers.map((voucher) => (
                <option key={voucher.voucherId} value={voucher.voucherId}>
                  {voucher.code} — {voucher.discountPercentage}% off
                </option>
              ))}
            </select>
          </div>

          {/* Payment & Shipping */}
          <div style={{ marginBottom: '28px' }}>
            <div style={{
              fontSize: '13px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              color: '#64748b',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <span>💳</span> Payment & Shipping
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'online' | 'in_person')}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '2px solid #e5e7eb',
                    fontSize: '15px',
                    backgroundColor: '#f9fafb',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="online">💳 Online Payment</option>
                  <option value="in_person">🏪 In Person</option>
                </select>
              </div>

              {paymentMethod === 'online' && (
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>Provider</label>
                  <select
                    value={paymentProvider}
                    onChange={(e) => setPaymentProvider(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '2px solid #e5e7eb',
                      fontSize: '15px',
                      backgroundColor: '#f9fafb',
                      outline: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="Momo">Momo</option>
                    <option value="VNPay">VNPay</option>
                    <option value="ZaloPay">ZaloPay</option>
                  </select>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>Shipping Method</label>
                <select
                  value={shippingMethod}
                  onChange={(e) => setShippingMethod(e.target.value as 'Standard' | 'Express')}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '2px solid #e5e7eb',
                    fontSize: '15px',
                    backgroundColor: '#f9fafb',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="Standard">📦 Standard Delivery</option>
                  <option value="Express">🚀 Express Delivery</option>
                </select>
              </div>
            </div>

            <div style={{ marginTop: '20px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>Shipping Address</label>
              <input
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Enter shipping address or leave blank for customer's default"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '2px solid #e5e7eb',
                  fontSize: '15px',
                  backgroundColor: '#f9fafb',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Mark Completed */}
          <div style={{ marginBottom: '28px' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '16px 20px',
              backgroundColor: markCompleted ? '#f0fdf4' : '#f9fafb',
              borderRadius: '12px',
              border: `2px solid ${markCompleted ? '#bbf7d0' : '#e5e7eb'}`,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}>
              <input
                type="checkbox"
                checked={markCompleted}
                onChange={(e) => setMarkCompleted(e.target.checked)}
                style={{
                  width: '20px',
                  height: '20px',
                  accentColor: '#667eea',
                  cursor: 'pointer',
                }}
              />
              <div>
                <div style={{ fontWeight: 600, color: markCompleted ? '#166534' : '#374151' }}>Mark as Completed</div>
                <div style={{ fontSize: '13px', color: markCompleted ? '#15803d' : '#6b7280', marginTop: '2px' }}>
                  Payment received and order ready for delivery
                </div>
              </div>
            </label>
          </div>

          {/* Order Total */}
          {selectedItems.length > 0 && (
            <div style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              borderRadius: '16px',
              padding: '24px',
              color: 'white',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                  <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '4px' }}>Order Total</div>
                  <div style={{ fontSize: '32px', fontWeight: 700 }}>
                    {calculateTotal().toLocaleString('vi-VN')} ₫
                  </div>
                  {selectedVoucher && (
                    <div style={{ marginTop: '8px', fontSize: '14px', opacity: 0.9 }}>
                      🎉 Voucher applied: -{selectedVoucher.discountPercentage}% 
                      (Saved {(calculateSubtotal() - calculateTotal()).toLocaleString('vi-VN')} ₫)
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right', opacity: 0.9 }}>
                  <div style={{ fontSize: '14px' }}>{selectedItems.length} item(s)</div>
                  <div style={{ fontSize: '13px' }}>
                    {selectedItems.reduce((sum, item) => sum + item.quantity, 0)} unit(s)
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '20px 32px',
          backgroundColor: '#f9fafb',
          borderTop: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px',
        }}>
          <button
            onClick={() => {
              resetForm();
              onClose();
            }}
            style={{
              padding: '12px 24px',
              borderRadius: '12px',
              border: '2px solid #e5e7eb',
              backgroundColor: 'white',
              color: '#374151',
              fontSize: '15px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !customerId || selectedItems.length === 0}
            style={{
              padding: '12px 32px',
              borderRadius: '12px',
              border: 'none',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              fontSize: '15px',
              fontWeight: 600,
              cursor: loading || !customerId || selectedItems.length === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              opacity: loading || !customerId || selectedItems.length === 0 ? 0.6 : 1,
            }}
          >
            {loading ? (
              <>
                <span style={{ 
                  display: 'inline-block', 
                  width: '16px', 
                  height: '16px', 
                  border: '2px solid rgba(255,255,255,0.3)', 
                  borderTopColor: 'white',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                }} />
                Creating...
              </>
            ) : (
              <>
                <span>✓</span> Create Order
              </>
            )}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
