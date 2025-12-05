import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { apiClient } from '../../services/ApiClient';
import type { ManufacturerItem } from '../../types';

// Helper function to determine if we should show a user-friendly error
const getFriendlyError = (err: any): string | null => {
  const message = err?.response?.data?.detail || err?.message || '';
  
  // Don't show friendly error for missing/required field checks (these have inline validation)
  const requiredPatterns = [
    /required/i,
    /missing/i,
    /cannot be null/i,
    /cannot be empty/i,
    /must be provided/i,
    /is required/i,
  ];
  
  for (const pattern of requiredPatterns) {
    if (pattern.test(message)) {
      return null; // Don't show toast for required field errors
    }
  }
  
  // Show friendly error for constraint/validation errors
  const constraintPatterns = [
    { pattern: /duplicate/i, message: 'This item already exists' },
    { pattern: /unique constraint/i, message: 'A record with these details already exists' },
    { pattern: /foreign key/i, message: 'Referenced item does not exist' },
    { pattern: /check constraint/i, message: 'Invalid value provided' },
    { pattern: /out of range/i, message: 'Value is out of acceptable range' },
  ];
  
  for (const { pattern, message: friendlyMsg } of constraintPatterns) {
    if (pattern.test(message)) {
      return friendlyMsg;
    }
  }
  
  // Return the original message for other errors
  return message || 'An unexpected error occurred';
};

// Types
interface Manufacturer {
  id: string;
  name: string;
  address: string;
}

interface Category {
  id: number;
  name: string;
}

interface NonBookFormData {
  // General Information
  name: string;
  description: string;
  price: number | '';
  stockQuantity: number | '';
  // Manufacturer
  manufacturerId: string | null;
  manufacturerName: string;
  taxIdNumber: string;
  // Non-Book Details
  nonBookType: string;
  nonBookMaterial: string;
  nonBookBrand: string;
  categories: string[];
}

const initialFormData: NonBookFormData = {
  name: '',
  description: '',
  price: '' as any,
  stockQuantity: '' as any,
  manufacturerId: null,
  manufacturerName: '',
  taxIdNumber: '',
  nonBookType: '',
  nonBookMaterial: '',
  nonBookBrand: '',
  categories: [],
};

interface AddNonBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: NonBookFormData) => Promise<boolean>;
  initialData?: Partial<NonBookFormData>;
  mode?: 'add' | 'edit';
}

// Searchable Dropdown Component
interface SearchableDropdownProps {
  label: string;
  value: string;
  onChange: (value: string, item?: any) => void;
  items: { id: string | number; title: string; subtitle: string }[];
  placeholder?: string;
  required?: boolean;
  // New props for create flow
  onCreateClick?: (name: string) => void;
  isCreating?: boolean;
  createdEntity?: { id: string | number; name: string } | null;
  entityType?: string;
}

const SearchableDropdown = ({ 
  label, value, onChange, items, placeholder, required,
  onCreateClick, isCreating, createdEntity, entityType
}: SearchableDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState(value);
  const [pendingCreate, setPendingCreate] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearch(value);
  }, [value]);

  useEffect(() => {
    if (createdEntity) {
      setPendingCreate(null);
    }
  }, [createdEntity]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredItems = items.filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(search.toLowerCase())
  );

  const showCreateOption = search.trim() && !filteredItems.some((item) => item.title.toLowerCase() === search.toLowerCase());
  const isCreatePending = pendingCreate !== null && !createdEntity;

  return (
    <div className="form-field" ref={dropdownRef}>
      <label>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      <div style={{ position: 'relative' }}>
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setIsOpen(true);
            setPendingCreate(null);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
        />
        {isOpen && (
          <div className="dropdown-menu">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="dropdown-item"
                onClick={() => {
                  setSearch(item.title);
                  onChange(item.title, item);
                  setIsOpen(false);
                  setPendingCreate(null);
                }}
              >
                <div className="dropdown-item-content">
                  <div className="dropdown-item-title">{item.title}</div>
                  <div className="dropdown-item-subtitle">{item.subtitle}</div>
                </div>
                <span className="dropdown-item-badge">{item.id}</span>
              </div>
            ))}
            {showCreateOption && (
              <div
                className="dropdown-item dropdown-item-create"
                onClick={() => {
                  setPendingCreate(search);
                  onChange(search, null);
                  setIsOpen(false);
                }}
              >
                <span style={{ color: 'var(--brand-blue)', fontWeight: 600 }}>+ Create '{search}'</span>
              </div>
            )}
            {filteredItems.length === 0 && !showCreateOption && (
              <div className="dropdown-item-empty">No results found</div>
            )}
          </div>
        )}
      </div>
      {/* Create button or Created indicator */}
      {isCreatePending && onCreateClick && (
        <button
          type="button"
          onClick={() => onCreateClick(pendingCreate!)}
          disabled={isCreating}
          style={{
            marginTop: 8,
            padding: '8px 16px',
            borderRadius: 8,
            border: 'none',
            background: 'var(--brand-blue, #2563eb)',
            color: '#fff',
            cursor: isCreating ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 600,
            opacity: isCreating ? 0.7 : 1,
          }}
        >
          {isCreating ? 'Creating...' : `Create New ${entityType || label}`}
        </button>
      )}
      {createdEntity && (
        <div
          style={{
            marginTop: 8,
            padding: '8px 16px',
            borderRadius: 8,
            background: '#dcfce7',
            color: '#166534',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 6L9 17l-5-5" />
          </svg>
          {entityType || label} Created
        </div>
      )}
    </div>
  );
};

// Mini Dialog for creating new entities
interface MiniDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  onSubmit: () => void;
  isSubmitting?: boolean;
}

const MiniDialog = ({ isOpen, onClose, title, children, onSubmit, isSubmitting }: MiniDialogProps) => {
  if (!isOpen) return null;
  
  return (
    <div 
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 3000,
      }}
      onClick={onClose}
    >
      <div 
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: 20,
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{title}</h3>
          <button 
            type="button" 
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}
          >
            ×
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {children}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
          <button 
            type="button" 
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#fff',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button 
            type="button" 
            onClick={onSubmit}
            disabled={isSubmitting}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: 'none',
              background: 'var(--brand-blue, #2563eb)',
              color: '#fff',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1,
            }}
          >
            {isSubmitting ? 'Creating...' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Mini Field for create dialogs
interface MiniFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}

const MiniField = ({ label, value, onChange, placeholder, required }: MiniFieldProps) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
    <label style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>
      {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
    </label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        padding: '8px 12px',
        borderRadius: 8,
        border: '1px solid #e2e8f0',
        fontSize: 14,
        width: '100%',
        boxSizing: 'border-box',
      }}
    />
  </div>
);

// Category Tags Component
interface CategoryTagsProps {
  selectedCategories: string[];
  onChange: (categories: string[]) => void;
  categories: Category[];
}

const CategoryTags = ({ selectedCategories, onChange, categories }: CategoryTagsProps) => {
  return (
    <div className="form-field">
      <label>Categories <span style={{ color: '#ef4444' }}>*</span></label>
      <div className="category-tags">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`category-tag ${selectedCategories.includes(cat.name) ? 'active' : ''}`}
            onClick={() => {
              if (selectedCategories.includes(cat.name)) {
                onChange(selectedCategories.filter((c) => c !== cat.name));
              } else {
                onChange([...selectedCategories, cat.name]);
              }
            }}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
};

// Main Modal Component
const AddNonBookModal = ({ isOpen, onClose, onSubmit, initialData, mode = 'add' }: AddNonBookModalProps) => {
  const [formData, setFormData] = useState<NonBookFormData>({ ...initialFormData, ...initialData });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  
  // Data from API
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create manufacturer dialog states
  const [createManufacturerDialog, setCreateManufacturerDialog] = useState<{ isOpen: boolean; name: string }>({ isOpen: false, name: '' });
  const [newManufacturer, setNewManufacturer] = useState({ taxIdNumber: '', companyName: '', address: '', website: '', phoneNo: '' });
  const [createdManufacturer, setCreatedManufacturer] = useState<{ id: string; name: string } | null>(null);
  const [isCreatingManufacturer, setIsCreatingManufacturer] = useState(false);

  // Fetch data from API
  const fetchData = () => {
    setIsLoading(true);
    Promise.all([
      apiClient.getManufacturers(),
      apiClient.getAllCategories(),
    ])
      .then(([mfrs, cats]: [ManufacturerItem[], string[]]) => {
        setManufacturers(
          mfrs.map((m: ManufacturerItem) => ({
            id: m.taxIdNumber,
            name: m.companyName,
            address: m.address,
          }))
        );
        setCategories(
          cats.map((c: string, idx: number) => ({
            id: idx + 1,
            name: c,
          }))
        );
      })
      .catch((err) => {
        console.error('Failed to load form data:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  // Fetch data from API when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  // Handle create manufacturer
  const handleCreateManufacturer = async () => {
    const data = {
      taxIdNumber: newManufacturer.taxIdNumber,
      companyName: newManufacturer.companyName || createManufacturerDialog.name,
      address: newManufacturer.address,
      website: newManufacturer.website || undefined,
      phoneNo: newManufacturer.phoneNo,
    };
    
    if (!data.taxIdNumber || !data.companyName || !data.address || !data.phoneNo) {
      alert('Please fill in all required fields');
      return;
    }
    
    setIsCreatingManufacturer(true);
    try {
      await apiClient.createManufacturer(data);
      // Refresh manufacturers list
      await fetchData();
      // Set created entity to show success indicator
      setCreatedManufacturer({ id: data.taxIdNumber, name: data.companyName });
      // Update form data with new manufacturer
      setFormData(prev => ({
        ...prev,
        manufacturerName: data.companyName,
        manufacturerId: data.taxIdNumber,
      }));
      // Close dialog
      setCreateManufacturerDialog({ isOpen: false, name: '' });
      setNewManufacturer({ taxIdNumber: '', companyName: '', address: '', website: '', phoneNo: '' });
    } catch (err) {
      alert('Failed to create manufacturer: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setIsCreatingManufacturer(false);
    }
  };

  // Reset form when modal opens or initialData changes
  useEffect(() => {
    if (isOpen) {
      setFormData({ ...initialFormData, ...initialData });
      setFieldErrors({});
      setSubmitError(null);
    }
  }, [isOpen, initialData]);

  const resetForm = () => {
    setFormData({ ...initialFormData });
    setFieldErrors({});
    setSubmitError(null);
  };

  const validateFields = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Product name is required';
    if (formData.price === '' || formData.price === null || formData.price === undefined) {
      errors.price = 'Price is required';
    } else if (Number(formData.price) <= 0) {
      errors.price = 'Price must be greater than 0';
    }
    if (formData.stockQuantity === '' || formData.stockQuantity === null || formData.stockQuantity === undefined) {
      errors.stock = 'Stock quantity is required';
    } else if (Number(formData.stockQuantity) < 0) {
      errors.stock = 'Stock quantity cannot be negative';
    }
    if (!formData.manufacturerId && !formData.manufacturerName.trim()) errors.manufacturer = 'Manufacturer is required';
    if (!formData.nonBookType) errors.nonBookType = 'Product type is required';
    if (!formData.nonBookBrand.trim()) errors.nonBookBrand = 'Brand is required';
    if (!formData.nonBookMaterial.trim()) errors.nonBookMaterial = 'Material is required';
    if (formData.categories.length === 0) errors.categories = 'At least one category is required';
    return errors;
  };

  const handleSubmit = async () => {
    const errors = validateFields();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    
    try {
      const success = await onSubmit(formData);
      if (success) {
        resetForm();
      }
    } catch (err: any) {
      const friendlyError = getFriendlyError(err);
      if (friendlyError) {
        setSubmitError(friendlyError);
      }
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{mode === 'edit' ? 'Edit Non-Book' : 'Add New Non-Book'}</h2>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {isLoading ? (
          <div className="modal-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
            <p>Loading...</p>
          </div>
        ) : (
        <div className="modal-body">
          <div className="modal-form">
            {/* Submit Error Display */}
            {submitError && (
              <div className="error-banner">
                {submitError}
              </div>
            )}
            {/* GENERAL INFORMATION */}
            <div className="form-card">
              <h3 className="form-card-title">General Information</h3>
              <div className="form-field">
                <label>
                  Product Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: '' }));
                  }}
                  placeholder="Enter product name"
                  className={fieldErrors.name ? 'input-error' : ''}
                  maxLength={255}
                />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>
              <div className="form-field">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter product description..."
                  rows={3}
                />
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label>
                    Price (VND) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => {
                      setFormData({ ...formData, price: e.target.value === '' ? '' as any : Number(e.target.value) });
                      if (fieldErrors.price) setFieldErrors(prev => ({ ...prev, price: '' }));
                    }}
                    onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                    placeholder="Enter price"
                    min={0}
                    className={fieldErrors.price ? 'input-error' : ''}
                  />
                  {fieldErrors.price && <span className="field-error">{fieldErrors.price}</span>}
                </div>
                <div className="form-field">
                  <label>
                    Stock Quantity <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.stockQuantity}
                    onChange={(e) => {
                      setFormData({ ...formData, stockQuantity: e.target.value === '' ? '' as any : Number(e.target.value) });
                      if (fieldErrors.stock) setFieldErrors(prev => ({ ...prev, stock: '' }));
                    }}
                    onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                    placeholder="Enter stock quantity"
                    min={0}
                    className={fieldErrors.stock ? 'input-error' : ''}
                  />
                  {fieldErrors.stock && <span className="field-error">{fieldErrors.stock}</span>}
                </div>
              </div>
              <SearchableDropdown
                label="Manufacturer"
                value={formData.manufacturerName}
                onChange={(value, item) => {
                  setFormData({
                    ...formData,
                    manufacturerName: value,
                    manufacturerId: item?.id ?? null,
                  });
                  if (fieldErrors.manufacturer) setFieldErrors(prev => ({ ...prev, manufacturer: '' }));
                }}
                items={manufacturers.map((m) => ({ id: m.id, title: m.name, subtitle: m.address }))}
                placeholder="Search manufacturers..."
                required
                entityType="Manufacturer"
                onCreateClick={(name) => {
                  setNewManufacturer(prev => ({ ...prev, companyName: name }));
                  setCreateManufacturerDialog({ isOpen: true, name });
                }}
                isCreating={isCreatingManufacturer}
                createdEntity={createdManufacturer}
              />
              {fieldErrors.manufacturer && <span className="field-error">{fieldErrors.manufacturer}</span>}
            </div>

            {/* NON-BOOK DETAILS */}
            <div className="form-card">
              <h3 className="form-card-title">Product Details</h3>
              <div className="form-row">
                <div className="form-field">
                  <label>
                    Product Type <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={formData.nonBookType}
                    onChange={(e) => {
                      setFormData({ ...formData, nonBookType: e.target.value });
                      if (fieldErrors.nonBookType) setFieldErrors(prev => ({ ...prev, nonBookType: '' }));
                    }}
                    className={fieldErrors.nonBookType ? 'input-error' : ''}
                  >
                    <option value="">Select type</option>
                    <option value="Accessory">Accessory</option>
                    <option value="Stationery">Stationery</option>
                    <option value="Gift">Gift</option>
                    <option value="Toy">Toy</option>
                    <option value="Office Supply">Office Supply</option>
                    <option value="Art Supply">Art Supply</option>
                    <option value="Other">Other</option>
                  </select>
                  {fieldErrors.nonBookType && <span className="field-error">{fieldErrors.nonBookType}</span>}
                </div>
                <div className="form-field">
                  <label>Brand <span style={{ color: '#ef4444' }}>*</span></label>
                  <input
                    type="text"
                    value={formData.nonBookBrand}
                    onChange={(e) => {
                      setFormData({ ...formData, nonBookBrand: e.target.value });
                      if (fieldErrors.nonBookBrand) setFieldErrors(prev => ({ ...prev, nonBookBrand: '' }));
                    }}
                    placeholder="Enter brand name"
                    className={fieldErrors.nonBookBrand ? 'input-error' : ''}
                    maxLength={100}
                  />
                  {fieldErrors.nonBookBrand && <span className="field-error">{fieldErrors.nonBookBrand}</span>}
                </div>
              </div>
              <div className="form-field">
                <label>Material <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  value={formData.nonBookMaterial}
                  onChange={(e) => {
                    setFormData({ ...formData, nonBookMaterial: e.target.value });
                    if (fieldErrors.nonBookMaterial) setFieldErrors(prev => ({ ...prev, nonBookMaterial: '' }));
                  }}
                  placeholder="e.g., Plastic, Metal, Wood, Paper"
                  className={fieldErrors.nonBookMaterial ? 'input-error' : ''}
                  maxLength={100}
                />
                {fieldErrors.nonBookMaterial && <span className="field-error">{fieldErrors.nonBookMaterial}</span>}
              </div>

              <CategoryTags
                selectedCategories={formData.categories}
                onChange={(cats) => {
                  setFormData({ ...formData, categories: cats });
                  if (fieldErrors.categories) setFieldErrors(prev => ({ ...prev, categories: '' }));
                }}
                categories={categories}
              />
              {fieldErrors.categories && <span className="field-error">{fieldErrors.categories}</span>}
            </div>
          </div>
        </div>
        )}

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit}>
            {mode === 'edit' ? 'Save Changes' : 'Add Non-Book'}
          </button>
        </div>
      </div>

      {/* Manufacturer Mini-Dialog */}
      <MiniDialog
        isOpen={createManufacturerDialog.isOpen}
        title="Create New Manufacturer"
        onClose={() => {
          setCreateManufacturerDialog({ isOpen: false, name: '' });
          setNewManufacturer({ taxIdNumber: '', companyName: '', address: '', website: '', phoneNo: '' });
        }}
        onSubmit={handleCreateManufacturer}
        isSubmitting={isCreatingManufacturer}
      >
        <MiniField
          label="Tax ID Number"
          value={newManufacturer.taxIdNumber}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, taxIdNumber: v }))}
          placeholder="Enter tax ID"
          required
        />
        <MiniField
          label="Company Name"
          value={newManufacturer.companyName || createManufacturerDialog.name}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, companyName: v }))}
          placeholder="Enter company name"
          required
        />
        <MiniField
          label="Address"
          value={newManufacturer.address}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, address: v }))}
          placeholder="Enter address"
          required
        />
        <MiniField
          label="Website"
          value={newManufacturer.website}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, website: v }))}
          placeholder="https://..."
        />
        <MiniField
          label="Phone Number"
          value={newManufacturer.phoneNo}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, phoneNo: v }))}
          placeholder="Enter phone number"
          required
        />
      </MiniDialog>

      <style>{`
        .modal-overlay {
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

        .modal-container {
          background: #fff;
          border-radius: 16px;
          width: 100%;
          max-width: 700px;
          max-height: calc(100vh - 40px);
          height: calc(100vh - 40px);
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          min-height: 0;
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border-color);
          flex-shrink: 0;
        }

        .modal-header h2 {
          margin: 0;
          font-size: 20px;
          font-weight: 600;
        }

        .modal-close {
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

        .modal-close:hover {
          background: #f1f5f9;
          color: #0f172a;
        }

        .modal-body {
          flex: 1 1 0;
          overflow-y: auto;
          padding: 24px;
          min-height: 0;
        }

        .modal-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-card {
          background: #f8fafc;
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 20px;
        }

        .form-card-title {
          margin: 0 0 16px 0;
          font-size: 14px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #475569;
          display: flex;
          align-items: center;
        }

        .form-field {
          margin-bottom: 16px;
        }

        .form-field:last-child {
          margin-bottom: 0;
        }

        .form-field label {
          display: block;
          font-size: 13px;
          font-weight: 500;
          color: #334155;
          margin-bottom: 6px;
        }

        .form-field input[type="text"],
        .form-field input[type="number"],
        .form-field textarea,
        .form-field select {
          width: 100%;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 10px 14px;
          font-size: 14px;
          background: #fff;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .form-field input:focus,
        .form-field textarea:focus,
        .form-field select:focus {
          outline: none;
          border-color: var(--brand-blue);
          box-shadow: 0 0 0 3px rgba(9, 165, 240, 0.15);
        }

        .form-field textarea {
          resize: vertical;
          min-height: 80px;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        /* Dropdown styles */
        .dropdown-menu {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: #fff;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.12);
          max-height: 240px;
          overflow-y: auto;
          z-index: 100;
          margin-top: 4px;
        }

        .dropdown-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          cursor: pointer;
          transition: background 0.15s;
        }

        .dropdown-item:hover {
          background: #f1f5f9;
        }

        .dropdown-item-content {
          flex: 1;
        }

        .dropdown-item-title {
          font-size: 14px;
          font-weight: 500;
          color: #0f172a;
        }

        .dropdown-item-subtitle {
          font-size: 12px;
          color: #64748b;
          margin-top: 2px;
        }

        .dropdown-item-badge {
          background: #e2e8f0;
          color: #475569;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }

        .dropdown-item-create {
          border-top: 1px solid var(--border-color);
        }

        .dropdown-item-empty {
          padding: 12px 14px;
          color: #94a3b8;
          font-size: 13px;
          text-align: center;
        }

        /* Category tags */
        .category-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .category-tag {
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          color: #475569;
          padding: 6px 14px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .category-tag:hover {
          border-color: var(--brand-blue);
          color: var(--brand-blue);
        }

        .category-tag.active {
          background: var(--brand-blue);
          border-color: var(--brand-blue);
          color: #fff;
        }

        .modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 16px 24px;
          border-top: 1px solid var(--border-color);
          background: #f8fafc;
          border-radius: 0 0 16px 16px;
          flex-shrink: 0;
        }

        /* Error styles */
        .error-banner {
          background: #fef2f2;
          color: #dc2626;
          padding: 12px 16px;
          border-radius: 8px;
          font-size: 14px;
          margin-bottom: 16px;
        }

        .input-error {
          border-color: #ef4444 !important;
        }

        .field-error {
          color: #ef4444;
          font-size: 12px;
          margin-top: 4px;
          display: block;
        }
      `}</style>
    </div>,
    document.body
  );
};

export type { NonBookFormData };
export default AddNonBookModal;
